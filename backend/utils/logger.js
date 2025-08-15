const ActivityLog = require('../models/ActivityLog');

/**
 * Logger utility for activity tracking
 */
class Logger {
  /**
   * Log user authentication activities
   */
  static async logAuth(action, userId, success = true, metadata = {}) {
    try {
      await ActivityLog.logActivity({
        action,
        userId,
        entityType: 'User',
        entityId: userId,
        entityName: metadata.userName || 'User',
        description: this.getAuthDescription(action, success),
        severity: success ? 'Medium' : 'High',
        category: 'Authentication',
        success,
        metadata: {
          ipAddress: metadata.ipAddress,
          userAgent: metadata.userAgent,
          ...metadata
        }
      });
    } catch (error) {
      console.error('Failed to log auth activity:', error);
    }
  }

  /**
   * Log CRUD operations
   */
  static async logCRUD(action, userId, entityType, entityId, entityName, changes = null, metadata = {}) {
    try {
      await ActivityLog.logActivity({
        action,
        userId,
        entityType,
        entityId,
        entityName,
        description: this.getCRUDDescription(action, entityType, entityName),
        severity: 'Medium',
        category: 'CRUD',
        success: true,
        changes,
        metadata
      });
    } catch (error) {
      console.error('Failed to log CRUD activity:', error);
    }
  }

  /**
   * Log status changes
   */
  static async logStatusChange(entityType, entityId, entityName, userId, oldStatus, newStatus, metadata = {}) {
    try {
      const action = this.getStatusChangeAction(entityType);
      await ActivityLog.logActivity({
        action,
        userId,
        entityType,
        entityId,
        entityName,
        description: `${entityType} "${entityName}" status changed from "${oldStatus}" to "${newStatus}"`,
        severity: 'Medium',
        category: 'Status Change',
        success: true,
        changes: {
          before: { status: oldStatus },
          after: { status: newStatus }
        },
        metadata
      });
    } catch (error) {
      console.error('Failed to log status change:', error);
    }
  }

  /**
   * Log system events
   */
  static async logSystem(action, userId, description, severity = 'Medium', success = true, metadata = {}) {
    try {
      await ActivityLog.logActivity({
        action,
        userId,
        entityType: 'System',
        entityName: 'System',
        description,
        severity,
        category: 'System',
        success,
        metadata
      });
    } catch (error) {
      console.error('Failed to log system activity:', error);
    }
  }

  /**
   * Log errors
   */
  static async logError(error, userId = null, entityType = 'System', entityId = null, metadata = {}) {
    try {
      await ActivityLog.logActivity({
        action: 'system_error',
        userId: userId || null,
        entityType,
        entityId,
        entityName: 'Error',
        description: `Error occurred: ${error.message}`,
        severity: 'High',
        category: 'Error',
        success: false,
        errorMessage: error.message,
        metadata: {
          stack: error.stack,
          ...metadata
        }
      });
    } catch (logError) {
      console.error('Failed to log error:', logError);
    }
  }

  /**
   * Get authentication description
   */
  static getAuthDescription(action, success) {
    const descriptions = {
      user_login: success ? 'User logged in successfully' : 'Failed login attempt',
      user_logout: 'User logged out',
      password_changed: success ? 'Password changed successfully' : 'Failed to change password'
    };
    return descriptions[action] || `Authentication action: ${action}`;
  }

  /**
   * Get CRUD description
   */
  static getCRUDDescription(action, entityType, entityName) {
    const actionMap = {
      created: 'created',
      updated: 'updated',
      deleted: 'deleted',
      viewed: 'viewed'
    };

    const verb = actionMap[action.split('_')[1]] || action;
    return `${entityType} "${entityName}" ${verb}`;
  }

  /**
   * Get status change action
   */
  static getStatusChangeAction(entityType) {
    const actionMap = {
      Project: 'project_status_changed',
      Task: 'task_status_changed',
      Invoice: 'invoice_status_changed',
      User: 'user_status_changed'
    };
    return actionMap[entityType] || 'status_changed';
  }

  /**
   * Extract request metadata
   */
  static extractRequestMetadata(req) {
    return {
      ipAddress: req.ip || req.connection.remoteAddress,
      userAgent: req.get('User-Agent'),
      method: req.method,
      path: req.path,
      query: req.query,
      timestamp: new Date().toISOString()
    };
  }

  /**
   * Parse user agent for browser and OS info
   */
  static parseUserAgent(userAgent) {
    if (!userAgent) return {};

    const browserRegex = /(Chrome|Firefox|Safari|Edge|Opera)\/[\d.]+/i;
    const osRegex = /(Windows|Mac OS X|Linux|Android|iOS)/i;

    const browserMatch = userAgent.match(browserRegex);
    const osMatch = userAgent.match(osRegex);

    return {
      browser: browserMatch ? browserMatch[1] : 'Unknown',
      os: osMatch ? osMatch[1] : 'Unknown',
      device: /Mobile|Android|iPhone|iPad/.test(userAgent) ? 'Mobile' : 'Desktop'
    };
  }

  /**
   * Generate correlation ID for tracking related activities
   */
  static generateCorrelationId() {
    return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Log bulk operations
   */
  static async logBulkOperation(action, userId, entityType, affectedIds, description, metadata = {}) {
    try {
      await ActivityLog.logActivity({
        action: `bulk_${action}`,
        userId,
        entityType,
        entityName: `${affectedIds.length} ${entityType}s`,
        description: `${description} (${affectedIds.length} items affected)`,
        severity: 'Medium',
        category: 'CRUD',
        success: true,
        metadata: {
          affectedIds,
          count: affectedIds.length,
          ...metadata
        }
      });
    } catch (error) {
      console.error('Failed to log bulk operation:', error);
    }
  }

  /**
   * Log permission changes
   */
  static async logPermissionChange(userId, targetUserId, action, details, metadata = {}) {
    try {
      await ActivityLog.logActivity({
        action: 'permission_changed',
        userId,
        entityType: 'User',
        entityId: targetUserId,
        entityName: details.userName || 'User',
        description: `Permission ${action}: ${details.description}`,
        severity: 'High',
        category: 'Permission',
        success: true,
        changes: details.changes,
        metadata
      });
    } catch (error) {
      console.error('Failed to log permission change:', error);
    }
  }
}

module.exports = Logger;
