const { PrismaClient } = require("../generated/prisma");
const prisma = new PrismaClient();
const { logEvent } = require("../services/auditService");
const fs = require("fs");
const axios = require("axios");
const { sendAppointmentNotification } = require("../helpers/notificationHelper");
const { CONNREFUSED } = require("dns");

const PATIENT_SERVICE_URL = process.env.PATIENT_SERVICE_URL;
const SCHEDULE_SERVICE_URL = process.env.SCHEDULE_SERVICE_URL;
const USER_SERVICE_URL = process.env.USER_SERVICE_URL;
const INTERNAL_API_KEY = process.env.INTERNAL_API_KEY;

// Convierte cualquier fecha a hora local de Colombia
function toColombiaDate(dateInput) {
  return new Date(
    new Intl.DateTimeFormat("en-US", {
      timeZone: "America/Bogota",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    }).format(new Date(dateInput))
  );
}

function formatColombiaDate(dateInput) {
  const options = {
    timeZone: "America/Bogota",
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  };
  return new Intl.DateTimeFormat("es-CO", options).format(new Date(dateInput));
}

const getAppointmentById = async (req, res) => {
  try {
    const { id } = req.params;

    const appointment = await prisma.appointment.findUnique({
      where: { id },
      include: {
        medicalRecord: true, // trae el diagnóstico si existe
      },
    });

    if (!appointment) {
      return res.status(404).json({ msg: "Cita no encontrada" });
    }

    res.status(200).json(appointment);
  } catch (error) {
    console.error("❌ Error obteniendo cita:", error);
    res.status(500).json({ msg: "Error interno del servidor", error: error.message });
  }
};

