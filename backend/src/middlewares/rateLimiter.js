const rateLimit = require('express-rate-limit');

// Rate limiter general para API pública
const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: 100, // límite por IP
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Demasiadas solicitudes desde esta dirección IP. Por favor intente más tarde.'
  }
});

// Rate limiter estricto para Análisis e IA
const analysisLimiter = rateLimit({
  windowMs: 5 * 60 * 1000, // 5 minutos
  max: 20, // 20 análisis por ventana de 5 min para prevenir abuso
  message: {
    success: false,
    message: 'Límite de solicitudes de análisis alcanzado. Espere unos minutos para continuar verificando enlaces.'
  }
});

// Rate limiter para login / auth
const authLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 15,
  message: {
    success: false,
    message: 'Demasiados intentos de acceso fallidos. Por seguridad, intente en 10 minutos.'
  }
});

module.exports = {
  generalLimiter,
  analysisLimiter,
  authLimiter
};
