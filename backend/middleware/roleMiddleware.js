const { unauthorizedError, forbiddenError } = require('../utils/errorHandler');

/**
 * Role-based permissions configuration
 */
const PERMISSIONS = {
  Admin: {
    users: ['create', 'read', 'update', 'delete'],
    clients: ['create', 'read', 'update', 'delete'],
    projects: ['create', 'read', 'update', 'delete'],
    tasks: ['create', 'read', 'update', 'delete', 'assign'],
    invoices: ['create', 'read', 'update', 'delete'],
    logs: ['read'],
    system: ['backup', 'export', 'settings']
  },
  PM: {
    users: ['read'],
    clients: ['create', 'read', 'update'],
    projects: ['create', 'read', 'update', 'delete'],
    tasks: ['create', 'read', 'update', 'delete', 'assign'],
    invoices: ['create', 'read', 'update'],
    logs: ['read'],
    system: ['export']
  },
  Designer: {
    users: ['read_own'],
    clients: ['read'],
    projects: ['read'],
    tasks: ['read', 'update_assigned'],
    invoices: ['read'],
    logs: [],
    system: []
  },
  Developer: {
    users: ['read_own'],
    clients: ['read'],
    projects: ['read'],
    tasks: ['read', 'update_assigned'],
    invoices: ['read'],
    logs: [],
    system: []
  }
};

/**
 * Check if user has permission for a specific action on a resource
 */
const hasPermission = (userRole, resource, action) => {
  const rolePermissions = PERMISSIONS[userRole];
  if (!rolePermissions) return false;

  const resourcePermissions = rolePermissions[resource];
  if (!resourcePermissions) return false;

  return resourcePermissions.includes(action);
};

/**
 * Middleware to check specific permission
 */
const checkPermission = (resource, action) => {
  return (req, res, next) => {
    if (!req.user) {
      throw unauthorizedError('User not authenticated');
    }

    if (!hasPermission(req.user.role, resource, action)) {
      throw forbiddenError(
        `Access denied. You don't have permission to ${action} ${resource}`
      );
    }

    next();
  };
};

/**
 * Check if user can read specific user data
 */
const canReadUser = (req, res, next) => {
  if (!req.user) {
    throw unauthorizedError('User not authenticated');
  }

  const targetUserId = req.params.id || req.params.userId;
  
  // Admin can read all users
  if (req.user.role === 'Admin') {
    return next();
  }

  // PM can read all users
  if (req.user.role === 'PM') {
    return next();
  }

  // Users can only read their own data
  if (targetUserId && targetUserId.toString() === req.user.userId.toString()) {
    return next();
  }

  throw forbiddenError('You can only access your own user data');
};

/**
 * Check if user can update specific user data
 */
const canUpdateUser = (req, res, next) => {
  if (!req.user) {
    throw unauthorizedError('User not authenticated');
  }

  const targetUserId = req.params.id || req.params.userId;
  
  // Admin can update all users
  if (req.user.role === 'Admin') {
    return next();
  }

  // Users can update their own basic data (not role or sensitive info)
  if (targetUserId && targetUserId.toString() === req.user.userId.toString()) {
    // Restrict what non-admin users can update
    const restrictedFields = ['role', 'isActive', 'assignedTasks'];
    const hasRestrictedFields = restrictedFields.some(field => 
      req.body.hasOwnProperty(field)
    );

    if (hasRestrictedFields) {
      throw forbiddenError('You cannot update restricted fields');
    }

    return next();
  }

  throw forbiddenError('You can only update your own user data');
};

/**
 * Check if user can manage projects
 */
const canManageProject = (req, res, next) => {
  if (!req.user) {
    throw unauthorizedError('User not authenticated');
  }

  // Admin and PM can manage all projects
  if (['Admin', 'PM'].includes(req.user.role)) {
    return next();
  }

  throw forbiddenError('Only Admin and Project Managers can manage projects');
};