const createAppointment = async (req, res) => {
  const { doctorId, reason, notes, status, scheduleId } = req.body;
  const patientId = req.user.userId;

  if (!patientId || !reason || !scheduleId) {
    return res.status(400).json({
      message: "Faltan campos obligatorios",
      required: ["doctorId", "reason", "scheduleId"],
    });
  }

  let scheduleDate;
  try {
      const scheduleResponse = await axios.get(
          `${SCHEDULE_SERVICE_URL}/${scheduleId}`,
          {
              headers: {
                  Authorization: req.headers.authorization,
                  "x-api-key": INTERNAL_API_KEY
              }
          }
      );
      if (!scheduleResponse.data?.startTime) {
            throw new Error("No se pudo obtener la fecha del turno");
      }

      scheduleDate = new Date(scheduleResponse.data.startTime);

      const now = new Date();
      if (scheduleDate < now) {
        return res.status(400).json({ message: "No se puede agendar una cita en el pasado" });
      }

  } catch (error) {
      console.error("Error obteniendo turno:", error.message);
      return res.status(400).json({ message: "Turno inválido o no encontrado" });
  }

  try {
    // Consultar historial del paciente desde patient-service
    const patientHistoryResponse = await axios.get(
      `${PATIENT_SERVICE_URL}/user/${patientId}`,
      { headers: { 
        Authorization: req.headers.authorization, 
        "x-api-key": INTERNAL_API_KEY } }
    );

    const patientHistory = patientHistoryResponse.data?.patientHistory;

    const patient = patientHistoryResponse.data;
    
    const patientHistoryId = patientHistory.id;

    if (!patientHistoryId) throw new Error("No se encontró la historia clínica del paciente");

    let appointment;

    // Calcular rango del turno
    const start = scheduleDate;
    const end = new Date(scheduleDate.getTime() + 30 * 60 * 1000);

    const existingAppointment = await prisma.appointment.findFirst({
      where: {
        patientHistoryId: patientHistory.id,
        status: { not: "CANCELLED" },
        appointmentDate: {
          gte: start,
          lt: end
        }
      }
    });

    if (existingAppointment) {
      return res.status(400).json({
        message: "El paciente ya tiene una cita programada en esta fecha y hora",
        existingAppointmentId: existingAppointment.id,
      });
    }

    const doctorResponse = await axios.get(
      `${USER_SERVICE_URL}/id/MEDICO/${doctorId}`,
      {
        headers: {
          "x-api-key": INTERNAL_API_KEY,
          Authorization: req.headers.authorization,
        },
      }
    );

    const doctorSpecialtyId = doctorResponse.data.specialtyId;

    const activeAppointments = await prisma.appointment.findMany({
      where: {
        patientId: patientHistory.patientId,
        status: { in: ["SCHEDULED", "CONFIRMED", "IN_PROGRESS"] }
      }
    });

    if (activeAppointments.length > 0) {
      const doctorIds = activeAppointments.map(a => a.doctorId);
      const doctorsResponse = await Promise.all(
        doctorIds.map(id =>
          axios.get(`${USER_SERVICE_URL}/id/MEDICO/${id}`, {
            headers: {
              "x-api-key": INTERNAL_API_KEY,
              Authorization: req.headers.authorization,
            }
          })
        )
      );

      const doctors = doctorsResponse.map(r => r.data);

      const conflict = doctors.find(d => d.specialtyId === doctorSpecialtyId);

      if (conflict) {
        return res.status(400).json({
          message: "El paciente ya tiene una cita activa en esta especialidad",
          specialtyId: doctorSpecialtyId
        });
      }
    }

    // Crear cita en DB local
    try {
      appointment = await prisma.appointment.create({
        data: {
          patientId: patientHistory.patientId,
          doctorId,
          patientHistoryId, 
          appointmentDate: scheduleDate,
          scheduleId,
          reason,
          notes: notes || null,
          status: status || "SCHEDULED",
        },
      });

    } catch (err) {
      throw new Error(`No se pudo crear la cita: ${err.message}`);
    }
    
    // Actualizar patientHistory con la nueva cita
    try {
      await axios.put(
        `${PATIENT_SERVICE_URL}/history/${patientHistoryId}`,
        { appointmentId: appointment.id },
        { headers: { 
          Authorization: req.headers.authorization, 
          "x-api-key": INTERNAL_API_KEY } }
      );
    } catch (err) {
      // Si falla, eliminar cita creada
      await prisma.appointment.delete({ where: { id: appointment.id } });
      throw new Error(`No se pudo actualizar la historia clínica. Cita revertida: ${err.message}`);
    }

    // Reservar turno en schedule-service
    const reserveResponse = await axios.put(
      `${SCHEDULE_SERVICE_URL}/${scheduleId}/reserve`,
      { appointmentId: appointment.id }, // ID temporal hasta crear la cita
      { headers: { 
        Authorization: req.headers.authorization, 
        "x-api-key": INTERNAL_API_KEY } }
    );

    if (!reserveResponse.data || !reserveResponse.data.id) {
      throw new Error("No se pudo reservar el turno seleccionado");
    }

    const userResponse = await axios.get(
      `${USER_SERVICE_URL}/id/PACIENTE/${patient.userId}`,
      { headers: { "x-api-key": INTERNAL_API_KEY, 'Authorization': req.headers.authorization } }
    );
    const user = userResponse.data;

    try {
      await sendAppointmentNotification({
        toPhone: patient.phone,
        toEmail: user.email,
        name: patient.name || 'Usuario',
        reason,
        date: formatColombiaDate(scheduleDate),
        userId: patientId,
        appointmentId: appointment.id,
        eventType: "CREATED",
      });
    } catch (notifyError) {
      console.error("⚠️ La cita se creó, pero falló el envío de notificación:", notifyError.message);
    }

    // Registrar evento de auditoría
    await logEvent({
      userId: doctorId,
      email: req.user.email,
      role: req.user.role,
      action: "CREATE_APPOINTMENT",
      outcome: "SUCCESS",
      reason: `Cita ${appointment.id} creada correctamente`,
      ip: req.ip,
      userAgent: req.headers["user-agent"],
    });

    return res.status(201).json({
      message: "Cita creada correctamente",
      appointment,
    });

  } catch (error) {
    console.error("Error creando cita:", error);

    // Liberar el turno reservado en caso de error
    if (scheduleId) {
      try {
        await axios.put(
          `${SCHEDULE_SERVICE_URL}/${scheduleId}/free`,
          { headers: { 
            Authorization: req.headers.authorization, 
            "x-api-key": INTERNAL_API_KEY } }
        );
      } catch (err) {
        console.warn("⚠️ No se pudo liberar el turno:", err.message);
      }
    }

    return res.status(500).json({
      message: error.message || "Error al crear cita",
    });
  }
};

