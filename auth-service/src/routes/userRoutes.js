const express = require("express");
const router = express.Router();
const { listUsers, deleteUser, updateUserStatus, updateUser } = require("../controllers/userController");
const authenticateJWT = require('../middlewares/authMiddleware');
const authorize = require('../middlewares/authorize');

router.get("/", listUsers);
router.delete("/:email", authenticateJWT, authorize(["ADMIN"]), deleteUser);
router.put("/update", authenticateJWT, authorize(["ADMIN"]), updateUser); 
router.put("/status", authenticateJWT, authorize(["ADMIN"]), updateUserStatus); 

module.exports = router;
