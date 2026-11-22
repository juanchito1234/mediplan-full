const axios = require("axios");
const { PrismaClient } = require("../generated/prisma");
const prisma = new PrismaClient();
const { logEvent } = require("../services/auditService");
const fs = require("fs");
const FormData = require("form-data");
const path = require("path");

const DOCUMENT_SERVICE_URL = process.env.DOCUMENT_SERVICE_URL;
const PATIENT_SERVICE_URL = process.env.PATIENT_SERVICE_URL;
const USER_SERVICE_URL = process.env.USER_SERVICE_URL;

// Crear un nuevo diagnóstico
const createMedicalRecord = async (req, res) => {
  try {
    const files = req.files;
    let {
      patientId,
      title,
      description,
      symptoms,
      diagnosis,
      treatment,
      observations,
      nextAppointment,
      appointmentId,
    } = req.body;

    let template = null;

    if (req.body.templateId) {
      template = await prisma.diagnosticTemplate.findUnique({
        where: { id: req.body.templateId }
      });

      if (!template) {
        return res.status(400).json({ message: "Plantilla no encontrada" });
      }

      // Si usó plantilla, rellenas los campos automáticamente
      title = template.title;
      description = template.description;
      symptoms = template.symptoms || req.body.symptoms;
      diagnosis = template.name; // o template.diagnosis si lo agregas
      treatment = template.treatment || req.body.treatment;
    }

    if (!patientId || !title || !description || !symptoms || !diagnosis || !treatment) {
      if (files?.length) {
        for (const file of files) {
          try { await fs.promises.unlink(file.path); } 
          catch (err) { console.error("Error eliminando archivo temporal:", err); }
        }
      }
      return res.status(400).json({
        message: "Faltan campos obligatorios",
        required: ["patientId","title","description","symptoms","diagnosis","treatment"],
      });
    }

    const doctorId = req.user.userId;
    let appointment = null;

    if (appointmentId) {
      appointment = await prisma.appointment.findUnique({ where: { id: appointmentId } });
      if (!appointment) return res.status(400).json({ message: "No se encontró la cita especificada." });
      if (appointment.patientId !== patientId) return res.status(400).json({ message: "La cita no pertenece al paciente indicado." });
    }

    // Obtener patientHistory desde el microservicio
    let patientHistoryId;
    try {
      const response = await axios.get(`${PATIENT_SERVICE_URL}/history/${patientId}`, {
        headers: { Authorization: req.headers.authorization, "X-Internal-Request": "diagnostic-service" },
      });
      patientHistoryId = response.data?.id;
      if (!patientHistoryId) throw new Error("No se encontró el historial médico del paciente");
    } catch (err) {
      throw new Error(`Error consultando paciente: ${err.response?.data?.message || err.message}`);
    }

    // Crear diagnóstico
    const diagnostic = await prisma.medicalRecord.create({
      data: {
        patientId,
        patientHistoryId,
        doctorId,
        title,
        description,
        symptoms,
        diagnosis,
        treatment,
        observations,
        diagnosticDate: new Date(),
        nextAppointment: nextAppointment ? new Date(nextAppointment) : null,
        appointmentId: appointment ? appointment.id : null,
      },
      include: { appointment: true },
    });

    try {
      // ⚠️ Actualizar la cita para que apunte al medicalRecord
      if (appointment) {
        await prisma.appointment.update({
          where: { id: appointment.id },
          data: { medicalRecord: { connect: { id: diagnostic.id } } },
        });
      }

      // Actualizar patientHistory
      await axios.put(
        `${PATIENT_SERVICE_URL}/history/${patientHistoryId}`,
        { medicalRecordId: diagnostic.id },
        {
          headers: { Authorization: req.headers.authorization, "X-Internal-Request": "diagnostic-service" },
        }
      );

      console.log(`Historial ${patientHistoryId} actualizado con diagnóstico ${diagnostic.id}`);

    } catch (err) {
      console.error("❌ Error vinculando cita o actualizando historial:", err.message || err.response?.data);
      // Revertir creación del diagnóstico
      await prisma.medicalRecord.delete({ where: { id: diagnostic.id } });
      throw new Error("No se pudo vincular la cita o actualizar la historia clínica. Diagnóstico revertido.");
    }

    // Subir archivos al microservicio de documentos (no se revierte si falla)
    if (files?.length) {
      const formData = new FormData();
      formData.append("patientId", patientId);
      formData.append("diagnosticId", diagnostic.id);
      for (const file of files) formData.append("documents", fs.createReadStream(file.path));

      try {
        const uploadResponse = await axios.post(`${DOCUMENT_SERVICE_URL}/upload`, formData, {
          headers: { Authorization: req.headers.authorization, ...formData.getHeaders() },
        });
        console.log("Documentos subidos:", uploadResponse.data);
      } catch (err) {
        console.error("⚠️ Error subiendo documentos:", err.message);
      } finally {
        for (const file of files) {
          try { await fs.promises.unlink(file.path); } 
          catch (err) { console.warn("No se pudo eliminar archivo temporal:", file.path); }
        }
      }
    }

    // Registrar auditoría
    await logEvent({
      userId: req.user.userId,
      email: req.user.email,
      role: req.user.role,
      action: "CREATE_MEDICAL_RECORD",
      outcome: "SUCCESS",
      reason: `Diagnóstico ${diagnostic.id} creado correctamente`,
      ip: req.ip,
      userAgent: req.headers["user-agent"],
    });

    return res.status(201).json({
      message: "Diagnóstico creado correctamente",
      diagnostic,
    });

  } catch (error) {
    return res.status(500).json({
      message: error.message || "Error al crear diagnóstico",
    });
  }
};

