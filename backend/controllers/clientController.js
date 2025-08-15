const Client = require('../models/Client');
const Project = require('../models/Project');
const { asyncHandler, notFoundError, validationError } = require('../utils/errorHandler');
const Logger = require('../utils/logger');

/**
 * @desc    Get all clients
 * @route   GET /api/v1/clients
 * @access  Private
 */
const getClients = asyncHandler(async (req, res) => {
  const {
    page = 1,
    limit = 10,
    sortBy = 'createdAt',
    sortOrder = 'desc',
    search,
    industry,
    status
  } = req.query;

  // Build query
  const query = {};

  if (search) {
    query.$or = [
      { name: { $regex: search, $options: 'i' } },
      { email: { $regex: search, $options: 'i' } },
      { industry: { $regex: search, $options: 'i' } },
      { 'contactPerson.name': { $regex: search, $options: 'i' } }
    ];
  }

  if (industry) {
    query.industry = industry;
  }

  if (status) {
    query.status = status;
  }

  // Calculate pagination
  const skip = (page - 1) * limit;
  const sort = { [sortBy]: sortOrder === 'desc' ? -1 : 1 };

  // Execute query with aggregation for additional data
  const clients = await Client.aggregate([
    { $match: query },
    {
      $lookup: {
        from: 'projects',
        localField: '_id',
        foreignField: 'clientId',
        as: 'projectsData'
      }
    },
    {
      $addFields: {
        totalProjects: { $size: '$projectsData' },
        activeProjects: {
          $size: {
            $filter: {
              input: '$projectsData',
              cond: { $in: ['$$this.status', ['Planning', 'In Progress']] }
            }
          }
        },
        totalProjectValue: {
          $sum: {
            $map: {
              input: '$projectsData',
              as: 'project',
              in: { $ifNull: ['$$project.budget', 0] }
            }
          }
        }
      }
    },
    {
      $lookup: {
        from: 'users',
        localField: 'createdBy',
        foreignField: '_id',
        as: 'createdByUser'
      }
    },
    {
      $addFields: {
        createdBy: { $arrayElemAt: ['$createdByUser.name', 0] }
      }
    },
    { $project: { projectsData: 0, createdByUser: 0 } },
    { $sort: sort },
    { $skip: skip },
    { $limit: parseInt(limit) }
  ]);

  const total = await Client.countDocuments(query);

  res.json({
    success: true,
    data: {
      clients,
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
 * @desc    Get single client
 * @route   GET /api/v1/clients/:id
 * @access  Private
 */
const getClient = asyncHandler(async (req, res) => {
  const client = await Client.findById(req.params.id)
    .populate('createdBy', 'name email')
    .populate({
      path: 'projects',
      select: 'name status startDate endDate budget progress',
      populate: {
        path: 'teamMembers.user',
        select: 'name email role'
      }
    });

  if (!client) {
    throw notFoundError('Client');
  }

  // Get client statistics
  const projects = await Project.find({ clientId: client._id });
  const totalProjects = projects.length;
  const activeProjects = projects.filter(p => ['Planning', 'In Progress'].includes(p.status)).length;
  const completedProjects = projects.filter(p => p.status === 'Completed').length;
  const totalValue = projects.reduce((sum, p) => sum + (p.budget || 0), 0);

  const clientStats = {
    totalProjects,
    activeProjects,
    completedProjects,
    totalValue,
    avgProjectValue: totalProjects > 0 ? Math.round(totalValue / totalProjects) : 0
  };

  res.json({
    success: true,
    data: {
      client,
      stats: clientStats
    }
  });
});

/**
 * @desc    Create new client
 * @route   POST /api/v1/clients
 * @access  Private (Admin, PM)
 */
const createClient = asyncHandler(async (req, res) => {
  const {
    name,
    email,
    phone,
    industry,
    companySize,
    address,
    website,
    contactPerson,
    notes,
    status
  } = req.body;

  // Check if client already exists
  const existingClient = await Client.findOne({ email: email.toLowerCase() });
  if (existingClient) {
    throw validationError('Client with this email already exists');
  }

  // Create client
  const client = await Client.create({
    name: name.trim(),
    email: email.toLowerCase(),
    phone,
    industry,
    companySize,
    address,
    website,
    contactPerson,
    notes,
    status: status || 'Active',
    createdBy: req.user.userId
  });

  // Log activity
  await Logger.logCRUD(
    'client_created',
    req.user.userId,
    'Client',
    client._id,
    client.name,
    null,
    req.metadata
  );

  res.status(201).json({
    success: true,
    message: 'Client created successfully',
    data: {
      client
    }
  });
});

/**
 * @desc    Update client
 * @route   PUT /api/v1/clients/:id
 * @access  Private (Admin, PM)
 */
const updateClient = asyncHandler(async (req, res) => {
  const {
    name,
    email,
    phone,
    industry,
    companySize,
    address,
    website,
    contactPerson,
    notes,
    status
  } = req.body;

  const client = await Client.findById(req.params.id);

  if (!client) {
    throw notFoundError('Client');
  }

  // Check if email is already taken by another client
  if (email && email.toLowerCase() !== client.email) {
    const existingClient = await Client.findOne({ email: email.toLowerCase() });
    if (existingClient) {
      throw validationError('Email is already taken by another client');
    }
  }

  // Store old values for logging
  const oldValues = {
    name: client.name,
    email: client.email,
    phone: client.phone,
    industry: client.industry,
    status: client.status
  };

  // Update fields
  if (name) client.name = name.trim();
  if (email) client.email = email.toLowerCase();
  if (phone !== undefined) client.phone = phone;
  if (industry) client.industry = industry;
  if (companySize) client.companySize = companySize;
  if (address) client.address = address;
  if (website !== undefined) client.website = website;
  if (contactPerson) client.contactPerson = contactPerson;
  if (notes !== undefined) client.notes = notes;
  if (status) client.status = status;

  await client.save();

  // Log activity
  await Logger.logCRUD(
    'client_updated',
    req.user.userId,
    'Client',
    client._id,
    client.name,
    {
      before: oldValues,
      after: {
        name: client.name,
        email: client.email,
        phone: client.phone,
        industry: client.industry,
        status: client.status
      }
    },
    req.metadata
  );

  res.json({
    success: true,
    message: 'Client updated successfully',
    data: {
      client
    }
  });
});

/**
 * @desc    Delete client
 * @route   DELETE /api/v1/clients/:id
 * @access  Private (Admin only)
 */
const deleteClient = asyncHandler(async (req, res) => {
  const client = await Client.findById(req.params.id);

  if (!client) {
    throw notFoundError('Client');
  }

  // Check if client has active projects
  const activeProjects = await Project.countDocuments({
    clientId: client._id,
    status: { $in: ['Planning', 'In Progress'] }
  });

  if (activeProjects > 0) {
    throw validationError(
      `Cannot delete client with ${activeProjects} active projects. Please complete or cancel projects first.`
    );
  }

  await Client.findByIdAndDelete(req.params.id);

  // Log activity
  await Logger.logCRUD(
    'client_deleted',
    req.user.userId,
    'Client',
    client._id,
    client.name,
    null,
    req.metadata
  );

  res.json({
    success: true,
    message: 'Client deleted successfully'
  });
});

/**
 * @desc    Get client projects
 * @route   GET /api/v1/clients/:id/projects
 * @access  Private
 */
const getClientProjects = asyncHandler(async (req, res) => {
  const client = await Client.findById(req.params.id);

  if (!client) {
    throw notFoundError('Client');
  }

  const projects = await Project.find({ clientId: req.params.id })
    .populate('teamMembers.user', 'name email role')
    .sort({ startDate: -1 });

  res.json({
    success: true,
    data: {
      projects
    }
  });
});

/**
 * @desc    Search clients
 * @route   GET /api/v1/clients/search
 * @access  Private
 */
const searchClients = asyncHandler(async (req, res) => {
  const { q, limit = 10 } = req.query;

  if (!q) {
    throw validationError('Search query is required');
  }

  const clients = await Client.find({
    $or: [
      { name: { $regex: q, $options: 'i' } },
      { email: { $regex: q, $options: 'i' } },
      { 'contactPerson.name': { $regex: q, $options: 'i' } }
    ],
    status: 'Active'
  })
    .select('name email industry contactPerson.name')
    .limit(parseInt(limit))
    .sort({ name: 1 });

  res.json({
    success: true,
    data: {
      clients
    }
  });
});

/**
 * @desc    Get client analytics
 * @route   GET /api/v1/clients/:id/analytics
 * @access  Private (Admin, PM)
 */
const getClientAnalytics = asyncHandler(async (req, res) => {
  const clientId = req.params.id;

  const client = await Client.findById(clientId);
  if (!client) {
    throw notFoundError('Client');
  }

  // Get project analytics
  const projects = await Project.find({ clientId })
    .populate('invoices')
    .populate('tasks');

  // Calculate metrics
  const totalProjects = projects.length;
  const activeProjects = projects.filter(p => ['Planning', 'In Progress'].includes(p.status)).length;
  const completedProjects = projects.filter(p => p.status === 'Completed').length;
  const overdueProjects = projects.filter(p => 
    p.endDate < new Date() && !['Completed', 'Cancelled'].includes(p.status)
  ).length;

  // Revenue metrics
  const totalBudget = projects.reduce((sum, p) => sum + (p.budget || 0), 0);
  const totalInvoiced = projects.reduce((sum, p) => {
    return sum + p.invoices.reduce((invoiceSum, inv) => invoiceSum + (inv.totalAmount || 0), 0);
  }, 0);

  // Project timeline
  const projectTimeline = projects.map(p => ({
    name: p.name,
    startDate: p.startDate,
    endDate: p.endDate,
    status: p.status,
    progress: p.progress
  })).sort((a, b) => a.startDate - b.startDate);

  // Monthly project distribution
  const monthlyData = {};
  projects.forEach(p => {
    const month = p.startDate.toISOString().substring(0, 7); // YYYY-MM
    if (!monthlyData[month]) {
      monthlyData[month] = { started: 0, completed: 0 };
    }
    monthlyData[month].started++;
    
    if (p.status === 'Completed' && p.actualEndDate) {
      const completedMonth = p.actualEndDate.toISOString().substring(0, 7);
      if (!monthlyData[completedMonth]) {
        monthlyData[completedMonth] = { started: 0, completed: 0 };
      }
      monthlyData[completedMonth].completed++;
    }
  });

  res.json({
    success: true,
    data: {
      overview: {
        totalProjects,
        activeProjects,
        completedProjects,
        overdueProjects,
        totalBudget,
        totalInvoiced,
        avgProjectValue: totalProjects > 0 ? Math.round(totalBudget / totalProjects) : 0
      },
      projectTimeline,
      monthlyData: Object.entries(monthlyData).map(([month, data]) => ({
        month,
        ...data
      })).sort((a, b) => a.month.localeCompare(b.month))
    }
  });
});

module.exports = {
  getClients,
  getClient,
  createClient,
  updateClient,
  deleteClient,
  getClientProjects,
  searchClients,
  getClientAnalytics
};
