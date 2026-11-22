const { PrismaClient } = require("../generated/prisma");
const prisma = new PrismaClient();
const axios = require("axios");

const joinQueue = async (req, res) => {
  try {
    const { scheduleId } = req.body;

    if (!scheduleId) {
      return res.status(400).json({ error: "scheduleId es requerido" });
    }

    const schedule = await prisma.schedule.findUnique({
      where: { id: scheduleId },
    });

    if (!schedule) {
      return res.status(404).json({ error: "Cita (Schedule) no encontrada" });
    }

    if (schedule.status === "WAITING") {
      return res.status(400).json({ msg: "El paciente ya está en la sala de espera" });
    }
    if (schedule.status === "IN_PROGRESS") {
      return res.status(400).json({ msg: "El paciente ya está en consulta" });
    }

    const normalizedDate = new Date(schedule.date);
    normalizedDate.setUTCHours(0, 0, 0, 0); 

    const nextDay = new Date(normalizedDate);
    nextDay.setUTCDate(nextDay.getUTCDate() + 1);

    let queue = await prisma.queue.findFirst({
      where: {
        doctorId: schedule.doctorId,
        date: {
          gte: normalizedDate,
          lt: nextDay          
        },
      },
    });

    if (!queue) {
      queue = await prisma.queue.create({
        data: {
          doctorId: schedule.doctorId,
          date: normalizedDate,
          status: "ACTIVE",
        },
      });
    }

    const limite = await prisma.schedule.count({
      where: {
        queueId: queue.id,
        status: "WAITING",
      },
    });

    if (limite >= 5) {
      return res.status(429).json({ msg: "Cola llena. Intente mas tarde" });
    }

    const updatedSchedule = await prisma.schedule.update({
      where: { id: scheduleId },
      data: {
        status: "WAITING",       
        checkInTime: new Date(), 
        queueId: queue.id,       
      },
    });

    return res.status(200).json({
      msg: "Paciente en sala de espera",
      ticket: updatedSchedule,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Error al unirse a la cola", detail: err.message });
  }
};

/**
 * @swagger
 * /api/v1/schedules/queues/doctor/{doctorId}/current:
 *   get:
 *     summary: Obtiene la vista de la cola de pacientes para un doctor en una fecha específica (citas confirmadas)
 *     tags:
 *       - Clinical Workflow
 *     description: |
 *       Devuelve la cola del doctor para la fecha indicada, mostrando los pacientes en estado **WAITING**.
 *       Si no hay cola para ese día, devuelve un arreglo vacío.
 *
 *     parameters:
 *       - in: path
 *         name: doctorId
 *         required: true
 *         schema:
 *           type: string
 *         description: ID del doctor.
 *
 *       - in: query
 *         name: date
 *         required: true
 *         schema:
 *           type: string
 *           example: "2025-03-15"
 *         description: Fecha a consultar (formato YYYY-MM-DD).
 *
 *     responses:
 *       200:
 *         description: Cola encontrada o vacía.
 *         content:
 *           application/json:
 *             examples:
 *               emptyQueue:
 *                 summary: Cola vacía
 *                 value:
 *                   msg: "La cola para hoy está vacía. Nadie ha hecho check-in."
 *                   schedules: []
 *
 *               queueFound:
 *                 summary: Cola del doctor
 *                 value:
 *                   id: "queue123"
 *                   doctorId: "doc001"
 *                   date: "2025-03-15T00:00:00.000Z"
 *                   schedules:
 *                     - id: "sch11"
 *                       startTime: "2025-03-15T13:00:00.000Z"
 *                       checkInTime: "2025-03-15T12:45:00.000Z"
 *                       status: "WAITING"
 *                       appointmentId: "app998"
 *
 *       400:
 *         description: Falta el parámetro "date".
 *         content:
 *           application/json:
 *             example:
 *               error: "La 'date' es requerida (YYYY-MM-DD)"
 *
 *       500:
 *         description: Error interno al obtener la cola.
 *         content:
 *           application/json:
 *             example:
 *               error: "Error obteniendo la cola"
 */
const getDoctorQueueView = async (req, res) => {
  try {
    const { doctorId } = req.params; 
    const { date } = req.query;

    if (!date) {
      return res.status(400).json({ error: "La 'date' es requerida (YYYY-MM-DD)" });
    }

    const targetDate = new Date(`${date}T00:00:00.000Z`);

    const nextDay = new Date(targetDate);
    nextDay.setUTCDate(nextDay.getUTCDate() + 1);

    const queue = await prisma.queue.findFirst({
      where: {
        doctorId,
        date: { gte: targetDate, lt: nextDay },
      },
      include: {
        schedules: {
          where: {
            status: "WAITING",
          },
          orderBy: [
            { startTime: "asc" }, 
            { checkInTime: "asc" }, 
          ],
        },
      },
    });

    if (!queue) {
      return res.status(200).json({ 
        msg: "La cola para hoy está vacía. Nadie ha hecho check-in.",
        schedules: []
      });
    }

    return res.json(queue);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Error obteniendo la cola" });
  }
};

const callNextPatient = async (req, res) => {
  try {
    const { doctorId, date } = req.body; 

    if (!doctorId || !date) {
      return res.status(400).json({ error: "doctorId y date son requeridos" });
    }

    const targetDate = new Date(date);
    targetDate.setHours(0, 0, 0, 0);
    const nextDay = new Date(targetDate);
    nextDay.setDate(nextDay.getDate() + 1);

    const queue = await prisma.queue.findFirst({
      where: {
        doctorId,
        date: { gte: targetDate, lt: nextDay },
      },
      include: {
        schedules: {
          where: { status: "WAITING" },
          orderBy: [
            { startTime: "asc" },
            { checkInTime: "asc" },
          ],
          take: 1, 
        },
      },
    });

    if (!queue || !queue.schedules || queue.schedules.length === 0) {
      return res.status(404).json({ msg: "No hay pacientes en espera" });
    }

    const nextPatient = queue.schedules[0];

    const patientInProgress = await prisma.schedule.update({
      where: { id: nextPatient.id },
      data: {
        status: "IN_PROGRESS",
      },
    });

    return res.status(200).json({
      msg: "Llamando al paciente",
      patient: patientInProgress,
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Error llamando al siguiente paciente" });
  }
};

const completeAppointment = async (req, res) => {
  try {
    const { ticketId } = req.params; 

    const completedSchedule = await prisma.schedule.update({
      where: { id: ticketId },
      data: {
        status: "DONE",
      },
    });

    res.status(200).json({
      msg: "Consulta finalizada",
      schedule: completedSchedule,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Error finalizando la consulta" });
  }
};

const getPatientPosition = async (req, res) => {
  try {
    const { ticketId } = req.params; 

    const myTicket = await prisma.schedule.findUnique({
      where: { id: ticketId },
    });

    if (!myTicket) {
      return res.status(404).json({ error: "Ticket no encontrado" });
    }

    if (myTicket.status === "SCHEDULED") {
      return res.json({ position: null, status: "SCHEDULED", msg: "Aún no has hecho check-in" });
    }
    if (myTicket.status === "IN_PROGRESS") {
      return res.json({ position: 0, status: "IN_PROGRESS", msg: "Estás en consulta" });
    }
    if (myTicket.status === "DONE") {
      return res.json({ position: null, status: "DONE", msg: "Tu consulta ha finalizado" });
    }
    const targetDate = new Date(myTicket.date);
    targetDate.setHours(0, 0, 0, 0);
    const nextDay = new Date(targetDate);
    nextDay.setDate(nextDay.getDate() + 1);

    const queue = await prisma.queue.findFirst({
      where: {
        doctorId: myTicket.doctorId,
        date: { gte: targetDate, lt: nextDay },
      },
      include: {
        schedules: {
          where: { status: "WAITING" },
          orderBy: [
            { startTime: "asc" },
            { checkInTime: "asc" },
          ],
        },
      },
    });

    if (!queue) {
       return res.status(404).json({ error: "Cola no encontrada" });
    }

    const position = queue.schedules.findIndex(s => s.id === ticketId);

    if (position === -1) {
      return res.status(404).json({ error: "Ticket no encontrado en la cola de espera" });
    }

    return res.json({ position: position + 1, status: "WAITING" });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Error obteniendo la posición" });
  }
};

const clearQueue = async (req, res) => {
  try {
    const { queueId } = req.params;

    await prisma.schedule.updateMany({
      where: { queueId },
      data: { queueId: null },
    });

    await prisma.queue.update({
      where: { id: queueId },
      data: { status: "CLOSED" },
    });

    res.json({ message: "Cola cerrada y schedules desasociados" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Error limpiando la cola" });
  }
};

const cancelSchedule = async (req, res) => {
  try {
    const { ticketId } = req.params;

    const schedule = await prisma.schedule.findFirst({
      where: { id: ticketId },
    });

    if (!schedule) {
      res.status(404).json({msg: "Turno no encontrado."});
    }

    if (schedule.status === "DONE") {
      res.status(400).json({msg: "El turno ya fue atendido."});
    }

    const queueId = schedule.queueId;

    const updatedSchedule = await prisma.schedule.update({
      where: { id: ticketId },
      data: {
        status: "CANCELED",
        queueId,       
      },
    });

    const queue = await prisma.queue.findFirst({
      where: {id: queueId}
    });

    res.status(200).json({msg: "Turno cancelado correctamente.", updatedSchedule, queue})

  } catch (error) {
    res.status(500).json({msg: "Error interno del servidor", error})
  }
}

/**
 * @swagger
 * /api/v1/schedules/queues/doctor/{doctorId}/current-patient:
 *   get:
 *     summary: Obtiene el paciente que actualmente está siendo atendido por un doctor
 *     tags:
 *       - Clinical Workflow
 *     description: |
 *       Retorna el paciente que está actualmente en consulta para un doctor específico.
 *       Si el doctor está libre, retorna patient = null y user = null.
 *
 *     parameters:
 *       - in: path
 *         name: doctorId
 *         required: true
 *         schema:
 *           type: string
 *         description: ID del doctor.
 *
 *     responses:
 *       200:
 *         description: Paciente encontrado o doctor libre.
 *         content:
 *           application/json:
 *             examples:
 *               doctorFree:
 *                 summary: Doctor libre
 *                 value:
 *                   msg: "Doctor libre. No hay paciente en consulta actualmente."
 *                   patient: null
 *                   user: null
 *               patientFound:
 *                 summary: Paciente en consulta
 *                 value:
 *                   msg: "Paciente en consulta"
 *                   patient:
 *                     id: "patient123"
 *                     userId: "user999"
 *                     name: "Carlos Gómez"
 *                   user:
 *                     id: "user999"
 *                     fullname: "Carlos Gómez"
 *                     email: "carlos@example.com"
 *
 *       400:
 *         description: doctorId no enviado.
 *         content:
 *           application/json:
 *             example:
 *               error: "El doctorId es requerido"
 *
 *       404:
 *         description: Recurso no encontrado (appointment, patient o user).
 *         content:
 *           application/json:
 *             examples:
 *               appointmentNotFound:
 *                 value:
 *                   error: "Cita (Appointment) no encontrada o no tiene patientId."
 *               patientNotFound:
 *                 value:
 *                   error: "Paciente no encontrado o no tiene userId."
 *               userNotFound:
 *                 value:
 *                   error: "Usuario (User) no encontrado."
 *
 *       500:
 *         description: Error interno del servidor.
 *         content:
 *           application/json:
 *             example:
 *               msg: "Error interno del servidor"
 *               error: "Descripción del error"
 */
const getCurrentPatient = async (req, res) => {
  const { doctorId } = req.params;

  try {
    if (!doctorId) {
      return res.status(400).json({ error: "El doctorId es requerido" });
    }

    const currentSchedule = await prisma.schedule.findFirst({
      where: {
        doctorId: doctorId,
        status: "IN_PROGRESS",
      },
      select: {
        appointmentId: true,
      }
    });

    if (!currentSchedule || !currentSchedule.appointmentId) {
      return res.status(200).json({
        msg: "Doctor libre. No hay paciente en consulta actualmente.",
        patient: null,
        user: null
      });
    }

    const { appointmentId } = currentSchedule;

    const APPOINTMENT_SERVICE_URL = process.env.APPOINTMENT_SERVICE_URL;
    const PATIENT_SERVICE_URL = process.env.PATIENT_SERVICE_URL;
    const USER_SERVICE_URL = process.env.USER_SERVICE_URL;
    const INTERNAL_API_KEY = process.env.INTERNAL_API_KEY;

    if (!APPOINTMENT_SERVICE_URL || !PATIENT_SERVICE_URL || !USER_SERVICE_URL) {
        throw new Error("Faltan URLs de servicio en las variables de entorno (.env).");
    }

    const appointmentResponse = await axios.get(
      `${APPOINTMENT_SERVICE_URL}/appointments/${appointmentId}`,
      { headers: { 
          Authorization: req.headers.authorization, 
          "x-api-key": INTERNAL_API_KEY } } 
    );
    const appointment = appointmentResponse.data;

    if (!appointment || !appointment.patientId) {
        return res.status(404).json({ error: "Cita (Appointment) no encontrada o no tiene patientId." });
    }

    const { patientId } = appointment;

    const patientResponse = await axios.get(
      `${PATIENT_SERVICE_URL}/${patientId}`, 
      { headers: { 
          Authorization: req.headers.authorization, 
          "x-api-key": INTERNAL_API_KEY } }
    );
    const patient = patientResponse.data;

    if (!patient || !patient.userId) {
        return res.status(404).json({ error: "Paciente no encontrado o no tiene userId." });
    }

    const { userId } = patient;

    const userResponse = await axios.get(
      `${USER_SERVICE_URL}/id/PACIENTE/${userId}`,
      { headers: { 
          Authorization: req.headers.authorization, 
          "x-api-key": INTERNAL_API_KEY } }
    );
    const user = userResponse.data;

    if (!user) {
        return res.status(404).json({ error: "Usuario (User) no encontrado." });
    }

    return res.status(200).json({
      msg: "Paciente en consulta",
      patient,
      user
    });

  } catch (error) {
    console.error("Error en getCurrentPatient:", error.message);
    
    if (axios.isAxiosError(error)) {
        return res.status(error.response?.status || 503).json({ 
            error: "Error al comunicarse con un servicio externo", 
            detail: error.message,
            externalServiceResponse: error.response?.data
        });
    }

    res.status(500).json({ msg: "Error interno del servidor", error: error.message });
  }
};

/**
 * @swagger
 * /api/v1/schedules/queues/doctor/{doctorId}/history:
 *   get:
 *     summary: Obtiene el historial de pacientes atendidos por un doctor en una fecha específica
 *     tags:
 *       - Clinical Workflow
 *     description: |
 *       Devuelve los pacientes asociados al doctor cuyo estado de agenda (**schedule**) sea **DONE**, 
 *       es decir, ya fueron atendidos en la fecha indicada.
 *
 *     parameters:
 *       - in: path
 *         name: doctorId
 *         required: true
 *         schema:
 *           type: string
 *         description: ID del doctor.
 *
 *       - in: query
 *         name: date
 *         required: true
 *         schema:
 *           type: string
 *           example: "2025-03-15"
 *         description: Fecha a consultar (formato YYYY-MM-DD).
 *
 *     responses:
 *       200:
 *         description: Historial encontrado o vacío.
 *         content:
 *           application/json:
 *             examples:
 *               emptyHistory:
 *                 summary: No hay pacientes atendidos en esa fecha
 *                 value:
 *                   msg: "La cola para hoy está vacía. Nadie ha hecho check-in."
 *                   schedules: []
 *
 *               historyFound:
 *                 summary: Historial de pacientes atendidos
 *                 value:
 *                   id: "queue123"
 *                   doctorId: "doc001"
 *                   date: "2025-03-15T00:00:00.000Z"
 *                   schedules:
 *                     - id: "sch88"
 *                       startTime: "2025-03-15T09:00:00.000Z"
 *                       checkInTime: "2025-03-15T08:50:00.000Z"
 *                       status: "DONE"
 *                       appointmentId: "app450"
 *
 *       400:
 *         description: Falta el parámetro requerido "date".
 *         content:
 *           application/json:
 *             example:
 *               error: "La 'date' es requerida (YYYY-MM-DD)"
 *
 *       500:
 *         description: Error interno al obtener el historial.
 *         content:
 *           application/json:
 *             example:
 *               error: "Error obteniendo la cola"
 */
const getPatientHistoryByDoctor = async (req, res) => {
  try {
    const { doctorId } = req.params; 
    const { date } = req.query;

    if (!date) {
      return res.status(400).json({ error: "La 'date' es requerida (YYYY-MM-DD)" });
    }

    const targetDate = new Date(`${date}T00:00:00.000Z`);

    const nextDay = new Date(targetDate);
    nextDay.setUTCDate(nextDay.getUTCDate() + 1);

    const queue = await prisma.queue.findFirst({
      where: {
        doctorId,
        date: { gte: targetDate, lt: nextDay },
      },
      include: {
        schedules: {
          where: {
            status: "DONE",
          },
          orderBy: [
            { startTime: "asc" }, 
            { checkInTime: "asc" }, 
          ],
        },
      },
    });

    if (!queue) {
      return res.status(200).json({ 
        msg: "La cola para hoy está vacía. Nadie ha hecho check-in.",
        schedules: []
      });
    }

    return res.json(queue);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Error obteniendo la cola" });
  }
};

module.exports = {
  joinQueue,
  getDoctorQueueView,
  getCurrentPatient,
  callNextPatient,
  completeAppointment,
  getPatientPosition,
  clearQueue,
  cancelSchedule,
  getPatientHistoryByDoctor,
};