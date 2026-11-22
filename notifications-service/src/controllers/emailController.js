const { PrismaClient } = require('../generated/prisma');
const prisma = new PrismaClient();
const emailService = require('../services/emailService');

const handleSendEmail = async (req, res) => {
  const { to, subject, message, userId, relatedEntityId, relatedEntityType, name } = req.body;

  const attachments = (req.files || []).map(file => ({
    filename: file.originalname,
    content: file.buffer
  }));

  if (!to || !subject || !message) {
    return res.status(400).json({
      success: false,
      message: 'Faltan los parámetros "to", "subject" o "message".'
    });
  }

  let notificationId = null;

  try {
    // Crear registro PENDING
    const newNotification = await prisma.notification.create({
      data: {
        type: 'EMAIL',
        status: 'PENDING',
        to,
        body: message,
        provider: 'NODEMAILER',
        userId: userId || null,
        relatedEntityId: relatedEntityId || null,
        relatedEntityType: relatedEntityType || null
      }
    });
    notificationId = newNotification.id;

    // Generar HTML con estilo básico
    const html = `
      <div style="
        font-family: Arial, sans-serif;
        background-color: #f9f9f9;
        padding: 20px;
        border-radius: 8px;
        border: 1px solid #eee;
        color: #333;
        max-width: 600px;
        margin: auto;
      ">
        <h2 style="color: #4A90E2; text-align: center;">📬 Notificación del sistema</h2>
        <p style="font-size: 15px; line-height: 1.5;">
          Hola <b>${name || 'usuario'}</b>,
        </p>
        <p style="font-size: 15px; line-height: 1.5;">
          ${message}
        </p>
        <hr style="border:none;border-top:1px solid #ddd;margin:20px 0;">
        <p style="font-size: 13px; color: #777; text-align: center;">
          © ${new Date().getFullYear()} MedCore. Todos los derechos reservados.
        </p>
      </div>
    `;

    // Enviar correo
    const info = await emailService.sendEmail(to, subject, html, attachments);

    // Actualizar estado a SENT
    await prisma.notification.update({
      where: { id: notificationId },
      data: {
        status: 'SENT',
        sentAt: new Date(),
        providerResponse: info,
        logs: {
          create: {
            status: 'SENT',
            details: `Correo enviado. Message ID: ${info.messageId}`
          }
        }
      }
    });

    return res.status(200).json({
      success: true,
      message: 'Correo enviado y registrado correctamente.',
      messageId: info.messageId,
      notificationId
    });

  } catch (error) {
    console.error('Error en handleSendEmail:', error);

    if (notificationId) {
      await prisma.notification.update({
        where: { id: notificationId },
        data: {
          status: 'FAILED',
          errorDetails: error.message,
          logs: {
            create: {
              status: 'FAILED',
              details: error.message
            }
          }
        }
      });
    }

    return res.status(500).json({
      success: false,
      message: 'Error al enviar el correo electrónico.',
      error: error.message,
      notificationId
    });
  }
};

module.exports = { handleSendEmail };
