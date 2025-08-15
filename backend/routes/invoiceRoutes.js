const express = require('express');
const { body } = require('express-validator');
const { getInvoices, getInvoice, createInvoice, updateInvoice, deleteInvoice } = require('../controllers/invoiceController');
const { protect, adminOrPM } = require('../middleware/authMiddleware');
const { validate, validatePagination } = require('../middleware/validationMiddleware');

const router = express.Router();

const createInvoiceValidation = [
  body('projectId').isMongoId().withMessage('Valid project ID is required'),
  body('lineItems').isArray({ min: 1 }).withMessage('At least one line item is required'),
  body('lineItems.*.description').trim().isLength({ min: 1 }).withMessage('Line item description is required'),
  body('lineItems.*.quantity').isNumeric({ min: 1 }).withMessage('Quantity must be at least 1'),
  body('lineItems.*.unitPrice').isNumeric({ min: 0 }).withMessage('Unit price must be positive'),
  body('dueDate').isISO8601().withMessage('Valid due date is required')
];

router.get('/', protect, validatePagination, getInvoices);
router.get('/:id', protect, getInvoice);
router.post('/', protect, adminOrPM, createInvoiceValidation, validate, createInvoice);
router.put('/:id', protect, adminOrPM, updateInvoice);
router.delete('/:id', protect, adminOrPM, deleteInvoice);

module.exports = router;
