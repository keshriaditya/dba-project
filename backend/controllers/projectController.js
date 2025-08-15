const Project = require('../models/Project');
const Client = require('../models/Client');
const Task = require('../models/Task');
const Invoice = require('../models/Invoice');
const { asyncHandler, notFoundError, validationError } = require('../utils/errorHandler');
const Logger = require('../utils/logger');

/**
 * @desc    Get all projects
 * @route   GET /api/v1/projects
 * @access  Private
 */
const getProjects = asyncHandler(async (req, res) => {
  const {
    page = 1,
    limit = 10,
    sortBy = 'startDate',
    sortOrder = 'desc',
    search,
    status,
    clientId,
    priority
  } = req.query;

  // Build query based on user role
  let query = {};

  if (req.user.role === 'Designer' || req.user.role === 'Developer') {
    // Show only projects where user is a team member
    query['teamMembers.user'] = req.user.userId;
  }

  if (search) {
    query.$or = [
      { name: { $regex: search, $options: 'i' } },
      { description: { $regex: search, $options: 'i' } }
    ];
  }

  if (status) query.status = status;
  if (clientId) query.clientId = clientId;
  if (priority) query.priority = priority;

  const skip = (page - 1) * limit;
  const sort = { [sortBy]: sortOrder === 'desc' ? -1 : 1 };

  const projects = await Project.find(query)
    .populate('clientId', 'name email industry')
    .populate('teamMembers.user', 'name email role')
    .populate('createdBy', 'name email')
    .sort(sort)
    .skip(skip)
    .limit(parseInt(limit));

  const total = await Project.countDocuments(query);

  res.json({
    success: true,
    data: {
      projects,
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
 * @desc    Get single project
 * @route   GET /api/v1/projects/:id
 * @access  Private
 */
const getProject = asyncHandler(async (req, res) => {
  const project = await Project.findById(req.params.id)
    .populate('clientId')
    .populate('teamMembers.user', 'name email role')
    .populate('tasks')
    .populate('invoices')
    .populate('createdBy', 'name email');

  if (!project) {
    throw notFoundError('Project');
  }

  // Calculate project statistics
  const tasks = await Task.find({ projectId: project._id });
  const totalTasks = tasks.length;
  const completedTasks = tasks.filter(t => t.status === 'Done').length;
  const overdueTasks = tasks.filter(t => 
    t.dueDate < new Date() && !['Done', 'Cancelled'].includes(t.status)
  ).length;

  const projectStats = {
    totalTasks,
    completedTasks,
    overdueTasks,
    progress: project.progress,
    daysRemaining: project.daysRemaining,
    healthStatus: project.healthStatus
  };

  res.json({
    success: true,
    data: {
      project,
      stats: projectStats
    }
  });
});

/**
 * @desc    Create new project
 * @route   POST /api/v1/projects
 * @access  Private (Admin, PM)
 */
const createProject = asyncHandler(async (req, res) => {
  const {
    name,
    description,
    clientId,
    startDate,
    endDate,
    status,
    priority,
    budget,
    projectType,
    technologies,
    teamMembers
  } = req.body;

  // Verify client exists
  const client = await Client.findById(clientId);
  if (!client) {
    throw validationError('Client not found');
  }

  // Create project
  const project = await Project.create({
    name: name.trim(),
    description,
    clientId,
    startDate: new Date(startDate),
    endDate: new Date(endDate),
    status: status || 'Planning',
    priority: priority || 'Medium',
    budget,
    projectType,
    technologies,
    teamMembers: teamMembers || [],
    createdBy: req.user.userId
  });

  // Update client's projects array
  client.projects.push(project._id);
  await client.save();

  // Populate the response
  await project.populate('clientId', 'name email');
  await project.populate('teamMembers.user', 'name email role');

  // Log activity
  await Logger.logCRUD(
    'project_created',
    req.user.userId,
    'Project',
    project._id,
    project.name,
    null,
    req.metadata
  );

  res.status(201).json({
    success: true,
    message: 'Project created successfully',
    data: { project }
  });
});

/**
 * @desc    Update project
 * @route   PUT /api/v1/projects/:id
 * @access  Private (Admin, PM)
 */
const updateProject = asyncHandler(async (req, res) => {
  const project = await Project.findById(req.params.id);

  if (!project) {
    throw notFoundError('Project');
  }

  const oldValues = {
    name: project.name,
    status: project.status,
    priority: project.priority,
    budget: project.budget
  };

  // Update fields
  Object.keys(req.body).forEach(key => {
    if (req.body[key] !== undefined && key !== 'createdBy') {
      project[key] = req.body[key];
    }
  });

  await project.save();

  // Log status change if status was updated
  if (req.body.status && req.body.status !== oldValues.status) {
    await Logger.logStatusChange(
      'Project',
      project._id,
      project.name,
      req.user.userId,
      oldValues.status,
      project.status,
      req.metadata
    );
  }

  // Log general update
  await Logger.logCRUD(
    'project_updated',
    req.user.userId,
    'Project',
    project._id,
    project.name,
    { before: oldValues, after: req.body },
    req.metadata
  );

  await project.populate('clientId', 'name email');
  await project.populate('teamMembers.user', 'name email role');

  res.json({
    success: true,
    message: 'Project updated successfully',
    data: { project }
  });
});

/**
 * @desc    Delete project
 * @route   DELETE /api/v1/projects/:id
 * @access  Private (Admin only)
 */
const deleteProject = asyncHandler(async (req, res) => {
  const project = await Project.findById(req.params.id);

  if (!project) {
    throw notFoundError('Project');
  }

  // Check for active tasks
  const activeTasks = await Task.countDocuments({
    projectId: project._id,
    status: { $nin: ['Done', 'Cancelled'] }
  });

  if (activeTasks > 0) {
    throw validationError(
      `Cannot delete project with ${activeTasks} active tasks. Please complete or cancel tasks first.`
    );
  }

  await Project.findByIdAndDelete(req.params.id);

  // Remove from client's projects array
  await Client.findByIdAndUpdate(
    project.clientId,
    { $pull: { projects: project._id } }
  );

  await Logger.logCRUD(
    'project_deleted',
    req.user.userId,
    'Project',
    project._id,
    project.name,
    null,
    req.metadata
  );

  res.json({
    success: true,
    message: 'Project deleted successfully'
  });
});

/**
 * @desc    Add team member to project
 * @route   POST /api/v1/projects/:id/team
 * @access  Private (Admin, PM)
 */
const addTeamMember = asyncHandler(async (req, res) => {
  const { userId, role } = req.body;
  
  const project = await Project.findById(req.params.id);
  if (!project) {
    throw notFoundError('Project');
  }

  await project.addTeamMember(userId, role);

  await Logger.logCRUD(
    'team_member_added',
    req.user.userId,
    'Project',
    project._id,
    project.name,
    { teamMember: { userId, role } },
    req.metadata
  );

  res.json({
    success: true,
    message: 'Team member added successfully'
  });
});

/**
 * @desc    Remove team member from project
 * @route   DELETE /api/v1/projects/:id/team/:userId
 * @access  Private (Admin, PM)
 */
const removeTeamMember = asyncHandler(async (req, res) => {
  const { userId } = req.params;
  
  const project = await Project.findById(req.params.id);
  if (!project) {
    throw notFoundError('Project');
  }

  await project.removeTeamMember(userId);

  await Logger.logCRUD(
    'team_member_removed',
    req.user.userId,
    'Project',
    project._id,
    project.name,
    { removedUserId: userId },
    req.metadata
  );

  res.json({
    success: true,
    message: 'Team member removed successfully'
  });
});

/**
 * @desc    Get project dashboard data
 * @route   GET /api/v1/projects/:id/dashboard
 * @access  Private
 */
const getProjectDashboard = asyncHandler(async (req, res) => {
  const projectId = req.params.id;

  const project = await Project.findById(projectId)
    .populate('clientId', 'name')
    .populate('teamMembers.user', 'name email role');

  if (!project) {
    throw notFoundError('Project');
  }

  const tasks = await Task.find({ projectId })
    .populate('assignedTo', 'name email');

  const invoices = await Invoice.find({ projectId });

  // Calculate metrics
  const totalTasks = tasks.length;
  const completedTasks = tasks.filter(t => t.status === 'Done').length;
  const overdueTasks = tasks.filter(t => 
    t.dueDate < new Date() && !['Done', 'Cancelled'].includes(t.status)
  ).length;

  const totalInvoiced = invoices.reduce((sum, inv) => sum + inv.totalAmount, 0);
  const totalPaid = invoices.reduce((sum, inv) => sum + inv.amountPaid, 0);

  // Task distribution by status
  const tasksByStatus = {
    pending: tasks.filter(t => t.status === 'Pending').length,
    inProgress: tasks.filter(t => t.status === 'In Progress').length,
    underReview: tasks.filter(t => t.status === 'Under Review').length,
    done: completedTasks
  };

  // Recent activity
  const recentTasks = tasks
    .sort((a, b) => b.updatedAt - a.updatedAt)
    .slice(0, 10);

  res.json({
    success: true,
    data: {
      project,
      metrics: {
        totalTasks,
        completedTasks,
        overdueTasks,
        progress: project.progress,
        totalInvoiced,
        totalPaid,
        daysRemaining: project.daysRemaining,
        healthStatus: project.healthStatus
      },
      tasksByStatus,
      recentTasks
    }
  });
});

module.exports = {
  getProjects,
  getProject,
  createProject,
  updateProject,
  deleteProject,
  addTeamMember,
  removeTeamMember,
  getProjectDashboard
};
