// gateway/app.js
const express = require("express");
const cors = require("cors");
const proxyRoutes = require("./routes/proxyRoutes");
require("dotenv").config();
const bodyParser = require('body-parser');

const app = express();

// Configuración de CORS
app.use(cors({
  origin: [
    'http://localhost:5173',
    'http://localhost:3000',
    'http://127.0.0.1:5173',
  ],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
}));

// Log de requests
app.use((req, res, next) => {
  console.log(`🌀 [GATEWAY] ${req.method} ${req.originalUrl}`);
  next();
});

app.use("/api/v1", proxyRoutes);

module.exports = app;
