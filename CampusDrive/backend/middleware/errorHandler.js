/**
 * Centralized Express error handler.
 */
function errorHandler(err, req, res, _next) {
  // Multer errors
  if (err && err.code === 'LIMIT_FILE_SIZE') {
    return res.status(413).json({
      error: 'Uploaded file exceeds the maximum allowed request size (15 MB).',
    });
  }

  const status = err.status || err.statusCode || 500;
  const message =
    status >= 500 && process.env.NODE_ENV === 'production'
      ? 'Internal server error.'
      : err.message || 'An unexpected error occurred.';

  if (status >= 500) {
    console.error('[ERROR]', err);
  }

  return res.status(status).json({
    error: message,
    ...(err.details ? { details: err.details } : {}),
  });
}

function notFoundHandler(req, res) {
  return res.status(404).json({
    error: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

module.exports = {
  errorHandler,
  notFoundHandler,
};
