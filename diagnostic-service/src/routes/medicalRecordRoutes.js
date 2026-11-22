const express = require("express");
const router = express.Router();
const medicalRecordController = require("../controllers/medicalRecordController");
const authenticateJWT = require('../middleware/authMiddleware');
const authorize = require('../middleware/authorize');
const { uploadMultiple } = require('../config/multer')

router.post("/", authenticateJWT, authorize(["MEDICO"]), uploadMultiple, medicalRecordController.createMedicalRecord);
router.get("/history/:patientHistoryId", authenticateJWT, authorize(["MEDICO", "PACIENTE"]), medicalRecordController.getMedicalRecordsByHistory);
router.put("/:id", authenticateJWT, authorize(["MEDICO"]), uploadMultiple, medicalRecordController.updateMedicalRecord);
router.get("/Patient/:patientId", authenticateJWT, medicalRecordController.getMedicalRecordsByPatient);
router.get("/search-params", authenticateJWT, authorize(["MEDICO"]), medicalRecordController.getMedicalRecordsByParams);

module.exports = router;
