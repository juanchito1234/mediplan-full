const express = require("express");
const cors = require("cors");
const authRoutes = require("./routes/authRoutes");
const userRoutes = require("./routes/userRoutes");
const auditRoutes = require("./routes/auditRoutes");
//const database = require("./config/database");

const app = express();

app.use(cors());
app.use(express.json());

// Log de requests
app.use((req, res, next) => {
  console.log(`🟢 [AUTH] Request: ${req.method} ${req.originalUrl}`);
  next();
});

app.use("/", authRoutes);
app.use("/users", userRoutes);
app.use("/audits", auditRoutes);

//database();

module.exports = app;
