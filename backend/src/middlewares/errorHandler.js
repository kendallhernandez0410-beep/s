const logger = require('../utils/logger');

function errorHandler(err, req, res, next) {
  logger.error(`[UnhandledError] ${err.message}`, err.stack);

  const statusCode = err.statusCode || 500;
  const response = {
    success: false,
    message: err.isOperational 
      ? err.message 
      : 'Ocurrió un evento inesperado en el servicio. La consulta preventiva no pudo completarse.',
  };

  if (process.env.NODE_ENV === 'development') {
    response.stack = err.stack;
  }

  res.status(statusCode).json(response);
}

module.exports = errorHandler;
