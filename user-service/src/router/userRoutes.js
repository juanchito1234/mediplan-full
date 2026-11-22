const express = require("express");
const router = express.Router();
const userController = require("../controllers/userController");
const authenticateJWT = require('../middlewares/authMiddleware');
const authorize = require('../middlewares/authorize');

// http://localhost:3000/api/v1/users
router.post("/:role", authenticateJWT, authorize(["ADMIN"]), userController.createUser);
router.get("/", authenticateJWT, authorize(["ADMIN", "MEDICO"]), userController.getAllUsers);
router.get("/role/:role", authenticateJWT, authorize(["ADMIN", "MEDICO", "PACIENTE"]), userController.getUsersByRole);
router.get("/department/:departmentId", authenticateJWT, authorize(["ADMIN", "MEDICO", "ENFERMERO", "PACIENTE"]), userController.getUsersByDepartment);
router.get("/specialty/:specialtyId", authenticateJWT, authorize(["ADMIN", "MEDICO", "ENFERMERO", "PACIENTE"]), userController.getUsersBySpecialty);
router.get("/status/:status", authenticateJWT, authorize(["ADMIN"]), userController.getUsersByStatus);
router.get("/page", authenticateJWT, authorize(["ADMIN"]), userController.getUserPage);
router.patch("/state/:id", authenticateJWT, authorize(["ADMIN"]), userController.updateUserState);
router.get("/id/:role/:id", authenticateJWT, authorize(["ADMIN", "MEDICO", "ENFERMERO", "PACIENTE"]), userController.getUserById);
router.put("/:role/:id", authenticateJWT, authorize(["ADMIN", "MEDICO", "ENFERMERO"]), userController.updateUser);
router.delete("/:role/:id", authenticateJWT, authorize(["ADMIN"]), userController.deleteUser);

router.get("/advanced-search", authenticateJWT, authorize(["ADMIN", "MEDICO"]), userController.getUsersFiltered);

module.exports = router;