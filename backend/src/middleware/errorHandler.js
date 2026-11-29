// Centralized JSON error handling middleware
const errorHandler = (err, req, res, next) => {
  const status = err.statusCode || err.status || 500;
  if (status >= 500) {
    console.error(err);
    return res.status(status).json({ error: 'Internal server error' });
  }

  res.status(status).json({
    error: err.message || 'Internal server error'
  });
};

module.exports = errorHandler;
