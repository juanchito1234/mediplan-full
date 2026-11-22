const rateLimit = require("express-rate-limit");

const limiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minuto
  max: 100, // máximo 100 peticiones por IP
  message: { msg: "Demasiadas peticiones. Inténtalo más tarde." },
});

module.exports = limiter;
