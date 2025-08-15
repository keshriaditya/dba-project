const express = require('express');
const {
  getActivityLogs,
  getUserActivityLogs,
  getEntityHistory,
  getRecentActivities,
  getActivityStats
} = require('../controllers/activityLogController');
const { protect, adminOrPM } = require('../middleware/authMiddleware');
const { validatePagination } = require('../middleware/validationMiddleware');

const router = express.Router();

// Routes
router.get('/', protect, adminOrPM, validatePagination, getActivityLogs);
router.get('/recent', protect, getRecentActivities);
router.get('/stats', protect, adminOrPM, getActivityStats);
router.get('/user/:userId', protect, getUserActivityLogs);
router.get('/entity/:entityType/:entityId', protect, getEntityHistory);

module.exports = router;
