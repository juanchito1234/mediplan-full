const express = require("express");
const router = express.Router();
const controller = require("../controllers/diagnosticTemplateController");
const authenticateJWT = require("../middleware/authMiddleware");
const authorize = require("../middleware/authorize");

router.post("/", authenticateJWT, authorize(["MEDICO", "ADMIN"]), controller.createTemplate);
router.get("/", authenticateJWT, authorize(["MEDICO", "ADMIN"]), controller.listTemplates);
router.get("/:id", authenticateJWT, authorize(["MEDICO", "ADMIN"]), controller.getTemplateById);
router.put("/:id", authenticateJWT, authorize(["MEDICO", "ADMIN"]), controller.updateTemplate);
router.delete("/:id", authenticateJWT, authorize(["MEDICO", "ADMIN"]), controller.deleteTemplate);

module.exports = router;
