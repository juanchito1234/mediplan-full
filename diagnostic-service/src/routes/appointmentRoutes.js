const express = require("express");
const router = express.Router();
const appointmentController = require("../controllers/appointmentController");
const authenticateJWT = require('../middleware/authMiddleware');
const authorize = require('../middleware/authorize');

router.get("/filteredData", authenticateJWT, authorize(["MEDICO", "ADMIN", "PACIENTE"]), appointmentController.getFilteredAppointments);
router.post("/", authenticateJWT, authorize(["PACIENTE"]), appointmentController.createAppointment);
router.get("/history/:patientHistoryId", authenticateJWT, authorize(["MEDICO", "ADMIN", "PACIENTE"]), appointmentController.getAppointmentByHistoryId);
router.get("/:id", authenticateJWT, authorize(["MEDICO", "ADMIN", "PACIENTE"]), appointmentController.getAppointmentById);
router.patch("/:id", authenticateJWT, authorize(["MEDICO"]), appointmentController.updateAppointmentStatus);
router.delete("/:id/cancel", authenticateJWT, authorize(["MEDICO", "ADMIN", "PACIENTE"]), appointmentController.cancelAppointment);
router.put("/:id/reschedule", authenticateJWT, authorize(["MEDICO", "ADMIN", "PACIENTE"]), appointmentController.rescheduleAppointment);
router.put("/:id/doctor", authenticateJWT, authorize(["ADMIN", "PACIENTE"]), appointmentController.updateDoctorOfAppointment);
router.put("/:id", authenticateJWT, authorize(["MEDICO", "ADMIN"]), appointmentController.updateAppointmentData);

module.exports = router;
