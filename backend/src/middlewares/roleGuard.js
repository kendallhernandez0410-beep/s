function roleGuard(allowedRoles = []) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Acceso no autenticado.'
      });
    }

    const userRole = req.user.role;
    if (!allowedRoles.includes(userRole)) {
      return res.status(403).json({
        success: false,
        message: `Acceso restringido. Su rol (${userRole}) no cuenta con los privilegios necesarios.`
      });
    }

    next();
  };
}

module.exports = { roleGuard };
