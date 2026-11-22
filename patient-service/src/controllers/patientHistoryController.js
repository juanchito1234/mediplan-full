const { PrismaClient } = require("../generated/prisma");
const prisma = new PrismaClient();
const axios = require('axios');

// Obtener historia clínica de un paciente
const getPatientHistory = async (req, res) => {
  const { patientId } = req.params;

  try {
    const history = await prisma.patientHistory.findUnique({
      where: { patientId },
      include: {
        patient: true,
      },
    });

    if (!history)
      return res.status(404).json({ msg: "Historia clínica no encontrada" });

    res.status(200).json(history);
  } catch (error) {
    console.error("❌ Error obteniendo historia clínica:", error);
    res
      .status(500)
      .json({ msg: "Error obteniendo historia clínica", error: error.message });
  }
};

// Actualizar historia clínica
const updatePatientHistory = async (req, res) => {
  const { id } = req.params; // patientHistoryId
  const { allergies, chronicDiseases, bloodType, medicalRecordId, appointmentId } = req.body;

  try {
    const existing = await prisma.patientHistory.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ msg: "Historia clínica no encontrada" });
    }

    const dataToUpdate = {
      allergies: allergies ?? existing.allergies,
      chronicDiseases: chronicDiseases ?? existing.chronicDiseases,
      bloodType: bloodType ?? existing.bloodType,
    };

    const isInternalDiagnostic = req.headers["x-internal-service"] === "diagnostic-service";

    // ✅ Manejo de medicalRecordId
    if (medicalRecordId) {
      if (!isInternalDiagnostic) {
        try {
          const response = await axios.get(
            `http://diagnostics:3004/history/${id}`,
            {
              headers: {
                Authorization: req.headers.authorization,
                "X-Internal-Service": "patient-service"
              },
            }
          );

          const diagnostics = response.data?.data || [];
          const exists = diagnostics.some(d => d.id === medicalRecordId);

          if (!exists) {
            return res.status(400).json({
              msg: "El diagnóstico no existe o no pertenece a esta historia clínica",
            });
          }

          dataToUpdate.medicalRecords = { push: medicalRecordId };
        } catch (err) {
          console.error("⚠️ Error validando diagnóstico en diagnostics-service:", err.message);
          return res.status(500).json({
            msg: "No se pudo validar el diagnóstico con el microservicio de diagnósticos",
            error: err.message,
          });
        }
      } else {
        // Petición interna desde diagnostic-service
        dataToUpdate.medicalRecords = { push: medicalRecordId };
      }
    }

    if (appointmentId) {
      try {
        // Validar cita llamando al microservicio de diagnostics
        const response = await axios.get(
          `http://diagnostics:3004/appointments/${appointmentId}`,
          {
            headers: { 
              Authorization: req.headers.authorization,
              "X-Internal-Request": "patient-service",
             },
          }
        );

        const appointment = response.data;

        console.log("🔍 Comparando paciente:", {
          citaPatientId: appointment.patientId,
          historiaPatientId: existing.patientId
        });
        if (!appointment) {
          return res.status(400).json({ msg: "La cita no existe" });
        }
        if (appointment.patientId !== existing.patientId) {
          return res.status(400).json({ msg: "La cita no pertenece a este paciente" });
        }

        // Evitar duplicados
        if (!existing.appointments.includes(appointmentId)) {
          dataToUpdate.appointments = { push: appointmentId };
        }
      } catch (err) {
        console.error("⚠️ Error validando cita en diagnostics-service:", err.message);
        return res.status(500).json({
          msg: "No se pudo validar la cita",
          error: err.message,
        });
      }
    }

    // Actualizar la historia clínica
    const updated = await prisma.patientHistory.update({
      where: { id },
      data: dataToUpdate,
    });

    res.status(200).json({
      msg: "Historia clínica actualizada correctamente",
      updated,
    });

  } catch (error) {
    console.error("❌ Error actualizando historia clínica:", error);
    res.status(500).json({
      msg: "Error actualizando historia clínica",
      error: error.message,
    });
  }
};

module.exports = {
  getPatientHistory,
  updatePatientHistory,
};
