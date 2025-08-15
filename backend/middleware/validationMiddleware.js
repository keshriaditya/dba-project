const { validationResult } = require('express-validator');
const { validationError } = require('../utils/errorHandler');

/**
 * Validate request based on express-validator rules
 */
const validate = (req, res, next) => {
  const errors = validationResult(req);
  
  if (!errors.isEmpty()) {
    const errorMessages = errors.array().map(error => ({
      field: error.path,
      message: error.msg,
      value: error.value
    }));

    const message = errorMessages.map(err => err.message).join(', ');
    
    const error = validationError(message);
    error.validationErrors = errorMessages;
    throw error;
  }
  
  next();
};

/**
 * Custom validation for MongoDB ObjectId
 */
const isValidObjectId = (value) => {
  return /^[0-9a-fA-F]{24}$/.test(value);
};

/**
 * Custom validation for date format
 */
const isValidDate = (value) => {
  const date = new Date(value);
  return date instanceof Date && !isNaN(date);
};

/**
 * Custom validation for status values
 */
const isValidStatus = (validStatuses) => {
  return (value) => validStatuses.includes(value);
};

/**
 * Custom validation for priority values
 */
const isValidPriority = (value) => {
  return ['Low', 'Medium', 'High', 'Critical'].includes(value);
};

/**
 * Custom validation for role values
 */
const isValidRole = (value) => {
  return ['Admin', 'PM', 'Designer', 'Developer'].includes(value);
};

/**
 * Sanitize input data
 */
const sanitizeInput = (req, res, next) => {
  // Remove undefined values from body
  if (req.body) {
    Object.keys(req.body).forEach(key => {
      if (req.body[key] === undefined || req.body[key] === null || req.body[key] === '') {
        delete req.body[key];
      }
    });
  }

  // Trim string values
  const trimStrings = (obj) => {
    Object.keys(obj).forEach(key => {
      if (typeof obj[key] === 'string') {
        obj[key] = obj[key].trim();
      } else if (typeof obj[key] === 'object' && obj[key] !== null) {
        trimStrings(obj[key]);
      }
    });
  };

  if (req.body) {
    trimStrings(req.body);
  }

  next();
};

/**
 * Validate pagination parameters
 */
const validatePagination = (req, res, next) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 10;
  const skip = (page - 1) * limit;

  // Validate pagination limits
  if (page < 1) {
    throw validationError('Page must be greater than 0');
  }

  if (limit < 1 || limit > 100) {
    throw validationError('Limit must be between 1 and 100');
  }

  req.pagination = {
    page,
    limit,
    skip
  };

  next();
};

/**
 * Validate sort parameters
 */
const validateSort = (allowedFields = []) => {
  return (req, res, next) => {
    const sortBy = req.query.sortBy;
    const sortOrder = req.query.sortOrder;

    if (sortBy) {
      if (allowedFields.length > 0 && !allowedFields.includes(sortBy)) {
        throw validationError(`Invalid sort field. Allowed fields: ${allowedFields.join(', ')}`);
      }

      if (sortOrder && !['asc', 'desc', '1', '-1'].includes(sortOrder)) {
        throw validationError('Sort order must be asc, desc, 1, or -1');
      }

      req.sort = {
        [sortBy]: sortOrder === 'desc' || sortOrder === '-1' ? -1 : 1
      };
    }

    next();
  };
};

/**
 * Validate search parameters
 */
const validateSearch = (req, res, next) => {
  const search = req.query.search;

  if (search) {
    // Basic XSS protection
    const cleanSearch = search.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '');
    
    // Allow single character searches
    if (cleanSearch.length < 1) {
      throw validationError('Search term cannot be empty');
    }

    if (cleanSearch.length > 100) {
      throw validationError('Search term cannot exceed 100 characters');
    }

    req.searchTerm = cleanSearch.trim();
  }

  next();
};

/**
 * Validate file upload
 */
const validateFileUpload = (allowedTypes = [], maxSize = 5 * 1024 * 1024) => {
  return (req, res, next) => {
    if (!req.file && !req.files) {
      return next();
    }

    const files = req.files || [req.file];

    for (const file of files) {
      // Check file size
      if (file.size > maxSize) {
        throw validationError(`File size cannot exceed ${Math.round(maxSize / 1024 / 1024)}MB`);
      }

      // Check file type
      if (allowedTypes.length > 0 && !allowedTypes.includes(file.mimetype)) {
        throw validationError(`Invalid file type. Allowed types: ${allowedTypes.join(', ')}`);
      }
    }

    next();
  };
};

/**
 * Validate date range
 */
const validateDateRange = (req, res, next) => {
  const startDate = req.query.startDate || req.body.startDate;
  const endDate = req.query.endDate || req.body.endDate;

  if (startDate && endDate) {
    const start = new Date(startDate);
    const end = new Date(endDate);

    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      throw validationError('Invalid date format');
    }

    if (start >= end) {
      throw validationError('End date must be after start date');
    }

    // Store parsed dates
    req.dateRange = { startDate: start, endDate: end };
  }

  next();
};

/**
 * Custom validator for array fields
 */
const validateArray = (fieldName, minLength = 0, maxLength = 10) => {
  return (req, res, next) => {
    const value = req.body[fieldName];

    if (value !== undefined) {
      if (!Array.isArray(value)) {
        throw validationError(`${fieldName} must be an array`);
      }

      if (value.length < minLength) {
        throw validationError(`${fieldName} must have at least ${minLength} items`);
      }

      if (value.length > maxLength) {
        throw validationError(`${fieldName} cannot have more than ${maxLength} items`);
      }
    }

    next();
  };
};

module.exports = {
  validate,
  isValidObjectId,
  isValidDate,
  isValidStatus,
  isValidPriority,
  isValidRole,
  sanitizeInput,
  validatePagination,
  validateSort,
  validateSearch,
  validateFileUpload,
  validateDateRange,
  validateArray
};
