const express = require("express");
const cors = require("cors");
const database = require("./config/database");
const router = require("./routes/router");

const app = express();

const swaggerDocs = require("../swagger");

swaggerDocs(app);

app.use(cors());
app.use(express.json());

app.use((req, res, next) => {
  console.log(`🩺 [DIAGNOSTIC] Request: ${req.method} ${req.originalUrl}`);
  next();
});

app.use("/", router);

database();

module.exports = app;
