const express = require("express");
const router = express.Router();
const authenticateJWT = require("../middlewares/authMiddleware");
const authorize = require("../middlewares/authorize");
const { uploadMultiple } = require('../config/multer')
const documentController = require("../controllers/documentController");

// Rutas
router.post("/upload", authenticateJWT, authorize(["MEDICO"]), uploadMultiple, documentController.uploadDocument);
router.get("/download/:id", authenticateJWT, authorize(["MEDICO"]), documentController.downloadDocument);
router.delete("/:id", authenticateJWT, authorize(["MEDICO"]), documentController.deleteDocument);
router.get("/diagnostic/:patientId", authenticateJWT, authorize(["MEDICO"]), documentController.getDocumentsByDiagnostic);
router.get("/patient/:patientId", authenticateJWT, authorize(["MEDICO"]), documentController.getDocumentsByPatient);

module.exports = router;