// Cancelar cita (solo si faltan >= 24 horas para el turno)
const cancelAppointment = async (req, res) => {
  try {
    const { id } = req.params;

    // Buscar cita
    const appointment = await prisma.appointment.findUnique({
      where: { id },
    });

    if (!appointment) {
      return res.status(404).json({ msg: "Cita no encontrada" });
    }

    // Obtener turno desde schedule-service
    console.log("appointment.scheduleId:", appointment.scheduleId);
    console.log("URL llamada:", `${SCHEDULE_SERVICE_URL}/${appointment.scheduleId}`);
    const scheduleResponse = await axios.get(
      `${SCHEDULE_SERVICE_URL}/${appointment.scheduleId}`,
      { headers: { 
        Authorization: req.headers.authorization, 
        "x-api-key": INTERNAL_API_KEY } }
    );

    // Ajustar la fecha recibida a la zona horaria de Colombia
    const scheduleDate = new Date(scheduleResponse.data.startTime);
    const now = new Date();
    const hoursDiff = (scheduleDate - now) / (1000 * 60 * 60);

    // Validar tiempo
    if (hoursDiff < 24) {
      return res.status(400).json({
        msg: "La cita solo puede cancelarse con al menos 24 horas de anticipación",
      });
    }

        // Liberar turno en schedule-service
    await axios.put(
      `${SCHEDULE_SERVICE_URL}/${appointment.scheduleId}/free`,
      {},
      { headers: { 
        Authorization: req.headers.authorization, 
        "x-api-key": INTERNAL_API_KEY } }
    );

    // Actualizar estado
    await prisma.appointment.update({
      where: { id },
      data: { status: "CANCELLED" },
    });

    const patientResponse = await axios.get(
      `${PATIENT_SERVICE_URL}/${appointment.patientId}`,
      { headers: { "x-api-key": INTERNAL_API_KEY } }
    );

    const patient = patientResponse.data;

    const userResponse = await axios.get(
      `${USER_SERVICE_URL}/id/PACIENTE/${patient.userId}`,
      { headers: { "x-api-key": INTERNAL_API_KEY, 'Authorization': req.headers.authorization } }
    );
    const user = userResponse.data;

    await sendAppointmentNotification({
      toPhone: patient.phone,
      toEmail: user.email,
      name: patient.name || 'Usuario',
      reason: appointment.reason,
      date: formatColombiaDate(scheduleDate),
      userId: appointment.patientId,
      appointmentId: appointment.id,
      eventType: "CANCELLED",
    });


    // Registrar evento
    await logEvent({
      userId: req.user.userId,
      email: req.user.email,
      role: req.user.role,
      action: "CANCEL_APPOINTMENT",
      outcome: "SUCCESS",
      reason: `Cita ${appointment.id} cancelada correctamente`,
      ip: req.ip,
      userAgent: req.headers["user-agent"],
    });

    return res.status(200).json({ msg: "Cita cancelada correctamente" });

  } catch (error) {
    console.error("Error cancelando cita:", error);
    res.status(500).json({
      msg: "Error interno del servidor al cancelar cita",
      error: error.message,
    });
  }
};

