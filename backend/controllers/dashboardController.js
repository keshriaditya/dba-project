const User = require('../models/User');
const Client = require('../models/Client');
const Project = require('../models/Project');
const Task = require('../models/Task');
const Invoice = require('../models/Invoice');
const ActivityLog = require('../models/ActivityLog');
const { asyncHandler } = require('../utils/errorHandler');

/**
 * @desc    Get dashboard data
 * @route   GET /api/v1/dashboard
 * @access  Private
 */
const getDashboardData = asyncHandler(async (req, res) => {
  const userId = req.user.userId;
  const userRole = req.user.role;

  // Initialize response object
  const dashboardData = {};

  try {
    if (['Admin', 'PM'].includes(userRole)) {
      // Admin/PM dashboard data
      const [
        totalClients,
        totalProjects,
        activeProjects,
        totalTasks,
        pendingTasks,
        totalInvoices,
        outstandingInvoices,
        recentActivities
      ] = await Promise.all([
        Client.countDocuments({ status: 'Active' }),
        Project.countDocuments(),
        Project.countDocuments({ status: { $in: ['Planning', 'In Progress'] } }),
        Task.countDocuments(),
        Task.countDocuments({ status: 'Pending' }),
        Invoice.countDocuments(),
        Invoice.countDocuments({ status: { $in: ['Sent', 'Overdue'] } }),
        ActivityLog.getRecentActivities(10)
      ]);

      // Project status breakdown
      const projectStatusBreakdown = await Project.aggregate([
        {
          $group: {
            _id: '$status',
            count: { $sum: 1 }
          }
        }
      ]);

      const projectStatusChart = {};
      projectStatusBreakdown.forEach(item => {
        projectStatusChart[item._id] = item.count;
      });

      // Revenue overview
      const revenueStats = await Invoice.aggregate([
        {
          $group: {
            _id: null,
            totalInvoiced: { $sum: '$totalAmount' },
            totalPaid: { $sum: '$amountPaid' },
            outstanding: { $sum: '$remainingAmount' }
          }
        }
      ]);

      // Upcoming deadlines
      const upcomingDeadlines = await Task.find({
        dueDate: { $gte: new Date(), $lte: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) },
        status: { $nin: ['Done', 'Cancelled'] }
      })
        .populate('projectId', 'name')
        .sort({ dueDate: 1 })
        .limit(10);

      dashboardData.totalClients = totalClients;
      dashboardData.totalProjects = totalProjects;
      dashboardData.activeProjects = activeProjects;
      dashboardData.totalTasks = totalTasks;
      dashboardData.pendingTasks = pendingTasks;
      dashboardData.totalInvoices = totalInvoices;
      dashboardData.outstandingInvoices = outstandingInvoices;
      dashboardData.projectStatusChart = projectStatusChart;
      dashboardData.revenueOverview = revenueStats[0] || { totalInvoiced: 0, totalPaid: 0, outstanding: 0 };
      dashboardData.upcomingDeadlines = upcomingDeadlines.map(task => ({
        name: task.title,
        dueDate: task.dueDate,
        priority: task.priority,
        project: task.projectId?.name
      }));
      dashboardData.recentActivity = recentActivities.map(activity => ({
        description: activity.description,
        timeAgo: activity.timeAgo,
        timestamp: activity.timestamp
      }));

    } else {
      // Developer/Designer dashboard data
      const [
        myTasks,
        myProjects,
        pendingTasks,
        completedTasks,
        recentActivities
      ] = await Promise.all([
        Task.countDocuments({ assignedTo: userId }),
        Project.countDocuments({ 'teamMembers.user': userId }),
        Task.countDocuments({ assignedTo: userId, status: 'Pending' }),
        Task.countDocuments({ assignedTo: userId, status: 'Done' }),
        ActivityLog.getUserActivity(userId, 10)
      ]);

      // My upcoming deadlines
      const upcomingDeadlines = await Task.find({
        assignedTo: userId,
        dueDate: { $gte: new Date(), $lte: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) },
        status: { $nin: ['Done', 'Cancelled'] }
      })
        .populate('projectId', 'name')
        .sort({ dueDate: 1 })
        .limit(10);

      dashboardData.totalTasks = myTasks;
      dashboardData.activeProjects = myProjects;
      dashboardData.pendingTasks = pendingTasks;
      dashboardData.completedTasks = completedTasks;
      dashboardData.upcomingDeadlines = upcomingDeadlines.map(task => ({
        name: task.title,
        dueDate: task.dueDate,
        priority: task.priority,
        project: task.projectId?.name
      }));
      dashboardData.recentActivity = recentActivities.map(activity => ({
        description: activity.description,
        timeAgo: activity.timeAgo,
        timestamp: activity.timestamp
      }));
    }

    res.json({
      success: true,
      data: dashboardData
    });

  } catch (error) {
    console.error('Dashboard data fetch error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch dashboard data'
    });
  }
});

module.exports = {
  getDashboardData
};
