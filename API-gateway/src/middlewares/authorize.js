const authorize = (roles = []) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ msg: "Usuario no autenticado" });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ msg: "No tiene permisos para acceder a esta ruta" });
    }

    next();
  };
};

module.exports = authorize;
