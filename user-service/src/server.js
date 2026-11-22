require("dotenv").config();
const express = require("express");
const cors = require("cors");
const userRoutes = require("./router/userRoutes");
const departmentRoutes = require("./router/departmentRoutes");
const specialtyRoutes = require("./router/specialityRoutes");
const bulkRoutes = require("./router/bulkRoutes");
const database = require("./config/database");

const app = express();
const port = process.env.PORT || 3002;

app.use(cors());
app.use(express.json());
app.use("/departments", departmentRoutes);
app.use("/specialties", specialtyRoutes);
app.use("/bulk", bulkRoutes);
app.use("/", userRoutes);

app.get("/", (req, res) => res.json({ msg: "User service activo 🚀" }));

database();

app.listen(port, () => console.log(`User service corriendo en http://localhost:${port}`));