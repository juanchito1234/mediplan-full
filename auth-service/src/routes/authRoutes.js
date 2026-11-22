const express = require("express");
const router = express.Router();
const authController = require("../controllers/authController");
const emailConfig = require("../config/emailConfig");
const authenticateJWT = require('../middlewares/authMiddleware');
const authorize = require('../middlewares/authorize');

router.post("/sign-up",  authController.signUp);
router.post("/verify-email", authController.verifyEmail);
router.post("/resend-verification", authController.resendVerificationCode);
router.post("/sign-in", authController.signIn);
router.post("/verify-2fa", authController.verify2faLogin);
router.post("/refresh-token", authController.refreshToken);
router.post("/logout", authController.logout);
router.post("/password-reset", authController.requestPasswordReset);
router.post("/verify-password", authController.resetPasswordWithCode);

router.post("/send-welcome-email", async (req, res) => {
  const { email, fullname, verificationCode } = req.body;

  if (!email || !fullname || !verificationCode) {
    return res.status(400).json({ success: false, msg: "Faltan campos requeridos" });
  }

  try {
    const result = await emailConfig.sendVerificationEmail(email, fullname, verificationCode);

    if (result.success) {
      return res.status(200).json({ success: true, messageId: result.messageId });
    } else {
      return res.status(500).json({ success: false, msg: "Error enviando correo", error: result.error });
    }
  } catch (err) {
    return res.status(500).json({ success: false, msg: "Fallo interno enviando correo" });
  }
});

module.exports = router;
