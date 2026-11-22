const express = require("express");
const router = express.Router();
const patientController = require("../controllers/patientController");
const authenticateJWT = require('../middleware/authMiddleware');
const authorize = require('../middleware/authorize');

router.post("/", authenticateJWT, authorize(["ADMIN", "MEDICO"]), patientController.createPatient);
router.get("/", authenticateJWT, authorize(["ADMIN", "MEDICO"]), patientController.getAllPatients);
router.get("/:id", authenticateJWT, authorize(["ADMIN", "MEDICO", "PACIENTE"]), patientController.getPatientById);
router.get("/user/:userId", authenticateJWT, authorize(["ADMIN", "MEDICO", "PACIENTE"]), patientController.getPatientByUserId);
router.put("/:id", authenticateJWT, authorize(["ADMIN", "MEDICO"]), patientController.updatePatient);
router.patch("/state/:id", authenticateJWT, authorize(["ADMIN", "MEDICO"]), patientController.updatePatientState);

//búsqueda avanzada jajajajjsjajswjowuuw9w
router.get("/search/advanced", authenticateJWT, authorize(["ADMIN", "MEDICO"]), patientController.advancedSearchPatients);

module.exports = router;
