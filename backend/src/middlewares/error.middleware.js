const env = require('../config/env');
const logger = require('../config/logger');

function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);

  const statusCode = err.statusCode || 500;
  const isServerError = statusCode >= 500;

  if (isServerError) {
    logger.error({ err, path: req.path }, 'Request failed');
  }

  const message = isServerError && env.NODE_ENV === 'production'
    ? 'Internal server error'
    : (err.message || 'Internal server error');

  return res.status(statusCode).json({
    success: false,
    message,
    errors: err.errors || [],
  });
}

module.exports = errorHandler;
