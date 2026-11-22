const express = require("express");
const router = express.Router();

const medicalRecordRoutes = require("./medicalRecordRoutes");
const appointmentRoutes = require("./appointmentRoutes");
const medicalOrderRoutes = require("./medicalOrderRoutes");
const diagnosticTemplateRoutes = require("./diagnosticTemplateRoutes");
const prescriptionRoutes = require("./prescriptionRoutes");
const medicationRoutes = require("./medicationRoutes");
const auditRoutes = require("./auditRoutes");

router.use("/", medicalRecordRoutes);
router.use("/appointments/", appointmentRoutes);
router.use("/medical-orders/", medicalOrderRoutes);
router.use("/diagnostic-templates/", diagnosticTemplateRoutes);
router.use("/audits/", auditRoutes);
router.use("/prescriptions/", prescriptionRoutes);
router.use("/medications/", medicationRoutes);

module.exports = router;