/**
 * Check if user can assign tasks
 */
const canAssignTasks = (req, res, next) => {
  if (!req.user) {
    throw unauthorizedError('User not authenticated');
  }

  // Admin and PM can assign tasks
  if (['Admin', 'PM'].includes(req.user.role)) {
    return next();
  }

  throw forbiddenError('Only Admin and Project Managers can assign tasks');
};

/**
 * Check if user can manage invoices
 */
const canManageInvoices = (req, res, next) => {
  if (!req.user) {
    throw unauthorizedError('User not authenticated');
  }

  // Admin and PM can manage invoices
  if (['Admin', 'PM'].includes(req.user.role)) {
    return next();
  }

  throw forbiddenError('Only Admin and Project Managers can manage invoices');
};

/**
 * Check if user can view analytics
 */
const canViewAnalytics = (req, res, next) => {
  if (!req.user) {
    throw unauthorizedError('User not authenticated');
  }

  // Admin and PM can view full analytics
  if (['Admin', 'PM'].includes(req.user.role)) {
    req.fullAnalytics = true;
    return next();
  }

  // Designers and Developers can view limited analytics
  req.fullAnalytics = false;
  next();
};

/**
 * Check if user can export data
 */
const canExportData = (req, res, next) => {
  if (!req.user) {
    throw unauthorizedError('User not authenticated');
  }

  // Admin and PM can export data
  if (['Admin', 'PM'].includes(req.user.role)) {
    return next();
  }

  throw forbiddenError('Only Admin and Project Managers can export data');
};

/**
 * Filter data based on user role
 */
const filterDataByRole = (data, userRole, userId) => {
  switch (userRole) {
    case 'Admin':
    case 'PM':
      // Full access to all data
      return data;
      
    case 'Designer':
    case 'Developer':
      // Filter to show only relevant data
      if (Array.isArray(data)) {
        return data.filter(item => {
          // Show items assigned to user or created by user
          return item.assignedTo?.toString() === userId.toString() ||
                 item.createdBy?.toString() === userId.toString() ||
                 (item.teamMembers && item.teamMembers.some(
                   member => member.user?.toString() === userId.toString()
                 ));
        });
      }
      return data;
      
    default:
      return [];
  }
};

/**
 * Middleware to filter response data based on role
 */
const filterResponse = (req, res, next) => {
  const originalJson = res.json;
  
  res.json = function(data) {
    if (req.user && data.data) {
      data.data = filterDataByRole(data.data, req.user.role, req.user.userId);
    }
    
    return originalJson.call(this, data);
  };
  
  next();
};

/**
 * Check if user can perform bulk operations
 */
const canPerformBulkOperations = (req, res, next) => {
  if (!req.user) {
    throw unauthorizedError('User not authenticated');
  }

  // Only Admin can perform bulk operations
  if (req.user.role !== 'Admin') {
    throw forbiddenError('Only Admin can perform bulk operations');
  }

  next();
};

/**
 * Dynamic permission checker based on resource and action
 */
const requirePermission = (resource, action) => {
  return (req, res, next) => {
    if (!req.user) {
      throw unauthorizedError('User not authenticated');
    }

    if (!hasPermission(req.user.role, resource, action)) {
      throw forbiddenError(
        `Insufficient permissions. Required: ${action} on ${resource}`
      );
    }

    next();
  };
};

/**
 * Get user permissions for frontend
 */
const getUserPermissions = (userRole) => {
  return PERMISSIONS[userRole] || {};
};

module.exports = {
  PERMISSIONS,
  hasPermission,
  checkPermission,
  canReadUser,
  canUpdateUser,
  canManageProject,
  canAssignTasks,
  canManageInvoices,
  canViewAnalytics,
  canExportData,
  filterDataByRole,
  filterResponse,
  canPerformBulkOperations,
  requirePermission,
  getUserPermissions
};
