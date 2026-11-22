const { PrismaClient } = require("../generated/prisma");
const prisma = new PrismaClient();
const axios = require("axios");

function toUTCFromColombia(localDate) {
  // América/Bogotá está a UTC-5 y no usa horario de verano
  const utcDate = new Date(localDate.getTime() + 5 * 60 * 60 * 1000);
  return utcDate;
}

// Generar automáticamente turnos para un médico
const generateSchedules = async (req, res) => {
  try {
    const { doctorId, date } = req.body;

    if (!doctorId || !date)
      return res.status(400).json({ msg: "Faltan campos doctorId o date" });

    const baseDate = new Date(date);
    const existing = await prisma.schedule.findFirst({
      where: {
        doctorId,
        date: {
          gte: new Date(baseDate.setHours(0, 0, 0, 0)),
          lt: new Date(baseDate.setHours(23, 59, 59, 999)),
        },
      },
    });

    if (existing) {
      return res.status(400).json({
        msg: "Ya existen turnos generados para este médico en esa fecha",
      });
    }

    const morningStart = 8; // 8 AM
    const morningEnd = 12; // 12 PM
    const afternoonStart = 14; // 2 PM
    const afternoonEnd = 18; // 6 PM
    const slotMinutes = 30;

    const schedules = [];

    function generateSlots(startHour, endHour) {
      for (let hour = startHour; hour < endHour; hour++) {
        for (let minute = 0; minute < 60; minute += slotMinutes) {
          // Crear fecha base en la zona local de Colombia
          const localStart = new Date(date);
          localStart.setHours(hour, minute, 0, 0);

          const localEnd = new Date(localStart);
          localEnd.setMinutes(localEnd.getMinutes() + slotMinutes);

          // Convertir a UTC antes de guardar
          const startTime = toUTCFromColombia(localStart);
          const endTime = toUTCFromColombia(localEnd);

          schedules.push({
            doctorId,
            date: new Date(date),
            startTime,
            endTime,
          });
        }
      }
    }

    generateSlots(morningStart, morningEnd);
    generateSlots(afternoonStart, afternoonEnd);

    const created = await prisma.schedule.createMany({ data: schedules });

    // Obtener información del médico desde el microservicio de usuarios
    const doctorResponse = await axios.get(
      `http://users:3002/id/MEDICO/${doctorId}`,
      { headers: { Authorization: req.headers.authorization, "X-Internal-Request": "appointment-service" } }
    );
    const doctor = doctorResponse.data;

    res.status(201).json({
      msg: "Turnos generados exitosamente",
      count: created.count,
      doctor,
    });
  } catch (error) {
    console.error("Error generando turnos:", error);
    res.status(500).json({ msg: "Error interno", error: error.message });
  }
};

// Obtener turno por ID
const getScheduleById = async (req, res) => {
  try {
    const { id } = req.params;
    const schedule = await prisma.schedule.findUnique({ where: { id } });

    if (!schedule) {
      return res.status(404).json({ msg: "Turno no encontrado" });
    }

    res.status(200).json(schedule);
  } catch (error) {
    console.error("Error obteniendo turno por ID:", error);
    res.status(500).json({ msg: "Error interno del servidor", error: error.message });
  }
};

// Obtener turnos disponibles de un médico
const getAvailableSchedules = async (req, res) => {
  try {
    const { doctorId } = req.params;
    const { date } = req.query;

    const where = { doctorId, isAvailable: true };
    if (date) where.date = new Date(date);

    const schedules = await prisma.schedule.findMany({
      where,
      orderBy: { startTime: "asc" },
    });

    res.status(200).json(schedules);
  } catch (error) {
    res.status(500).json({ msg: "Error obteniendo turnos", error: error.message });
  }
};

// Obtener turnos de un médico (filtrando por estado y fecha)
const getDoctorSchedules = async (req, res) => {
  try {
    const { doctorId } = req.params;
    const { estado, date } = req.query; // "libres", "ocupados", y/o una fecha

    const where = { doctorId };

    // Filtrar por estado si lo envían
    if (estado === "libres") where.isAvailable = true;
    else if (estado === "ocupados") where.isAvailable = false;

    // Filtrar por fecha si lo envían
    if (date) {
      const startOfDay = new Date(date);
      startOfDay.setHours(0, 0, 0, 0);

      const endOfDay = new Date(date);
      endOfDay.setHours(23, 59, 59, 999);

      where.date = {
        gte: startOfDay,
        lte: endOfDay,
      };
    }

    const schedules = await prisma.schedule.findMany({
      where,
      orderBy: { startTime: "asc" },
    });

    if (!schedules.length) {
      return res.status(404).json({
        msg: "No se encontraron turnos con los filtros especificados",
      });
    }

    res.status(200).json(schedules);
  } catch (error) {
    console.error("Error obteniendo turnos del médico:", error);
    res.status(500).json({
      msg: "Error obteniendo turnos del médico",
      error: error.message,
    });
  }
};

// Reservar un turno
const reserveSchedule = async (req, res) => {
  try {
    const { id } = req.params;
    const { appointmentId } = req.body;

    const schedule = await prisma.schedule.findUnique({ where: { id } });
    if (!schedule || !schedule.isAvailable)
      return res.status(400).json({ msg: "Turno no disponible" });

    const baseDate = new Date(schedule.date);
    baseDate.setHours(0, 0, 0, 0);

    const updated = await prisma.schedule.update({
      where: { id },
      data: {
        isAvailable: false,
        appointmentId,
      },
    });

    res.status(200).json(updated);
  } catch (error) {
    console.error("Error reservando turno:", error);
    res.status(500).json({ msg: "Error reservando turno", error: error.message });
  }
};

// Liberar un turno (si se cancela la cita)
const freeSchedule = async (req, res) => {
  try {
    const { id } = req.params;

    const updated = await prisma.schedule.update({
      where: { id },
      data: { isAvailable: true, appointmentId: null },
    });

    res.status(200).json(updated);
  } catch (error) {
    res.status(500).json({ msg: "Error liberando turno", error: error.message });
  }
};

module.exports = {
  generateSchedules,
  getScheduleById,
  getAvailableSchedules,
  getDoctorSchedules,
  reserveSchedule,
  freeSchedule,
};
