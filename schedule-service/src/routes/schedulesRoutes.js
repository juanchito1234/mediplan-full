const express = require('express');
const router = express.Router();
const scheduleController = require('../controllers/schedulesController');
const authenticateJWT = require("../middlewares/authMiddleware");
const authorize = require("../middlewares/authorize");

router.post("/generate", authenticateJWT, authorize(["ADMIN", "MEDICO", "PACIENTE"]), scheduleController.generateSchedules);
router.get("/:id", authenticateJWT, authorize(["ADMIN", "MEDICO", "PACIENTE"]), scheduleController.getScheduleById);
router.get("/doctor/:doctorId/available", authenticateJWT, authorize(["ADMIN", "MEDICO", "PACIENTE"]), scheduleController.getAvailableSchedules);
router.put("/:id/reserve", authenticateJWT, authorize(["ADMIN", "MEDICO", "PACIENTE"]), scheduleController.reserveSchedule);
router.put("/:id/free", authenticateJWT, authorize(["ADMIN", "MEDICO", "PACIENTE"]), scheduleController.freeSchedule);
router.get("/doctor/:doctorId", authenticateJWT, authorize(["ADMIN", "MEDICO", "PACIENTE"]), scheduleController.getDoctorSchedules);

module.exports = router;
