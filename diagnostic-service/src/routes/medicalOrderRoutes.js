const express = require("express");
const router = express.Router();
const medicalOrderController = require("../controllers/MedicalOrderController");
const authenticateJWT = require('../middleware/authMiddleware');
const authorize = require('../middleware/authorize');

router.post("/laboratory", authenticateJWT, authorize(["MEDICO", "ADMIN"]), medicalOrderController.createLaboratoryOrder);
router.post("/radiology", authenticateJWT, authorize(["MEDICO", "ADMIN"]), medicalOrderController.createRadiologyOrder);
router.get("/", authenticateJWT, authorize(["MEDICO", "ADMIN", "ENFERMERO"]), medicalOrderController.getAllOrders);
router.get("/:id", authenticateJWT, authorize(["MEDICO", "ADMIN", "ENFERMERO"]), medicalOrderController.getOrderById);
router.get("/patient/:patientId", authenticateJWT, authorize(["MEDICO", "ADMIN", "PACIENTE", "ENFERMERO"]), medicalOrderController.getOrdersByPatient);
router.get("/doctor/:doctorId", authenticateJWT, authorize(["MEDICO", "ADMIN", "ENFERMERO"]), medicalOrderController.getOrdersByDoctor);

module.exports = router;