// Reprogramar cita (solo si faltan >= 24 horas antes del turno actual)
const rescheduleAppointment = async (req, res) => {
  try {
    const { id } = req.params;
    const { newScheduleId } = req.body;

    if (!newScheduleId) {
      return res.status(400).json({ msg: "Falta el ID del nuevo turno" });
    }

    // Buscar cita actual
    const appointment = await prisma.appointment.findUnique({ where: { id } });
    if (!appointment) {
      return res.status(404).json({ msg: "Cita no encontrada" });
    }

    // Consultar turno actual
    const currentScheduleRes = await axios.get(
      `${SCHEDULE_SERVICE_URL}/${appointment.scheduleId}`,
      { headers: { 
        Authorization: req.headers.authorization, 
        "x-api-key": INTERNAL_API_KEY } }
    );

    // Ajustar la fecha recibida a la zona horaria de Colombia
    const scheduleDate = new Date(currentScheduleRes.data.startTime);
    const now = new Date();
    const hoursDiff = (scheduleDate - now) / (1000 * 60 * 60);

    if (hoursDiff < 24) {
      return res.status(400).json({
        msg: "La cita solo puede reprogramarse con al menos 24 horas de anticipación",
      });
    }

    // Verificar que el nuevo turno esté disponible
    const newScheduleRes = await axios.get(
      `${SCHEDULE_SERVICE_URL}/${newScheduleId}`,
      { headers: { 
        Authorization: req.headers.authorization, 
        "x-api-key": INTERNAL_API_KEY } }
    );

    if (!newScheduleRes.data.isAvailable) {
      return res.status(400).json({ msg: "El nuevo turno no está disponible" });
    }

    const newDoctorId = newScheduleRes.data.doctorId;

    const doctorInfoResponse = await axios.get(
      `${USER_SERVICE_URL}/id/MEDICO/${newDoctorId}`,
      {
        headers: {
          "x-api-key": INTERNAL_API_KEY,
          Authorization: req.headers.authorization,
        },
      }
    );

    const newScheduleDate = new Date(newScheduleRes.data.startTime);

    const newDoctorSpecialtyId = doctorInfoResponse.data.specialtyId;

    if (newScheduleDate < new Date()) {
      return res.status(400).json({ msg: "No se puede reprogramar a un turno en el pasado" });
    }

    // Calcular rango del turno
    const start = newScheduleDate;
    const end = new Date(newScheduleDate.getTime() + 30 * 60 * 1000);

    const existingAppointment = await prisma.appointment.findFirst({
      where: {
        patientHistoryId: appointment.patientHistoryId,
        status: { not: "CANCELLED" },
        appointmentDate: {
          gte: start,
          lt: end
        }
      }
    });

    if (existingAppointment) {
      return res.status(400).json({
        message: "El paciente ya tiene una cita programada en esta fecha y hora",
        existingAppointmentId: existingAppointment.id,
      });
    }

    const activeAppointments = await prisma.appointment.findMany({
      where: {
        patientId: appointment.patientId,
        status: { in: ["SCHEDULED", "CONFIRMED", "IN_PROGRESS"] },
        NOT: { id: req.params.id } // excluir la misma cita
      }
    });

    // Si no tiene citas activas → no hay conflicto
    if (activeAppointments.length > 0) {
      // Obtener IDs de los doctores que tiene activos
      const doctorIds = activeAppointments.map(a => a.doctorId);

      // Obtener la información de esos doctores
      const doctorsActive = await Promise.all(
        doctorIds.map(id =>
          axios.get(`${USER_SERVICE_URL}/id/MEDICO/${id}`, {
            headers: {
              "x-api-key": INTERNAL_API_KEY,
              Authorization: req.headers.authorization,
            },
          })
        )
      );

      const doctors = doctorsActive.map(r => r.data);

      // Verificar si alguno coincide en especialidad
      const specialtyConflict = doctors.find(
        d => d.specialtyId === newDoctorSpecialtyId
      );

      if (specialtyConflict) {
        return res.status(400).json({
          msg: "El paciente ya tiene una cita activa en esta especialidad",
          specialtyId: newDoctorSpecialtyId,
        });
      }
    }

    // Liberar turno anterior
    await axios.put(
      `${SCHEDULE_SERVICE_URL}/${appointment.scheduleId}/free`,
      {},
      { headers: { 
        Authorization: req.headers.authorization, 
        "x-api-key": INTERNAL_API_KEY } }
    );

    // Reservar nuevo turno
    await axios.put(
      `${SCHEDULE_SERVICE_URL}/${newScheduleId}/reserve`,
      { appointmentId: id },
      { headers: { 
        Authorization: req.headers.authorization, 
        "x-api-key": INTERNAL_API_KEY } }
    );

    // Actualizar cita
    const updatedAppointment = await prisma.appointment.update({
      where: { id },
      data: {
        scheduleId: newScheduleId,
        appointmentDate: newScheduleDate,
      },
    });

    const patientResponse = await axios.get(
      `${PATIENT_SERVICE_URL}/${appointment.patientId}`,
      { headers: { "x-api-key": INTERNAL_API_KEY } }
    );
    const patient = patientResponse.data;

    const userResponse = await axios.get(
      `${USER_SERVICE_URL}/id/PACIENTE/${patient.userId}`,
      { headers: { "x-api-key": INTERNAL_API_KEY, 'Authorization': req.headers.authorization } }
    );
    const user = userResponse.data;

    await sendAppointmentNotification({
      toPhone: patient.phone,
      toEmail: user.email,
      name: patient.name || 'Usuario',
      reason: appointment.reason,
      date: formatColombiaDate(newScheduleDate),
      userId: appointment.patientId,
      appointmentId: appointment.id,
      eventType: "RESCHEDULED",
    });

    // Registrar evento
    await logEvent({
      userId: req.user.userId,
      email: req.user.email,
      role: req.user.role,
      action: "RESCHEDULE_APPOINTMENT",
      outcome: "SUCCESS",
      reason: `Cita ${id} reprogramada al turno ${newScheduleId}`,
      ip: req.ip,
      userAgent: req.headers["user-agent"],
    });

    res.status(200).json({
      msg: "Cita reprogramada correctamente",
      appointment: updatedAppointment,
    });
  } catch (error) {
    console.error("Error reprogramando cita:", error);
    res.status(500).json({
      msg: "Error interno del servidor al reprogramar cita",
      error: error.message,
    });
  }
};

const updateAppointmentStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const validStatuses = ["SCHEDULED", "COMPLETED", "CANCELLED", "NO_SHOW", "CONFIRMED", "IN_PROGRESS"];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ msg: "Estado inválido" });
    }

    const appointment = await prisma.appointment.update({
      where: { id },
      data: { status },
    });

    res.status(200).json({ msg: "Estado actualizado correctamente", appointment });
  } catch (error) {
    console.error("Error actualizando estado:", error);
    if (error.code === "P2025") {
      return res.status(404).json({ msg: "Cita no encontrada" });
    }
    res.status(500).json({ msg: "Error interno del servidor", error: error.message });
  }
};

const getAppointmentByHistoryId = async (req, res) => {
    try {
      const { patientHistoryId } = req.params;

      const appointments = await prisma.appointment.findMany({
        where: { patientHistoryId },
        include: { 
          medicalRecord: true
        }
      });

      if (!appointments) {
        res.status(404).json({
          msg: "No se encontraron citas para la historia clínica."
        })
      }

      res.status(200).json(appointments);
    } catch (err) {
      console.error("Error obteniendo citas: ", err);
      res.status(500).json({
        msg: "Fallo en el servidor.",
        error: error.message
      });
    }
};

const updateDoctorOfAppointment = async (req, res) => {
  try {
    const { id } = req.params; 
    const { doctorId, newScheduleId } = req.body;

    if (!doctorId || !newScheduleId) {
      return res.status(400).json({ msg: "Falta el ID del doctor y/o el ID del nuevo turno" });
    }

    const appointment = await prisma.appointment.findUnique({ where: { id } });
    if (!appointment) {
      return res.status(404).json({ msg: "Cita no encontrada" });
    }
    
    const oldScheduleId = appointment.scheduleId;
    const newScheduleRes = await axios.get(
      `${SCHEDULE_SERVICE_URL}/${newScheduleId}`,
      { headers: { 
          Authorization: req.headers.authorization, 
          "x-api-key": INTERNAL_API_KEY } }
    );

    if (!newScheduleRes.data.isAvailable) {
      return res.status(400).json({ msg: "El nuevo turno no está disponible" });
    }
    
    if (newScheduleRes.data.doctorId !== doctorId) {
        return res.status(400).json({ msg: "El turno seleccionado no pertenece al doctor." });
    }

    await axios.put(
      `${SCHEDULE_SERVICE_URL}/${oldScheduleId}/free`,
      {},
      { headers: { 
          Authorization: req.headers.authorization, 
          "x-api-key": INTERNAL_API_KEY } }
    );

    await axios.put(
      `${SCHEDULE_SERVICE_URL}/${newScheduleId}/reserve`,
      { appointmentId: id },
      { headers: { 
          Authorization: req.headers.authorization, 
          "x-api-key": INTERNAL_API_KEY } }
    );

    const newRawDate = new Date(newScheduleRes.data.startTime);
    const newScheduleDate = new Date(newRawDate.getTime());

    const updatedAppointment = await prisma.appointment.update({
      where: { id },
      data: {
        scheduleId: newScheduleId,
        doctorId: doctorId,
        appointmentDate: newScheduleDate 
      },
    });

    res.status(200).json({ 
      msg: "Doctor y turno actualizados correctamente", 
      appointment: updatedAppointment 
    });

  } catch (error) {
    console.error("Error actualizando doctor: ", error);
    res.status(500).json({
        msg: "Fallo en el servidor al actualizar doctor.",
        error: error.message
      });
  }
};

