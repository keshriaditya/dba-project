const User = require('../models/User');
const Task = require('../models/Task');
const { asyncHandler, notFoundError, validationError } = require('../utils/errorHandler');
const Logger = require('../utils/logger');

/**
 * @desc    Get all users
 * @route   GET /api/v1/users
 * @access  Private (Admin, PM)
 */
const getUsers = asyncHandler(async (req, res) => {
  const {
    page = 1,
    limit = 10,
    sortBy = 'createdAt',
    sortOrder = 'desc',
    search,
    role,
    isActive
  } = req.query;

  // Build query
  const query = {};

  if (search) {
    query.$or = [
      { name: { $regex: search, $options: 'i' } },
      { email: { $regex: search, $options: 'i' } },
      { department: { $regex: search, $options: 'i' } }
    ];
  }

  if (role) {
    query.role = role;
  }

  if (isActive !== undefined) {
    query.isActive = isActive === 'true';
  }

  // Calculate pagination
  const skip = (page - 1) * limit;
  const sort = { [sortBy]: sortOrder === 'desc' ? -1 : 1 };

  // Execute query
  const users = await User.find(query)
    .populate('assignedTasks', 'title status priority dueDate')
    .sort(sort)
    .skip(skip)
    .limit(parseInt(limit))
    .select('-password');

  const total = await User.countDocuments(query);

  res.json({
    success: true,
    data: {
      users,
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
 * @desc    Get single user
 * @route   GET /api/v1/users/:id
 * @access  Private
 */
const getUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id)
    .populate('assignedTasks', 'title status priority dueDate projectId')
    .select('-password');

  if (!user) {
    throw notFoundError('User');
  }

  // Get user statistics
  const totalTasks = await Task.countDocuments({ assignedTo: user._id });
  const completedTasks = await Task.countDocuments({ 
    assignedTo: user._id, 
    status: 'Done' 
  });
  const overdueTasks = await Task.countDocuments({
    assignedTo: user._id,
    dueDate: { $lt: new Date() },
    status: { $nin: ['Done', 'Cancelled'] }
  });

  const userStats = {
    totalTasks,
    completedTasks,
    overdueTasks,
    completionRate: totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0
  };

  res.json({
    success: true,
    data: {
      user,
      stats: userStats
    }
  });
});

/**
 * @desc    Create new user
 * @route   POST /api/v1/users
 * @access  Private (Admin only)
 */
const createUser = asyncHandler(async (req, res) => {
  const { name, email, password, role, phone, department } = req.body;

  // Check if user already exists
  const existingUser = await User.findOne({ email: email.toLowerCase() });
  if (existingUser) {
    throw validationError('User with this email already exists');
  }

  // Create user
  const user = await User.create({
    name: name.trim(),
    email: email.toLowerCase(),
    password,
    role: role || 'Developer',
    phone,
    department
  });

  // Log activity
  await Logger.logCRUD(
    'user_created',
    req.user.userId,
    'User',
    user._id,
    user.name,
    null,
    req.metadata
  );

  res.status(201).json({
    success: true,
    message: 'User created successfully',
    data: {
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        department: user.department,
        isActive: user.isActive,
        createdAt: user.createdAt
      }
    }
  });
});

/**
 * @desc    Update user
 * @route   PUT /api/v1/users/:id
 * @access  Private (Admin or own profile)
 */
const updateUser = asyncHandler(async (req, res) => {
  const { name, phone, department, role, isActive } = req.body;

  const user = await User.findById(req.params.id);

  if (!user) {
    throw notFoundError('User');
  }

  // Store old values for logging
  const oldValues = {
    name: user.name,
    phone: user.phone,
    department: user.department,
    role: user.role,
    isActive: user.isActive
  };

  // Update fields
  if (name) user.name = name.trim();
  if (phone !== undefined) user.phone = phone;
  if (department !== undefined) user.department = department;
  
  // Only admin can update role and isActive
  if (req.user.role === 'Admin') {
    if (role !== undefined) user.role = role;
    if (isActive !== undefined) user.isActive = isActive;
  }

  await user.save();

  // Log activity
  await Logger.logCRUD(
    'user_updated',
    req.user.userId,
    'User',
    user._id,
    user.name,
    {
      before: oldValues,
      after: {
        name: user.name,
        phone: user.phone,
        department: user.department,
        role: user.role,
        isActive: user.isActive
      }
    },
    req.metadata
  );

  res.json({
    success: true,
    message: 'User updated successfully',
    data: {
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        department: user.department,
        isActive: user.isActive,
        updatedAt: user.updatedAt
      }
    }
  });
});

