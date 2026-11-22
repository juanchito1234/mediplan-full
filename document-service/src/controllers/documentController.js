const { PrismaClient } = require("../generated/prisma");
const prisma = new PrismaClient();
const fs = require("fs");
const fsPromises = require("fs/promises");
const path = require("path");
const axios = require("axios");
const auditService = require("../services/auditService");

const DIAGNOSTIC_SERVICE_URL = process.env.DIAGNOSTIC_SERVICE_URL || "http://localhost:3004";

// Subir documentos
const uploadDocument = async (req, res) => {
  try {
    const { diagnosticId } = req.body;
    const uploadedBy = req.user.userId;

    if (!diagnosticId) {
      return res.status(400).json({ message: "Faltan el campo diagnosticId" });
    }

    if (!req.files || !req.files.length) {
      return res.status(400).json({ message: "No se enviaron archivos" });
    }

    const documents = await Promise.all(
      req.files.map((file) =>
        prisma.diagnosticDocument.create({
          data: {
            diagnosticId,
            filename: file.originalname,
            storedFilename: file.filename,
            filePath: file.path,
            fileType: path.extname(file.originalname).replace(".", ""),
            mimeType: file.mimetype,
            fileSize: file.size,
            uploadedBy,
          },
        })
      )
    );

    await auditService.logEvent({
        userId: req.user.id,
        email: req.user.email,
        action: "UPLOAD_DOCUMENT",
        outcome: "SUCCESS",
        ip: req.ip,
        userAgent: req.headers["user-agent"],
    });

    res.status(201).json({
      message: "Documentos subidos correctamente",
      documents,
    });
  } catch (error) {
    console.error("Error subiendo documentos:", error);
    await auditService.logEvent({
      userId: req.user?.userId,
      email: req.user?.email || "unknown",
      action: "UPLOAD_DOCUMENT",
      outcome: "FAILURE",
      reason: error.message,
      ip: req.ip,
      userAgent: req.headers["user-agent"],
    });
    res.status(500).json({ message: "Error al subir los documentos" });
  }
};

// Descargar documento
const downloadDocument = async (req, res) => {
  try {
    const { id } = req.params;
    const document = await prisma.diagnosticDocument.findUnique({ where: { id } });

    if (!document) return res.status(404).json({ message: "Documento no encontrado" });

    const filePath = path.resolve(document.filePath);
    if (!fs.existsSync(filePath)) return res.status(404).json({ message: "Archivo no encontrado" });

    await auditService.logEvent({
      userId: req.user.userId,
      email: req.user.email,
      action: "DOWNLOAD_DOCUMENT",
      outcome: "SUCCESS",
      ip: req.ip,
      userAgent: req.headers["user-agent"],
    });

    res.download(filePath, document.filename);
  } catch (error) {
    console.error("Error descargando documento:", error);
    await auditService.logEvent({
      userId: req.user?.userId,
      email: req.user?.email || "unknown",
      action: "DOWNLOAD_DOCUMENT",
      outcome: "FAILURE",
      reason: error.message,
      ip: req.ip,
      userAgent: req.headers["user-agent"],
    });
    res.status(500).json({ message: "Error al descargar el documento" });
  }
};

// Eliminar documento
const deleteDocument = async (req, res) => {
  try {
    const { id } = req.params;
    const document = await prisma.diagnosticDocument.findUnique({ where: { id } });
    if (!document) return res.status(404).json({ message: "Documento no encontrado" });

    const filePath = path.resolve(document.filePath);
    await prisma.diagnosticDocument.delete({ where: { id } });

    try {
      await fsPromises.unlink(filePath);
    } catch {
      console.warn("Archivo físico no encontrado:", filePath);
    }

    await auditService.logEvent({
      userId: req.user.userId,
      email: req.user.email,
      action: "DELETE_DOCUMENT",
      outcome: "SUCCESS",
      ip: req.ip,
      userAgent: req.headers["user-agent"],
    });

    res.status(200).json({ message: "Documento eliminado correctamente" });
  } catch (error) {
    console.error("Error eliminando documento:", error);
    await auditService.logEvent({
      userId: req.user?.userId,
      email: req.user?.email || "unknown",
      action: "DELETE_DOCUMENT",
      outcome: "FAILURE",
      reason: error.message,
      ip: req.ip,
      userAgent: req.headers["user-agent"],
    });
    res.status(500).json({ message: "Error al eliminar el documento" });
  }
};

