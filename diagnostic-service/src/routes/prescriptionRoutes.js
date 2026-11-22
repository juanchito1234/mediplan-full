const express = require("express");
const router = express.Router();
const prescriptionController = require("../controllers/prescriptionController");
const authenticateJWT = require('../middleware/authMiddleware');
const authorize = require('../middleware/authorize');

router.post("/", authenticateJWT, authorize(["MEDICO", "ADMIN"]), prescriptionController.createPrescription);
router.get("/patient/:patientId", authenticateJWT, authorize(["MEDICO", "ADMIN", "PACIENTE"]), prescriptionController.getPrescriptionsByPatient);
router.get("/doctor/:doctorId", authenticateJWT, authorize(["MEDICO", "ADMIN"]), prescriptionController.getPrescriptionsByDoctor);
router.post("/generate-pdf/:id", authenticateJWT, authorize(["MEDICO", "ADMIN", "PACIENTE"]), prescriptionController.generatePrescriptionPDF);

module.exports = router;
