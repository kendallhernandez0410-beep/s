const logger = require('../utils/logger');

function errorHandler(err, req, res, next) {
  logger.error(`[UnhandledError] ${err.message}`, err.stack);

  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(413).json({
      success: false,
      message: 'El archivo adjunto excede el límite máximo permitido de 5 MB.'
    });
  }

  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({
      success: false,
      message: 'El cuerpo JSON enviado tiene un formato inválido.'
    });
  }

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