// listar diagnosticos por historia
const getMedicalRecordsByHistory = async (req, res) => {
  const { patientHistoryId } = req.params;
  try {
    const records = await prisma.medicalRecord.findMany({
      where: { patientHistoryId },
      orderBy: { diagnosticDate: "desc" },
    });

    if (!records.length)
      return res.status(404).json({ message: "No hay registros médicos para esta historia" });

    // Enriquecer cada diagnóstico con paciente, médico y documentos
    const enrichedRecords = await Promise.all(
      records.map(async (record) => {
        let patient = null;
        let doctor = null;
        let documents = [];

        try {
          const pRes = await axios.get(`${PATIENT_SERVICE_URL}/${record.patientId}`, {
            headers: { Authorization: req.headers.authorization },
          });
          patient = pRes.data?.data || pRes.data;
        } catch {}

        try {
          const dRes = await axios.get(`${USER_SERVICE_URL}/id/${record.doctorId}`, {
            headers: { Authorization: req.headers.authorization },
          });
          doctor = dRes.data?.data || dRes.data;
        } catch {}

        try {
          const docsRes = await axios.get(`${DOCUMENT_SERVICE_URL}/diagnostic/${record.id}`, {
            headers: { Authorization: req.headers.authorization },
          });
          documents = docsRes.data?.data || docsRes.data || [];
        } catch {}

        return { ...record, patient, doctor, documents };
      })
    );

    await logEvent({
      userId: req.user.id,
      email: req.user.email,
      role: req.user.role,
      action: "GET_MEDICAL_RECORDS",
      outcome: "SUCCESS",
      reason: `Registros médicos obtenidos para historia ${patientHistoryId}`,
      ip: req.ip,
      userAgent: req.headers["user-agent"],
    });

    res.status(200).json({
      message: "Diagnósticos obtenidos correctamente",
      count: enrichedRecords.length,
      data: enrichedRecords,
    });
  } catch (err) {
    console.error("Error obteniendo diagnósticos:", err.message);
    res.status(500).json({ message: "Error obteniendo registros médicos", error: err.message });
  }
};

// actualizar diagnostico
const updateMedicalRecord = async (req, res) => {
  const { id } = req.params;
  const {
    title,
    description,
    symptoms,
    diagnosis,
    treatment,
    observations,
    nextAppointment,
    documents,
    state,
  } = req.body;

  try {
    const updated = await prisma.medicalRecord.update({
      where: { id },
      data: {
        title,
        description,
        symptoms,
        diagnosis,
        treatment,
        observations,
        nextAppointment: nextAppointment ? new Date(nextAppointment) : null,
        documents,
        state,
      },
    });

    await logEvent({
      userId: req.user.id,
      email: req.user.email,
      role: req.user.role,
      action: "UPDATE_MEDICAL_RECORD",
      outcome: "SUCCESS",
      reason: `Registro médico ${id} actualizado correctamente`,
      ip: req.ip,
      userAgent: req.headers["user-agent"],
    });

    res.status(200).json(updated);
  } catch (err) {
    res.status(500).json({ message: "Error actualizando registro médico", error: err.message });
  }
};

// listar diagnosticos por paciente
const getMedicalRecordsByPatient = async (req, res) => {
  const { patientId } = req.params;

  try {
    const records = await prisma.medicalRecord.findMany({
      where: { patientId },
      orderBy: { diagnosticDate: "desc" },
    });

    if (!records.length) {
      return res.status(404).json({ message: "No hay diagnósticos registrados para este paciente" });
    }

    const enrichedRecords = await Promise.all(
      records.map(async (record) => {
        let doctor = null;
        let documents = [];

        try {
          const dRes = await axios.get(`${USER_SERVICE_URL}/${record.doctorId}`, {
            headers: { Authorization: req.headers.authorization },
          });
          doctor = dRes.data?.data || dRes.data;
        } catch {}

        try {
          const docsRes = await axios.get(`${DOCUMENT_SERVICE_URL}/diagnostic/${record.id}`, {
            headers: { Authorization: req.headers.authorization },
          });
          documents = docsRes.data?.data || docsRes.data || [];
        } catch {}

        return { ...record, doctor, documents };
      })
    );

    res.status(200).json({
      message: "Diagnósticos obtenidos correctamente",
      count: enrichedRecords.length,
      data: enrichedRecords,
    });
  } catch (err) {
    console.error("Error obteniendo diagnósticos por paciente:", err.message);
    res.status(500).json({
      message: "Error al obtener los diagnósticos del paciente",
      error: err.message,
    });
  }
};

const getMedicalRecordsByParams = async (req, res) => {
  try {
    const { diagnostic, dateFrom, dateTo } = req.query;

    const where = {};

    if (diagnostic)
      where.diagnosis = { contains: diagnostic, mode: "insensitive" };

    if (dateFrom || dateTo) {
      where.diagnosticDate = {};
      if (dateFrom) where.diagnosticDate.gte = new Date(dateFrom);
      if (dateTo) {
        const endDate = new Date(dateTo);
        endDate.setHours(23, 59, 59, 999);
        where.diagnosticDate.lte = endDate;
      }
    }

    const records = await prisma.medicalRecord.findMany({
      where,
      select: { id: true, patientId: true },
    });

    res.status(200).json(records);
  } catch (error) {
    console.error("Error buscando diagnósticos:", error);
    res.status(500).json({ error: "Error en búsqueda de diagnósticos" });
  }
};

module.exports = {
  createMedicalRecord,
  getMedicalRecordsByHistory,
  updateMedicalRecord,
  getMedicalRecordsByPatient,
  getMedicalRecordsByParams,
};