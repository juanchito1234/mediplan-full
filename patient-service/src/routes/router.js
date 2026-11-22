const express = require("express");
const router = express.Router();

const patientRoutes = require("./patientRoutes");
const patientHistoryRoutes = require("./patientHistoryRoutes");

router.use("/", patientRoutes);
router.use("/history", patientHistoryRoutes);

module.exports = router;
