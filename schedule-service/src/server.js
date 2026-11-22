require("dotenv").config();
const express = require("express");
const cors = require("cors");
const router = require("./routes/router");
const database = require("./config/database");

const app = express();

const swaggerDocs = require("../swagger");
swaggerDocs(app);

app.use(cors());
app.use(express.json());

app.use((req, res, next) => {
  console.log(`[SCHEDULE] ${req.method} ${req.originalUrl}`);
  next();
});

app.use("/", router);
//app.use("/audits", auditRoutes);

database();

const PORT = process.env.PORT || 3006;
app.listen(PORT, () => console.log(`✅ Schedule Service running on port ${PORT}`));

module.exports = app;
