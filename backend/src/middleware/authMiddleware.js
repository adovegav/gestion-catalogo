const jwt = require('jsonwebtoken');
const config = require('../config/env');

/**
 * Verifies the Bearer JWT token in the Authorization header.
 */
function authenticateToken(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      message: 'Acceso no autorizado. Se requiere un token Bearer válido.',
    });
  }

  const token = authHeader.slice(7).trim();
  try {
    const decoded = jwt.verify(token, config.jwtSecret);
    req.user = decoded;
    return next();
  } catch (error) {
    return res.status(401).json({
      message: 'Token inválido o expirado. Inicia sesión nuevamente.',
    });
  }
}

/**
 * Authorizes access based on user roles.
 */
function authorizeRoles(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: 'Usuario no autenticado.' });
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        message: 'No tienes permisos suficientes para realizar esta acción.',
      });
    }
    return next();
  };
}

module.exports = {
  authenticateToken,
  authorizeRoles,
};
