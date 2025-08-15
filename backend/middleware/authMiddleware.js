const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { asyncHandler, unauthorizedError } = require('../utils/errorHandler');
const Logger = require('../utils/logger');

/**
 * Protect routes - requires valid JWT token
 */
const protect = asyncHandler(async (req, res, next) => {
  let token;

  // Check for token in Authorization header
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    try {
      // Extract token from header
      token = req.headers.authorization.split(' ')[1];

      // Verify token
      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      // Get user from token
      const user = await User.findById(decoded.userId).select('-password');
      
      if (!user) {
        throw unauthorizedError('User not found');
      }

      if (!user.isActive) {
        throw unauthorizedError('User account is deactivated');
      }

      // Add user to request object
      req.user = {
        userId: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        isActive: user.isActive
      };

      // Add request metadata
      req.metadata = Logger.extractRequestMetadata(req);

      next();
    } catch (error) {
      if (error.name === 'JsonWebTokenError') {
        throw unauthorizedError('Invalid token');
      } else if (error.name === 'TokenExpiredError') {
        throw unauthorizedError('Token expired');
      } else {
        throw error;
      }
    }
  }

  if (!token) {
    throw unauthorizedError('Access denied, no token provided');
  }
});

/**
 * Role-based access control middleware
 */
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      throw unauthorizedError('User not authenticated');
    }

    if (!roles.includes(req.user.role)) {
      throw unauthorizedError(`Access denied. Required roles: ${roles.join(', ')}`);
    }

    next();
  };
};

/**
 * Admin only access
 */
const adminOnly = authorize('Admin');

/**
 * Admin or PM access
 */
const adminOrPM = authorize('Admin', 'PM');

/**
 * All authenticated users (default protection)
 */
const authenticated = protect;

/**
 * Optional authentication - adds user to request if token is valid, but doesn't require it
 */
const optionalAuth = asyncHandler(async (req, res, next) => {
  let token;

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    try {
      token = req.headers.authorization.split(' ')[1];
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.userId).select('-password');
      
      if (user && user.isActive) {
        req.user = {
          userId: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          isActive: user.isActive
        };
      }
    } catch (error) {
      // Ignore errors for optional auth
      req.user = null;
    }
  }

  req.metadata = Logger.extractRequestMetadata(req);
  next();
});

/**
 * Resource ownership middleware - user can only access their own resources
 */
const checkOwnership = (resourceUserField = 'userId') => {
  return asyncHandler(async (req, res, next) => {
    if (!req.user) {
      throw unauthorizedError('User not authenticated');
    }

    // Admin can access all resources
    if (req.user.role === 'Admin') {
      return next();
    }

    // Check if user owns the resource
    const resourceUserId = req.params[resourceUserField] || req.body[resourceUserField];
    
    if (resourceUserId && resourceUserId.toString() !== req.user.userId.toString()) {
      throw unauthorizedError('Access denied - you can only access your own resources');
    }

    next();
  });
};

/**
 * Project team member middleware - user must be assigned to the project
 */
const checkProjectAccess = asyncHandler(async (req, res, next) => {
  if (!req.user) {
    throw unauthorizedError('User not authenticated');
  }

  // Admin and PM can access all projects
  if (['Admin', 'PM'].includes(req.user.role)) {
    return next();
  }

  const projectId = req.params.projectId || req.params.id;
  
  if (!projectId) {
    throw unauthorizedError('Project ID required');
  }

  const Project = require('../models/Project');
  const project = await Project.findById(projectId);

  if (!project) {
    throw unauthorizedError('Project not found');
  }

  // Check if user is a team member
  const isTeamMember = project.teamMembers.some(
    member => member.user.toString() === req.user.userId.toString()
  );

  if (!isTeamMember) {
    throw unauthorizedError('Access denied - you are not assigned to this project');
  }

  next();
});

/**
 * Task assignment middleware - user can only access assigned tasks
 */
const checkTaskAccess = asyncHandler(async (req, res, next) => {
  if (!req.user) {
    throw unauthorizedError('User not authenticated');
  }

  // Admin and PM can access all tasks
  if (['Admin', 'PM'].includes(req.user.role)) {
    return next();
  }

  const taskId = req.params.taskId || req.params.id;
  
  if (!taskId) {
    throw unauthorizedError('Task ID required');
  }

  const Task = require('../models/Task');
  const task = await Task.findById(taskId);

  if (!task) {
    throw unauthorizedError('Task not found');
  }

  // Check if user is assigned to the task or created it
  if (task.assignedTo.toString() !== req.user.userId.toString() && 
      task.createdBy.toString() !== req.user.userId.toString()) {
    throw unauthorizedError('Access denied - you can only access your assigned tasks');
  }

  next();
});

/**
 * Rate limiting for sensitive operations
 */
const sensitiveOperationLimit = (maxAttempts = 5, windowMs = 15 * 60 * 1000) => {
  const attempts = new Map();

  return (req, res, next) => {
    const key = `${req.ip}-${req.user?.userId || 'anonymous'}`;
    const now = Date.now();
    const windowStart = now - windowMs;

    // Clean old attempts
    const userAttempts = attempts.get(key) || [];
    const validAttempts = userAttempts.filter(time => time > windowStart);

    if (validAttempts.length >= maxAttempts) {
      return res.status(429).json({
        success: false,
        message: 'Too many attempts, please try again later'
      });
    }

    // Record this attempt
    validAttempts.push(now);
    attempts.set(key, validAttempts);

    next();
  };
};

/**
 * Validate session middleware
 */
const validateSession = asyncHandler(async (req, res, next) => {
  if (!req.user) {
    throw unauthorizedError('User not authenticated');
  }

  // Check if user still exists and is active
  const user = await User.findById(req.user.userId).select('isActive lastLogin');
  
  if (!user || !user.isActive) {
    throw unauthorizedError('User account is deactivated');
  }

  // Optional: Check for session timeout
  const sessionTimeout = 24 * 60 * 60 * 1000; // 24 hours
  if (user.lastLogin && (Date.now() - user.lastLogin.getTime()) > sessionTimeout) {
    throw unauthorizedError('Session expired, please log in again');
  }

  next();
});

module.exports = {
  protect,
  authorize,
  adminOnly,
  adminOrPM,
  authenticated,
  optionalAuth,
  checkOwnership,
  checkProjectAccess,
  checkTaskAccess,
  sensitiveOperationLimit,
  validateSession
};
