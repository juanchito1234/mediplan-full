const axios = require("axios");
const NOTIFICATION_SERVICE_URL = process.env.NOTIFICATION_SERVICE_URL;
const INTERNAL_API_KEY = process.env.INTERNAL_API_KEY;

/**
 * Envía SMS y correo según el evento de la cita.
 * @param {Object} options - Parámetros de notificación
 * @param {string} options.toPhone - Teléfono del paciente
 * @param {string} options.toEmail - Correo del paciente
 * @param {string} options.name - Nombre del paciente
 * @param {string} options.reason - Motivo de la cita
 * @param {string} options.date - Fecha legible de la cita
 * @param {string} options.userId - ID del paciente
 * @param {string} options.appointmentId - ID de la cita
 * @param {"CREATED"|"RESCHEDULED"|"CANCELLED"} options.eventType - Tipo de evento
 */
async function sendAppointmentNotification({
  toPhone,
  toEmail,
  name,
  reason,
  date,
  userId,
  appointmentId,
  eventType,
  attachments = []
}) {
  if (!NOTIFICATION_SERVICE_URL) {
    console.warn("⚠️ NOTIFICATION_SERVICE_URL no configurada, no se enviarán notificaciones.");
    return;
  }

  // ensajes según tipo de evento
  let subject, smsMessage, emailMessage;

  switch (eventType) {
    case "CREATED":
      subject = "Confirmación de cita médica";
      smsMessage = `Hola ${name}, tu cita ha sido confirmada para el ${date}. Motivo: ${reason}.`;
      emailMessage = `Tu cita ha sido confirmada para el ${date}. Motivo: ${reason}.`;
      break;

    case "RESCHEDULED":
      subject = "Tu cita ha sido reprogramada";
      smsMessage = `Hola ${name}, tu cita ha sido reprogramada para el ${date}. Motivo: ${reason}.`;
      emailMessage = `Tu cita ha sido reprogramada para el ${date}. Motivo: ${reason}.`;
      break;

    case "CANCELLED":
      subject = "Tu cita ha sido cancelada";
      smsMessage = `Hola ${name}, lamentamos informarte que tu cita programada para el ${date} ha sido cancelada.`;
      emailMessage = `Tu cita programada para el ${date} ha sido cancelada. Si deseas reagendar, puedes hacerlo desde el portal.`;
      break;

    default:
      console.warn("Tipo de evento desconocido:", eventType);
      return;
  }

  try {
    /*// Enviar SMS
    if (toPhone) {
      await axios.post(
        `${NOTIFICATION_SERVICE_URL}/send`,
        {
          to: toPhone,
          body: smsMessage,
          userId,
          relatedEntityId: appointmentId,
          relatedEntityType: "APPOINTMENT",
        },
        { headers: { "x-api-key": INTERNAL_API_KEY } }
      );
    }*/

    console.log("📧 Email destino:", toEmail);
    if (toEmail) {
    
      const form = new FormData();

      form.append("to", toEmail);
      form.append("subject", subject);
      form.append("name", name);
      form.append("message", emailMessage);
      form.append("userId", userId);
      form.append("relatedEntityId", appointmentId);
      form.append("relatedEntityType", "APPOINTMENT");

      attachments.forEach((file, index) => {
        form.append(
          "attachments",
          file.buffer,
          {
            filename: file.originalname || `file-${index}.pdf`,
            contentType: file.mimetype || "application/pdf"
          }
        );
      });

      await axios.post(
        `${NOTIFICATION_SERVICE_URL}/email`,
        form,
        {
          headers: {
            "x-api-key": INTERNAL_API_KEY,
            ...form.getHeaders(),
          }
        }
      );
    }

    console.log(`✅ Notificación (${eventType}) enviada a ${name}`);
  } catch (err) {
    console.error(`⚠️ Error enviando notificación (${eventType}):`, err.message);
  }
}

module.exports = { sendAppointmentNotification };
