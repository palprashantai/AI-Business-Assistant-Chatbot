module.exports = (err, req, res, next) => {
  console.error('Unhandled Error Caught by Middleware:', err);

  const statusCode = err.statusCode || 500;
  const message = err.message || 'Internal Server Error';

  // Handle Sequelize Validation/Constraint Errors nicely
  if (err.name === 'SequelizeValidationError' || err.name === 'SequelizeUniqueConstraintError') {
    return res.status(400).json({
      success: false,
      error: 'Database validation error',
      details: err.errors.map(e => e.message)
    });
  }

  res.status(statusCode).json({
    success: false,
    error: message,
    stack: process.env.NODE_ENV === 'development' ? err.stack : undefined
  });
};
