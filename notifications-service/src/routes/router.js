const express = require("express");
const router = express.Router();

const smsRoutes = require("./smsRoutes");
const emailRoutes = require("./emailRoutes");

router.use('/email', emailRoutes);
router.use("/", smsRoutes);

module.exports = router;