/**
 * @desc    Delete user
 * @route   DELETE /api/v1/users/:id
 * @access  Private (Admin only)
 */
const deleteUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);

  if (!user) {
    throw notFoundError('User');
  }

  // Check if user has assigned tasks
  const assignedTasks = await Task.countDocuments({ 
    assignedTo: user._id,
    status: { $nin: ['Done', 'Cancelled'] }
  });

  if (assignedTasks > 0) {
    throw validationError(
      `Cannot delete user with ${assignedTasks} active assigned tasks. Please reassign or complete tasks first.`
    );
  }

  // Soft delete by deactivating instead of hard delete
  user.isActive = false;
  user.email = `deleted_${Date.now()}_${user.email}`;
  await user.save();

  // Log activity
  await Logger.logCRUD(
    'user_deleted',
    req.user.userId,
    'User',
    user._id,
    user.name,
    null,
    req.metadata
  );

  res.json({
    success: true,
    message: 'User deactivated successfully'
  });
});

/**
 * @desc    Get user dashboard data
 * @route   GET /api/v1/users/:id/dashboard
 * @access  Private
 */
const getUserDashboard = asyncHandler(async (req, res) => {
  const userId = req.params.id;

  // Get user tasks with project info
  const tasks = await Task.find({ assignedTo: userId })
    .populate('projectId', 'name clientId status')
    .sort({ dueDate: 1 });

  // Calculate task statistics
  const totalTasks = tasks.length;
  const completedTasks = tasks.filter(task => task.status === 'Done').length;
  const pendingTasks = tasks.filter(task => task.status === 'Pending').length;
  const inProgressTasks = tasks.filter(task => task.status === 'In Progress').length;
  const overdueTasks = tasks.filter(task => 
    task.dueDate < new Date() && !['Done', 'Cancelled'].includes(task.status)
  ).length;

  // Get upcoming tasks (next 7 days)
  const upcomingDate = new Date();
  upcomingDate.setDate(upcomingDate.getDate() + 7);
  
  const upcomingTasks = tasks.filter(task =>
    task.dueDate <= upcomingDate &&
    task.dueDate >= new Date() &&
    !['Done', 'Cancelled'].includes(task.status)
  );

  // Get recent activity (last 30 days)
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  const recentCompletedTasks = tasks.filter(task =>
    task.status === 'Done' &&
    task.completedDate &&
    task.completedDate >= thirtyDaysAgo
  );

  // Task completion trend (last 7 days)
  const last7Days = [];
  for (let i = 6; i >= 0; i--) {
    const date = new Date();
    date.setDate(date.getDate() - i);
    const dayStart = new Date(date.setHours(0, 0, 0, 0));
    const dayEnd = new Date(date.setHours(23, 59, 59, 999));

    const completed = tasks.filter(task =>
      task.status === 'Done' &&
      task.completedDate &&
      task.completedDate >= dayStart &&
      task.completedDate <= dayEnd
    ).length;

    last7Days.push({
      date: dayStart.toISOString().split('T')[0],
      completed
    });
  }

  res.json({
    success: true,
    data: {
      stats: {
        totalTasks,
        completedTasks,
        pendingTasks,
        inProgressTasks,
        overdueTasks,
        completionRate: totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0
      },
      upcomingTasks: upcomingTasks.slice(0, 10), // Limit to 10 upcoming tasks
      recentActivity: recentCompletedTasks.slice(0, 10), // Limit to 10 recent activities
      completionTrend: last7Days
    }
  });
});

/**
 * @desc    Get users for assignment (simplified list)
 * @route   GET /api/v1/users/assignment-list
 * @access  Private
 */
const getUsersForAssignment = asyncHandler(async (req, res) => {
  const { role, search } = req.query;

  const query = { isActive: true };

  if (role) {
    query.role = role;
  }

  if (search) {
    query.$or = [
      { name: { $regex: search, $options: 'i' } },
      { email: { $regex: search, $options: 'i' } }
    ];
  }

  const users = await User.find(query)
    .select('name email role department')
    .sort({ name: 1 });

  res.json({
    success: true,
    data: {
      users: users.map(user => ({
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        department: user.department
      }))
    }
  });
});

module.exports = {
  getUsers,
  getUser,
  createUser,
  updateUser,
  deleteUser,
  getUserDashboard,
  getUsersForAssignment
};
