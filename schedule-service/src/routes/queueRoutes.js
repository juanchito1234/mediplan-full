const express = require('express');
const router = express.Router();
const queueController = require('../controllers/queueController');
const authenticateJWT = require("../middlewares/authMiddleware");
const authorize = require("../middlewares/authorize");

router.post("/join", authenticateJWT, authorize(["PACIENTE"]), queueController.joinQueue);
router.get("/doctor/:doctorId/current", authenticateJWT, authorize(["ADMIN", "MEDICO"]), queueController.getDoctorQueueView);
router.get("/doctor/:doctorId/current-patient", authenticateJWT, authorize(["ADMIN", "MEDICO"]), queueController.getCurrentPatient);
router.get("/doctor/:doctorId/history", authenticateJWT, authorize(["ADMIN", "MEDICO"]), queueController.getPatientHistoryByDoctor);
router.post("/call-next", authenticateJWT, authorize(["MEDICO"]), queueController.callNextPatient);
router.put("/ticket/:ticketId/complete", authenticateJWT, authorize(["MEDICO"]), queueController.completeAppointment);
router.get("/ticket/:ticketId/position", authenticateJWT, authorize(["PACIENTE"]), queueController.getPatientPosition);
router.delete("/:queueId", authenticateJWT, authorize(["ADMIN", "MEDICO"]), queueController.clearQueue);
router.delete("/ticket/:ticketId/cancel", authenticateJWT, authorize(["PACIENTE", "MEDICO", "ADMIN"]), queueController.cancelSchedule);

module.exports = router;