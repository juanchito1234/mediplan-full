const express = require("express");
const router = express.Router();
const { getAllAudits } = require("../controllers/auditController");
const authenticateJWT = require("../middleware/authMiddleware");
const authorize = require("../middleware/authorize");

// Solo los administradores pueden ver el historial de auditoría
router.get("/", authenticateJWT, authorize(["ADMIN"]), getAllAudits);

module.exports = router;
