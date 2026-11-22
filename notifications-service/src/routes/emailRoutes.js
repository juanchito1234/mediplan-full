const express = require("express");
const router = express.Router();
const emailController = require("../controllers/emailController");
const authorize = require("../middleware/authorize");
const multer = require('multer');
const upload = multer({ storage: multer.memoryStorage() });

router.post("/", authorize, upload.array('attachments'), emailController.handleSendEmail);

module.exports = router;
