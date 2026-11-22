const express = require("express");
const router = express.Router();

const schedulesRoutes = require("./schedulesRoutes");
const queuesRoutes = require("./queueRoutes");

router.use("/queues/", queuesRoutes);
router.use("/", schedulesRoutes);

module.exports = router;
