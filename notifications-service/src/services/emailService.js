const { transporter, senderEmail } = require('../config/nodemailer');

const sendEmail = async (to, subject, html) => {
  try {
    const mailOptions = {
      from: senderEmail,
      to,
      subject,
      html,
      attachments,
    };

    const info = await transporter.sendMail(mailOptions);
    console.log(`Correo enviado correctamente a ${to}`);
    return info;

  } catch (error) {
    console.error('Error al enviar correo:', error.message);
    throw new Error(`Error de Nodemailer: ${error.message}`);
  }
};

module.exports = { sendEmail };
