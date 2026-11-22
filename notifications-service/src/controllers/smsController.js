const twilioService = require('../services/twilioService');
const { PrismaClient } = require('../generated/prisma');
const prisma = new PrismaClient();

const formatPhoneNumber = (number) => {
  if (!number) return null;
  // Si ya empieza con "+", lo dejamos igual
  if (number.startsWith('+')) return number;
  return `+57${number}`;
};

const handleSendSms = async (req, res) => {
  const { to, body, userId, relatedEntityId, relatedEntityType } = req.body;

  if (!to || !body) {
    return res.status(400).json({
      success: false,
      message: 'Faltan los parámetros "to" y "body".'
    });
  }

  let notificationId = null;

  try {
    // Crear registro PENDING en la BD antes de intentar enviar
    const newNotification = await prisma.notification.create({
      data: {
        type: 'SMS',
        status: 'PENDING',
        to,
        body,
        provider: 'TWILIO',
        userId: userId || null,
        relatedEntityId: relatedEntityId || null,
        relatedEntityType: relatedEntityType || null
      }
    });
    notificationId = newNotification.id;
    const formattedTo = formatPhoneNumber(to);

    const message = await twilioService.sendSms(formattedTo, body);

    await prisma.notification.update({
      where: { id: notificationId },
      data: {
        status: 'SENT',
        externalId: message.sid,
        sentAt: new Date(),
        providerResponse: message,
        logs: {
          create: {
            status: 'SENT',
            details: `Enviado a Twilio. SID: ${message.sid}`
          }
        }
      }
    });

    return res.status(200).json({
      success: true,
      message: 'SMS enviado y registrado correctamente.',
      messageSid: message.sid,
      notificationId: notificationId
    });

  } catch (error) {
    console.error('Error en handleSendSms:', error);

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
      message: 'Error al enviar el SMS.',
      error: error.message,
      notificationId: notificationId 
    });
  }
};

module.exports = {
  handleSendSms
};