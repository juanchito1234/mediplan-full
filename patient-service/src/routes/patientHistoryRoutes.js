const express = require("express");
const router = express.Router();
const historyController = require("../controllers/patientHistoryController");
const authenticateJWT = require('../middleware/authMiddleware');
const authorize = require('../middleware/authorize');

router.get("/:patientId", authenticateJWT, authorize(["ADMIN", "MEDICO", "PACIENTE"]), historyController.getPatientHistory);
router.put("/:id", authenticateJWT, authorize(["ADMIN", "MEDICO"]), historyController.updatePatientHistory);

module.exports = router;
