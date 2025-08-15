const Task = require('../models/Task');
const Project = require('../models/Project');
const User = require('../models/User');
const { asyncHandler, notFoundError, validationError } = require('../utils/errorHandler');
const Logger = require('../utils/logger');

const getTasks = asyncHandler(async (req, res) => {
  const { page = 1, limit = 10, status, assignedTo, projectId, priority } = req.query;
  
  let query = {};
  
  if (req.user.role === 'Designer' || req.user.role === 'Developer') {
    query.assignedTo = req.user.userId;
  }
  
  if (status) query.status = status;
  if (assignedTo) query.assignedTo = assignedTo;
  if (projectId) query.projectId = projectId;
  if (priority) query.priority = priority;

  const skip = (page - 1) * limit;
  
  const tasks = await Task.find(query)
    .populate('assignedTo', 'name email role')
    .populate('projectId', 'name clientId status')
    .populate('createdBy', 'name email')
    .sort({ dueDate: 1 })
    .skip(skip)
    .limit(parseInt(limit));

  const total = await Task.countDocuments(query);

  res.json({
    success: true,
    data: {
      tasks,
      pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / limit) }
    }
  });
});

const getTask = asyncHandler(async (req, res) => {
  const task = await Task.findById(req.params.id)
    .populate('assignedTo', 'name email role')
    .populate('projectId', 'name clientId status')
    .populate('createdBy', 'name email')
    .populate('comments.user', 'name email');

  if (!task) throw notFoundError('Task');

  res.json({ success: true, data: { task } });
});

const createTask = asyncHandler(async (req, res) => {
  const { title, description, projectId, assignedTo, dueDate, priority, category, estimatedHours } = req.body;

  const project = await Project.findById(projectId);
  if (!project) throw validationError('Project not found');

  const assignee = await User.findById(assignedTo);
  if (!assignee) throw validationError('Assigned user not found');

  const task = await Task.create({
    title: title.trim(),
    description,
    projectId,
    assignedTo,
    createdBy: req.user.userId,
    dueDate: new Date(dueDate),
    priority: priority || 'Medium',
    category: category || 'Development',
    estimatedHours: estimatedHours || 0
  });

  project.tasks.push(task._id);
  await project.save();

  assignee.assignedTasks.push(task._id);
  await assignee.save();

  await task.populate('assignedTo', 'name email role');
  await task.populate('projectId', 'name clientId');

  await Logger.logCRUD('task_created', req.user.userId, 'Task', task._id, task.title, null, req.metadata);

  res.status(201).json({ success: true, message: 'Task created successfully', data: { task } });
});

const updateTask = asyncHandler(async (req, res) => {
  const task = await Task.findById(req.params.id);
  if (!task) throw notFoundError('Task');

  const oldStatus = task.status;
  
  Object.keys(req.body).forEach(key => {
    if (req.body[key] !== undefined && key !== 'createdBy') {
      task[key] = req.body[key];
    }
  });

  await task.save();

  if (req.body.status && req.body.status !== oldStatus) {
    await Logger.logStatusChange('Task', task._id, task.title, req.user.userId, oldStatus, task.status, req.metadata);
  }

  await task.populate('assignedTo', 'name email role');
  await task.populate('projectId', 'name clientId');

  res.json({ success: true, message: 'Task updated successfully', data: { task } });
});

const deleteTask = asyncHandler(async (req, res) => {
  const task = await Task.findById(req.params.id);
  if (!task) throw notFoundError('Task');

  await Task.findByIdAndDelete(req.params.id);
  await Project.findByIdAndUpdate(task.projectId, { $pull: { tasks: task._id } });
  await User.findByIdAndUpdate(task.assignedTo, { $pull: { assignedTasks: task._id } });

  await Logger.logCRUD('task_deleted', req.user.userId, 'Task', task._id, task.title, null, req.metadata);

  res.json({ success: true, message: 'Task deleted successfully' });
});

module.exports = { getTasks, getTask, createTask, updateTask, deleteTask };
