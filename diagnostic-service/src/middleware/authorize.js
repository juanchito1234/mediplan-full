const authorize = (allowedRoles = []) => {
  return async (req, res, next) => {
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

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ msg: "No tiene permisos para acceder a esta ruta" });
    }

    next();
  };
};

module.exports = authorize;
