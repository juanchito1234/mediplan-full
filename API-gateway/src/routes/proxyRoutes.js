const express = require("express");
const { createProxyMiddleware } = require("http-proxy-middleware");
const authenticateJWT = require("../middlewares/authMiddleware");
const authorize = require("../middlewares/authorize");

const router = express.Router();

// Función para reenviar el cuerpo JSON correctamente
const bodyRewriter = (proxyReq, req) => {
  if (!req.body || !Object.keys(req.body).length) {
    return;
  }
  const bodyData = JSON.stringify(req.body);
  proxyReq.setHeader("Content-Type", "application/json");
  proxyReq.setHeader("Content-Length", Buffer.byteLength(bodyData));
  proxyReq.write(bodyData);
};

// ===================== AUTH SERVICE =====================
router.use(
  "/auth",
  createProxyMiddleware({
    target: "http://auth:3001",
    changeOrigin: true,
    onProxyReq: bodyRewriter, // Aquí reenviamos correctamente el body
    onProxyRes: (proxyRes, req, res) => {
      console.log(`✅ [AUTH → GATEWAY] ${req.method} ${req.originalUrl} - ${proxyRes.statusCode}`);
    },
    onError: (err, req, res) => {
      console.error("❌ Proxy error hacia AUTH:", err.message);
      res.status(500).json({ msg: "Error al conectar con AUTH" });
    },
  })
);

/**
 * Rutas protegidas: requieren token
 */
router.use(
  "/users",
  createProxyMiddleware({
    target: "http://users:3002",
    changeOrigin: true,
    onProxyReq: (proxyReq, req) => {
      console.log(`➡️  [GATEWAY → USER] Redirigiendo ${req.method} ${req.originalUrl}`);
    },
    onError: (err, req, res) => {
      console.error("❌ [GATEWAY ERROR]:", err.message);
      res.status(500).send("Error al conectar con el microservicio USER");
    },
  })
);

router.use(
  "/patients",
  createProxyMiddleware({
    target: "http://patients:3003",
    changeOrigin: true,
    onProxyReq: (proxyReq, req) => {
      console.log(`➡️  [GATEWAY → PATIENT] Redirigiendo ${req.method} ${req.originalUrl}`);
    },
    onError: (err, req, res) => {
      console.error("❌ [GATEWAY ERROR]:", err.message);
      res.status(500).send("Error al conectar con el microservicio PATIENT");
    },
  })
);

router.use(
  "/diagnostics",
  createProxyMiddleware({
    target: "http://diagnostics:3004",
    changeOrigin: true,
    onProxyReq: (proxyReq, req) => {
      console.log(`➡️  [GATEWAY → DIAGNOSTIC] Redirigiendo ${req.method} ${req.originalUrl}`);
    },
    onError: (err, req, res) => {
      console.error("❌ [GATEWAY ERROR]:", err.message);
      res.status(500).send("Error al conectar con el microservicio DIAGNOSTIC");
    },
  })
);

router.use(
  "/documents",
  createProxyMiddleware({
    target: "http://documents:3005",
    changeOrigin: true,
    onProxyReq: (proxyReq, req) => {
      console.log(`➡️  [GATEWAY → DOCUMENTS] Redirigiendo ${req.method} ${req.originalUrl}`);
    },
    onProxyRes: (proxyRes, req) => {
      console.log(`✅ [DOCUMENTS → GATEWAY] ${req.method} ${req.originalUrl} - ${proxyRes.statusCode}`);
    },
    onError: (err, req, res) => {
      console.error("❌ [GATEWAY ERROR DOCUMENTS]:", err.message);
      res.status(500).json({ msg: "Error al conectar con el microservicio DOCUMENTS" });
    },
  })
);

router.use(
  "/schedules",
  createProxyMiddleware({
    target: "http://schedules:3006",
    changeOrigin: true,
    onProxyReq: (proxyReq, req) => {
      console.log(`➡️  [GATEWAY → SCHEDULES] Redirigiendo ${req.method} ${req.originalUrl}`);
    },
    onProxyRes: (proxyRes, req) => {
      console.log(`✅ [SCHEDULES → GATEWAY] ${req.method} ${req.originalUrl} - ${proxyRes.statusCode}`);
    },
    onError: (err, req, res) => {
      console.error("❌ [GATEWAY ERROR SCHEDULES]:", err.message);
      res.status(500).json({ msg: "Error al conectar con el microservicio SCHEDULES" });
    },
  })
);

router.use(
  "/notifications",
  createProxyMiddleware({
    target: "http://notifications:3007",
    changeOrigin: true,
    onProxyReq: (proxyReq, req) => {
      console.log(`➡️  [GATEWAY → NOTIFICATIONS] Redirigiendo ${req.method} ${req.originalUrl}`);
    },
    onProxyRes: (proxyRes, req) => {
      console.log(`✅ [NOTIFICATIONS → GATEWAY] ${req.method} ${req.originalUrl} - ${proxyRes.statusCode}`);
    },
    onError: (err, req, res) => {
      console.error("❌ [GATEWAY ERROR NOTIFICATIONS]:", err.message);
      res.status(500).json({ msg: "Error al conectar con el microservicio NOTIFICATIONS" });
    },
  })
);

router.use((err, req, res, next) => {
  console.error("💥 Error en Gateway:", err.message);
  if (!res.headersSent) {
    res.status(500).json({ msg: "Error interno en el Gateway" });
  }
});

module.exports = router;