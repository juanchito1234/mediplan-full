const { PrismaClient } = require("../generated/prisma");
const prisma = new PrismaClient();

const authorize = (allowedRoles = [], allowedDepartments = [], allowedSpecialties = []) => {
  return async (req, res, next) => {
    if (req.headers["x-api-key"] === process.env.INTERNAL_API_KEY) {
      return next();
    }
    
    const user = req.user;

    // Verificar rol
    if (allowedRoles.length && !allowedRoles.includes(user.role)) {
      return res.status(403).json({
        success: false,
        message: "No tienes permisos para acceder a este recurso",
        requiredRole: allowedRoles,
        yourRole: user.role
      });
    }
    next();
  };
};

module.exports = authorize;