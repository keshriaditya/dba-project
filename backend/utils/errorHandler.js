const ActivityLog = require('../models/ActivityLog');

/**
 * Global error handler middleware
 */
const errorHandler = (err, req, res, next) => {
  let error = { ...err };
  error.message = err.message;

  // Log error details
  console.error('Error:', err);

  // Log to activity log if user is authenticated
  if (req.user) {
    ActivityLog.logActivity({
      action: 'system_error',
      userId: req.user.userId,
      entityType: 'System',
      entityName: 'Error Handler',
      description: `Error occurred: ${err.message}`,
      severity: 'High',
      category: 'Error',
      success: false,
      errorMessage: err.message,
      metadata: {
        path: req.path,
        method: req.method,
        ipAddress: req.ip,
        userAgent: req.get('User-Agent')
      }
    });
  }

  // Mongoose bad ObjectId
  if (err.name === 'CastError') {
    const message = 'Resource not found';
    error = {
      message,
      statusCode: 404
    };
  }

  // Mongoose duplicate key
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue)[0];
    const message = `${field.charAt(0).toUpperCase() + field.slice(1)} already exists`;
    error = {
      message,
      statusCode: 400
    };
  }

  // Mongoose validation error
  if (err.name === 'ValidationError') {
    const message = Object.values(err.errors).map(val => val.message).join(', ');
    error = {
      message,
      statusCode: 400
    };
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError') {
    const message = 'Invalid token';
    error = {
      message,
      statusCode: 401
    };
  }

  if (err.name === 'TokenExpiredError') {
    const message = 'Token expired';
    error = {
      message,
      statusCode: 401
    };
  }

  // File upload errors
  if (err.code === 'LIMIT_FILE_SIZE') {
    const message = 'File too large';
    error = {
      message,
      statusCode: 400
    };
  }

  // Rate limiting errors
  if (err.status === 429) {
    const message = 'Too many requests, please try again later';
    error = {
      message,
      statusCode: 429
    };
  }

  // Default error response
  const statusCode = error.statusCode || 500;
  const message = error.message || 'Internal Server Error';

  // Don't send stack trace in production
  const response = {
    success: false,
    message,
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  };

  res.status(statusCode).json(response);
};

/**
 * Handle async errors wrapper
 */
const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

/**
 * Custom error class
 */
class AppError extends Error {
  constructor(message, statusCode) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = true;

    Error.captureStackTrace(this, this.constructor);
  }
}

/**
 * Not found middleware
 */
const notFound = (req, res, next) => {
  const error = new AppError(`Route ${req.originalUrl} not found`, 404);
  next(error);
};

/**
 * Validation error helper
 */
const validationError = (message, field = null) => {
  const error = new AppError(message, 400);
  if (field) {
    error.field = field;
  }
  return error;
};

/**
 * Unauthorized error helper
 */
const unauthorizedError = (message = 'Unauthorized access') => {
  return new AppError(message, 401);
};

/**
 * Forbidden error helper
 */
const forbiddenError = (message = 'Access forbidden') => {
  return new AppError(message, 403);
};

/**
 * Not found error helper
 */
const notFoundError = (resource = 'Resource') => {
  return new AppError(`${resource} not found`, 404);
};

/**
 * Database error helper
 */
const databaseError = (message = 'Database operation failed') => {
  return new AppError(message, 500);
};

module.exports = {
  errorHandler,
  asyncHandler,
  AppError,
  notFound,
  validationError,
  unauthorizedError,
  forbiddenError,
  notFoundError,
  databaseError
};