const getDocumentsByDiagnostic = async (req, res) => {
  try {
    const { patientId } = req.params;
    const documents = await prisma.diagnosticDocument.findMany({
      where: { diagnosticId: { contains: patientId } },
      orderBy: { createdAt: "desc" },
    });

    if (!documents.length)
      return res.status(404).json({ message: "No se encontraron documentos" });

    await auditService.logEvent({
      userId: req.user.userId,
      email: req.user.email,
      action: "GET_DOCUMENTS_BY_DIAGNOSTIC",
      outcome: "SUCCESS",
      ip: req.ip,
      userAgent: req.headers["user-agent"],
    });

    res.status(200).json(documents);
  } catch (error) {
    console.error("Error listando documentos:", error);
    await auditService.logEvent({
      userId: req.user?.userId,
      email: req.user?.email || "unknown",
      action: "GET_DOCUMENTS_BY_DIAGNOSTIC",
      outcome: "FAILURE",
      reason: error.message,
      ip: req.ip,
      userAgent: req.headers["user-agent"],
    });
    res.status(500).json({ message: "Error al obtener documentos" });
  }
};

const getDocumentsByPatient = async (req, res) => {
  try {
    const { patientId } = req.params;
    const { page, limit } = req.query;

    if (!patientId) {
      return res.status(400).json({ message: "Se requiere el ID del paciente" });
    }

    // Llamar al microservicio de diagnósticos para obtener sus registros
    const diagnosticsResponse = await axios.get(`${DIAGNOSTIC_SERVICE_URL}/patient/${patientId}`, {
      headers: { Authorization: req.headers.authorization },
    });

    const diagnostics = diagnosticsResponse.data?.data || [];

    if (!diagnostics.length) {
      return res.status(404).json({ message: "No se encontraron diagnósticos para este paciente" });
    }

    // Extraer los IDs de los diagnósticos
    const diagnosticIds = diagnostics.map((d) => d.id);

    let documents;
    let total = 0;

    // Si se envían parámetros de paginación, aplicar paginado
    if (page || limit) {
      const pageNumber = parseInt(page) || 1;
      const pageSize = parseInt(limit) || 10;
      const skip = (pageNumber - 1) * pageSize;

      total = await prisma.diagnosticDocument.count({
        where: { diagnosticId: { in: diagnosticIds } },
      });

      documents = await prisma.diagnosticDocument.findMany({
        where: { diagnosticId: { in: diagnosticIds } },
        skip,
        take: pageSize,
        orderBy: { createdAt: "desc" },
      });

      // Registrar evento exitoso
      await auditService.logEvent({
        userId: req.user.userId,
        email: req.user.email,
        action: "GET_DOCUMENTS_BY_PATIENT",
        outcome: "SUCCESS",
        reason: `Listó documentos con paginación (page=${pageNumber}, limit=${pageSize})`,
        ip: req.ip,
        userAgent: req.headers["user-agent"],
      });

      // Enviar cabeceras y respuesta
      res
        .set("X-Total-Count", total)
        .set("X-Total-Pages", Math.ceil(total / pageSize))
        .status(200)
        .json({
          success: true,
          count: documents.length,
          total,
          totalPages: Math.ceil(total / pageSize),
          currentPage: pageNumber,
          data: documents,
        });
    } else {
      // Sin paginación → traer todos
      documents = await prisma.diagnosticDocument.findMany({
        where: { diagnosticId: { in: diagnosticIds } },
        orderBy: { createdAt: "desc" },
      });

      await auditService.logEvent({
        userId: req.user.userId,
        email: req.user.email,
        action: "GET_DOCUMENTS_BY_PATIENT",
        outcome: "SUCCESS",
        reason: "Listó todos los documentos sin paginación",
        ip: req.ip,
        userAgent: req.headers["user-agent"],
      });

      res.status(200).json({
        success: true,
        count: documents.length,
        data: documents,
      });
    }
  } catch (error) {
    console.error("Error listando documentos por paciente:", error);

    await auditService.logEvent({
      userId: req.user?.userId,
      email: req.user?.email || "unknown",
      action: "GET_DOCUMENTS_BY_PATIENT",
      outcome: "FAILURE",
      reason: error.message,
      ip: req.ip,
      userAgent: req.headers["user-agent"],
    });

    res.status(500).json({ message: "Error al obtener documentos por paciente" });
  }
};

module.exports = {
  uploadDocument,
  downloadDocument,
  deleteDocument,
  getDocumentsByDiagnostic,
  getDocumentsByPatient
};