const getFilteredAppointments = async (req, res) => {
    try {
        const userId = req.user.userId; 
        const userRole = req.user.role; 

        const { 
            doctorId: queryDoctorId, 
            patientId: queryPatientId, 
            status, 
            date, 
            specialty 
        } = req.query;

        const where = {};
        const INTERNAL_API_KEY = process.env.INTERNAL_API_KEY;
        
        const headers = { 
            Authorization: req.headers.authorization, 
            "x-api-key": INTERNAL_API_KEY 
        };

        if (userRole === "PACIENTE") {
            if (!PATIENT_SERVICE_URL) throw new Error("Falta PATIENT_SERVICE_URL.");

            try {
                const patientServiceResponse = await axios.get(
                    `${PATIENT_SERVICE_URL}/user/${userId}`, 
                    { headers }
                );
                
                const patientData = patientServiceResponse.data;
                if (!patientData || !patientData.id) {
                    return res.status(404).json({ msg: "Perfil de paciente no encontrado." });
                }
                where.patientId = patientData.id; 

            } catch (err) {
                console.error("Error obteniendo patientId:", err.message);
                return res.status(500).json({ msg: "Error validando identidad del paciente." });
            }

        } else if (userRole === "MEDICO") {
            where.doctorId = userId;
        }

        if (queryDoctorId) {
            if (userRole === "MEDICO") {
                if (queryDoctorId !== userId) return res.status(200).json([]);
            } else {
                where.doctorId = queryDoctorId;
            }
        }

        if (queryPatientId) {
            if (userRole === "PACIENTE") {
                if (queryPatientId !== where.patientId) return res.status(200).json([]);
            } else {
                where.patientId = queryPatientId;
            }
        }

        if (status) {
            if (status.includes(',')) {
                where.status = { in: status.split(',') };
            } else {
                where.status = status;
            }
        }

        if (date) {
            const startDate = new Date(date);
            startDate.setUTCHours(0, 0, 0, 0); 
            
            const startOfColombiaDay = new Date(startDate.getTime());
            const endOfColombiaDay = new Date(startOfColombiaDay.getTime() + 24 * 60 * 60 * 1000);

            where.appointmentDate = {
                gte: startOfColombiaDay,
                lt: endOfColombiaDay,
            };
        }

        if (specialty) {
            try {
                const usersResponse = await axios.get(
                    `${USER_SERVICE_URL}/doctors/specialty/${specialty}`,
                    { headers }
                );
                
                const doctorIdsBySpecialty = usersResponse.data.map(doctor => doctor.id);

                if (doctorIdsBySpecialty.length === 0) {
                    return res.status(200).json([]);
                }

                if (where.doctorId) {
                    if (!doctorIdsBySpecialty.includes(where.doctorId)) {
                         return res.status(200).json([]);
                    }
                } else {
                    where.doctorId = { in: doctorIdsBySpecialty };
                }

            } catch (err) {
                console.error("Error filtrando por especialidad:", err.message);
                return res.status(500).json({ msg: "Error consultando doctores por especialidad." });
            }
        }

        const appointments = await prisma.appointment.findMany({
            where,
            orderBy: { appointmentDate: 'asc' },
            include: { medicalRecord: true }
        });

        res.status(200).json(appointments);

    } catch (error) {
        console.error("Error filtrando citas:", error);
        res.status(500).json({ msg: "Error interno del servidor", error: error.message });
    }
};

const updateAppointmentData = async (req, res) => {
  try {
    const { id } = req.params;
    const { reason, notes } = req.body;

    const updatedAppointment = await prisma.appointment.update({
      where: { id },
      data: {
        reason,
        notes
      }
    });

    if (!updatedAppointment) {
      res.status(404).json({ msg: "Cita no encontrada." })
    }

    res.status(200).json({ msg: "Cita actualizada correctamente.", updatedAppointment })
  } catch (error) {
    console.error("Fallo interno del servidor: ", error)
    res.status(500).json({ msg: "Error interno del servidor." })
  }
};

module.exports = {
  getAppointmentById,
  createAppointment,
  updateAppointmentStatus,
  getAppointmentByHistoryId,
  cancelAppointment,
  rescheduleAppointment,
  updateDoctorOfAppointment,
  getFilteredAppointments,
  updateAppointmentData,
};
