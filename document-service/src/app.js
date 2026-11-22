require("dotenv").config();
const express = require("express");
const cors = require("cors");
const documentRoutes = require("./routes/documentRoutes");
const auditRoutes = require("./routes/auditRoutes");
const connectDB = require("./config/database");

const app = express();
app.use(cors());
app.use(express.json());
app.use("/", documentRoutes);
app.use("/audits", auditRoutes);

connectDB();

module.exports = app;
