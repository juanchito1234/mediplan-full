const { client, twilioPhoneNumber } = require('../config/twilio');

const sendSms = async (to, body) => {
  try {
    const message = await client.messages.create({
      body: body,
      from: twilioPhoneNumber, 
      to: to                    
    });

    return message;

  } catch (error) {
    console.error('Error al enviar SMS:', error.message);
    throw new Error(`Error de Twilio: ${error.message}`);
  }
};

module.exports = {
  sendSms
};