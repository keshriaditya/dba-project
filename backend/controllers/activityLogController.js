const ActivityLog = require('../models/ActivityLog');
const { asyncHandler } = require('../utils/errorHandler');

/**
 * @desc    Get activity logs
 * @route   GET /api/v1/logs
 * @access  Private (Admin, PM)
 */
const getActivityLogs = asyncHandler(async (req, res) => {
  const {
    page = 1,
    limit = 50,
    userId,
    entityType,
    action,
    severity,
    startDate,
    endDate
  } = req.query;

  // Build query
  const query = {};
  
  if (userId) query.userId = userId;
  if (entityType) query.entityType = entityType;
  if (action) query.action = action;
  if (severity) query.severity = severity;
  
  if (startDate || endDate) {
    query.timestamp = {};
    if (startDate) query.timestamp.$gte = new Date(startDate);
    if (endDate) query.timestamp.$lte = new Date(endDate);
  }

  const skip = (page - 1) * limit;

  const logs = await ActivityLog.find(query)
    .populate('userId', 'name email role')
    .sort({ timestamp: -1 })
    .skip(skip)
    .limit(parseInt(limit));

  const total = await ActivityLog.countDocuments(query);

  res.json({
    success: true,
    data: {
      logs,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    }
  });
});

/**
 * @desc    Get user activity logs
 * @route   GET /api/v1/logs/user/:userId
 * @access  Private
 */
const getUserActivityLogs = asyncHandler(async (req, res) => {
  const { userId } = req.params;
  const { limit = 50 } = req.query;

  const logs = await ActivityLog.getUserActivity(userId, parseInt(limit));

  res.json({
    success: true,
    data: {
      logs
    }
  });
});

/**
 * @desc    Get entity history
 * @route   GET /api/v1/logs/entity/:entityType/:entityId
 * @access  Private
 */
const getEntityHistory = asyncHandler(async (req, res) => {
  const { entityType, entityId } = req.params;
  const { limit = 20 } = req.query;

  const logs = await ActivityLog.getEntityHistory(entityType, entityId, parseInt(limit));

  res.json({
    success: true,
    data: {
      logs
    }
  });
});

/**
 * @desc    Get recent activities
 * @route   GET /api/v1/logs/recent
 * @access  Private
 */
const getRecentActivities = asyncHandler(async (req, res) => {
  const { limit = 100 } = req.query;

  const logs = await ActivityLog.getRecentActivities(parseInt(limit));

  res.json({
    success: true,
    data: {
      logs
    }
  });
});

/**
 * @desc    Get activity statistics
 * @route   GET /api/v1/logs/stats
 * @access  Private (Admin, PM)
 */
const getActivityStats = asyncHandler(async (req, res) => {
  const { startDate, endDate } = req.query;

  const start = startDate ? new Date(startDate) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000); // Default 30 days ago
  const end = endDate ? new Date(endDate) : new Date();

  const stats = await ActivityLog.getActivityStats(start, end);

  res.json({
    success: true,
    data: {
      stats,
      dateRange: {
        startDate: start,
        endDate: end
      }
    }
  });
});

module.exports = {
  getActivityLogs,
  getUserActivityLogs,
  getEntityHistory,
  getRecentActivities,
  getActivityStats
};
