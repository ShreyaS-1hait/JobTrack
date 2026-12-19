// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  // Handle malformed JSON bodies from express.json()
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'Invalid JSON request body' });
  }

  // Handle Mongoose validation errors with field-level messages
  if (err.name === 'ValidationError') {
    const errors = {};
    for (const [field, detail] of Object.entries(err.errors || {})) {
      errors[field] = detail.message;
    }

    return res.status(400).json({
      message: 'Validation failed',
      errors,
    });
  }

  // Handle Mongoose cast errors (e.g., invalid ObjectId or Date format)
  if (err.name === 'CastError') {
    const field = err.path || 'value';
    return res.status(400).json({
      message: `Invalid format for field "${field}"`,
    });
  }

  const statusCode =
    Number.isInteger(err.statusCode) && err.statusCode >= 400 && err.statusCode < 600
      ? err.statusCode
      : 500;

  if (statusCode >= 500) {
    console.error('Unhandled server error:', err);
  }

  return res.status(statusCode).json({
    message: statusCode >= 500 ? 'Internal server error' : err.message,
  });
};

export default errorHandler;
