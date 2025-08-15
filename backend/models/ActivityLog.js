const mongoose = require('mongoose');

const activityLogSchema = new mongoose.Schema({
  action: {
    type: String,
    required: [true, 'Action is required'],
    enum: [
      // User actions
      'user_login',
      'user_logout',
      'user_created',
      'user_updated',
      'user_deleted',
      'password_changed',
      
      // Client actions
      'client_created',
      'client_updated',
      'client_deleted',
      'client_viewed',
      
      // Project actions
      'project_created',
      'project_updated',
      'project_deleted',
      'project_status_changed',
      'team_member_added',
      'team_member_removed',
      
      // Task actions
      'task_created',
      'task_updated',
      'task_deleted',
      'task_assigned',
      'task_status_changed',
      'task_completed',
      
      // Invoice actions
      'invoice_created',
      'invoice_updated',
      'invoice_deleted',
      'invoice_sent',
      'invoice_paid',
      'payment_added',
      
      // System actions
      'system_backup',
      'system_error',
      'data_export',
      'report_generated'
    ]
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'User is required']
  },
  entityType: {
    type: String,
    enum: ['User', 'Client', 'Project', 'Task', 'Invoice', 'System'],
    required: true
  },
  entityId: {
    type: mongoose.Schema.Types.ObjectId,
    required: function() {
      return this.entityType !== 'System';
    }
  },
  entityName: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    required: true,
    maxlength: [500, 'Description cannot exceed 500 characters']
  },
  changes: {
    before: mongoose.Schema.Types.Mixed,
    after: mongoose.Schema.Types.Mixed
  },
  metadata: {
    ipAddress: String,
    userAgent: String,
    browser: String,
    os: String,
    device: String,
    location: {
      country: String,
      city: String,
      timezone: String
    }
  },
  severity: {
    type: String,
    enum: ['Low', 'Medium', 'High', 'Critical'],
    default: 'Medium'
  },
  category: {
    type: String,
    enum: ['Authentication', 'CRUD', 'Status Change', 'Permission', 'System', 'Error'],
    default: 'CRUD'
  },
  success: {
    type: Boolean,
    default: true
  },
  errorMessage: String,
  timestamp: {
    type: Date,
    default: Date.now,
    index: true
  },
  sessionId: String,
  correlationId: String // For tracking related activities
}, {
  timestamps: false // We're using custom timestamp field
});

// Indexes for better performance
activityLogSchema.index({ userId: 1, timestamp: -1 });
activityLogSchema.index({ entityType: 1, entityId: 1 });
activityLogSchema.index({ action: 1 });
activityLogSchema.index({ timestamp: -1 });
activityLogSchema.index({ severity: 1 });
activityLogSchema.index({ success: 1 });

// Virtual for human-readable time ago
activityLogSchema.virtual('timeAgo').get(function() {
  const now = new Date();
  const diff = now - this.timestamp;
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);
  
  if (days > 0) return `${days} day${days > 1 ? 's' : ''} ago`;
  if (hours > 0) return `${hours} hour${hours > 1 ? 's' : ''} ago`;
  if (minutes > 0) return `${minutes} minute${minutes > 1 ? 's' : ''} ago`;
  return 'Just now';
});

// Static method to log activity
activityLogSchema.statics.logActivity = async function(data) {
  try {
    const log = new this({
      action: data.action,
      userId: data.userId,
      entityType: data.entityType,
      entityId: data.entityId,
      entityName: data.entityName,
      description: data.description,
      changes: data.changes,
      metadata: data.metadata,
      severity: data.severity || 'Medium',
      category: data.category || 'CRUD',
      success: data.success !== false,
      errorMessage: data.errorMessage,
      sessionId: data.sessionId,
      correlationId: data.correlationId
    });
    
    await log.save();
    return log;
  } catch (error) {
    console.error('Failed to log activity:', error);
    // Don't throw error to avoid breaking main functionality
    return null;
  }
};

// Static method to get user activity
activityLogSchema.statics.getUserActivity = function(userId, limit = 50) {
  return this.find({ userId })
    .sort({ timestamp: -1 })
    .limit(limit)
    .populate('userId', 'name email');
};

// Static method to get entity history
activityLogSchema.statics.getEntityHistory = function(entityType, entityId, limit = 20) {
  return this.find({ entityType, entityId })
    .sort({ timestamp: -1 })
    .limit(limit)
    .populate('userId', 'name email');
};

// Static method to get recent activities
activityLogSchema.statics.getRecentActivities = function(limit = 100) {
  return this.find({})
    .sort({ timestamp: -1 })
    .limit(limit)
    .populate('userId', 'name email role');
};

// Static method to get activities by date range
activityLogSchema.statics.getActivitiesByDateRange = function(startDate, endDate) {
  return this.find({
    timestamp: {
      $gte: startDate,
      $lte: endDate
    }
  }).sort({ timestamp: -1 })
    .populate('userId', 'name email role');
};

// Static method to get activity statistics
activityLogSchema.statics.getActivityStats = async function(startDate, endDate) {
  const pipeline = [
    {
      $match: {
        timestamp: { $gte: startDate, $lte: endDate }
      }
    },
    {
      $group: {
        _id: {
          date: { $dateToString: { format: '%Y-%m-%d', date: '$timestamp' } },
          action: '$action'
        },
        count: { $sum: 1 }
      }
    },
    {
      $group: {
        _id: '$_id.date',
        activities: {
          $push: {
            action: '$_id.action',
            count: '$count'
          }
        },
        totalCount: { $sum: '$count' }
      }
    },
    {
      $sort: { _id: 1 }
    }
  ];
  
  return this.aggregate(pipeline);
};

// Static method to clean old logs (retention policy)
activityLogSchema.statics.cleanOldLogs = async function(retentionDays = 90) {
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - retentionDays);
  
  const result = await this.deleteMany({
    timestamp: { $lt: cutoffDate },
    severity: { $nin: ['High', 'Critical'] } // Keep important logs longer
  });
  
  console.log(`Cleaned ${result.deletedCount} old activity logs`);
  return result;
};

// Method to format for display
activityLogSchema.methods.formatForDisplay = function() {
  return {
    id: this._id,
    action: this.action,
    user: this.userId,
    entity: {
      type: this.entityType,
      id: this.entityId,
      name: this.entityName
    },
    description: this.description,
    timeAgo: this.timeAgo,
    timestamp: this.timestamp,
    severity: this.severity,
    success: this.success
  };
};

module.exports = mongoose.model('ActivityLog', activityLogSchema);
