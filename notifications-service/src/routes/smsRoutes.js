const express = require("express");
const router = express.Router();
const smsController = require("../controllers/smsController");
const authorize = require("../middleware/authorize");

router.post("/send", authorize, smsController.handleSendSms);

module.exports = router;
