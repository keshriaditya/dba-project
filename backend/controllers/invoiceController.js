const Invoice = require('../models/Invoice');
const Project = require('../models/Project');
const { asyncHandler, notFoundError, validationError } = require('../utils/errorHandler');
const Logger = require('../utils/logger');

const getInvoices = asyncHandler(async (req, res) => {
  const { page = 1, limit = 10, status, projectId, clientId } = req.query;
  
  let query = {};
  if (status) query.status = status;
  if (projectId) query.projectId = projectId;
  if (clientId) query.clientId = clientId;

  const skip = (page - 1) * limit;
  
  const invoices = await Invoice.find(query)
    .populate('projectId', 'name')
    .populate('clientId', 'name email')
    .populate('createdBy', 'name email')
    .sort({ issueDate: -1 })
    .skip(skip)
    .limit(parseInt(limit));

  const total = await Invoice.countDocuments(query);

  res.json({
    success: true,
    data: {
      invoices,
      pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / limit) }
    }
  });
});

const getInvoice = asyncHandler(async (req, res) => {
  const invoice = await Invoice.findById(req.params.id)
    .populate('projectId', 'name')
    .populate('clientId', 'name email contactPerson')
    .populate('createdBy', 'name email');

  if (!invoice) throw notFoundError('Invoice');

  res.json({ success: true, data: { invoice } });
});

const createInvoice = asyncHandler(async (req, res) => {
  const { projectId, clientId, lineItems, dueDate, notes, paymentTerms } = req.body;

  const project = await Project.findById(projectId);
  if (!project) throw validationError('Project not found');

  const invoiceNumber = await Invoice.generateInvoiceNumber();

  const invoice = await Invoice.create({
    invoiceNumber,
    projectId,
    clientId: clientId || project.clientId,
    lineItems,
    dueDate: new Date(dueDate),
    notes,
    paymentTerms: paymentTerms || 'Net 30',
    createdBy: req.user.userId
  });

  project.invoices.push(invoice._id);
  await project.save();

  await invoice.populate('projectId', 'name');
  await invoice.populate('clientId', 'name email');

  await Logger.logCRUD('invoice_created', req.user.userId, 'Invoice', invoice._id, invoice.invoiceNumber, null, req.metadata);

  res.status(201).json({ success: true, message: 'Invoice created successfully', data: { invoice } });
});

const updateInvoice = asyncHandler(async (req, res) => {
  const invoice = await Invoice.findById(req.params.id);
  if (!invoice) throw notFoundError('Invoice');

  Object.keys(req.body).forEach(key => {
    if (req.body[key] !== undefined && key !== 'createdBy') {
      invoice[key] = req.body[key];
    }
  });

  await invoice.save();
  await invoice.populate('projectId', 'name');
  await invoice.populate('clientId', 'name email');

  res.json({ success: true, message: 'Invoice updated successfully', data: { invoice } });
});

const deleteInvoice = asyncHandler(async (req, res) => {
  const invoice = await Invoice.findById(req.params.id);
  if (!invoice) throw notFoundError('Invoice');

  if (invoice.status === 'Paid') {
    throw validationError('Cannot delete a paid invoice');
  }

  await Invoice.findByIdAndDelete(req.params.id);
  await Project.findByIdAndUpdate(invoice.projectId, { $pull: { invoices: invoice._id } });

  await Logger.logCRUD('invoice_deleted', req.user.userId, 'Invoice', invoice._id, invoice.invoiceNumber, null, req.metadata);

  res.json({ success: true, message: 'Invoice deleted successfully' });
});

module.exports = { getInvoices, getInvoice, createInvoice, updateInvoice, deleteInvoice };
