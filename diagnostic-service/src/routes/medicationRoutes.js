const express = require("express");
const router = express.Router();
const medicationController = require("../controllers/medicationController");
const authenticateJWT = require('../middleware/authMiddleware');
const authorize = require('../middleware/authorize');

router.post("/", authenticateJWT, authorize(["ADMIN"]), medicationController.createMedication);
router.get("/", authenticateJWT, authorize(["MEDICO", "ADMIN"]), medicationController.getMedicationCatalog);

module.exports = router;