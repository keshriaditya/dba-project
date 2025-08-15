const express = require('express');
const { body } = require('express-validator');
const {
  getClients,
  getClient,
  createClient,
  updateClient,
  deleteClient,
  getClientProjects,
  searchClients,
  getClientAnalytics
} = require('../controllers/clientController');
const { protect, adminOnly, adminOrPM } = require('../middleware/authMiddleware');
const { validate, validatePagination, validateSort, validateSearch } = require('../middleware/validationMiddleware');

const router = express.Router();

// Validation rules
const createClientValidation = [
  body('name')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Company name must be between 2 and 100 characters'),
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email'),
  body('phone')
    .isMobilePhone()
    .withMessage('Please provide a valid phone number'),
  body('industry')
    .isIn([
      'E-commerce', 'Healthcare', 'Education', 'Finance', 'Technology',
      'Real Estate', 'Food & Beverage', 'Entertainment', 'Non-profit',
      'Manufacturing', 'Consulting', 'Other'
    ])
    .withMessage('Please select a valid industry'),
  body('companySize')
    .optional()
    .isIn(['Startup (1-10)', 'Small (11-50)', 'Medium (51-200)', 'Large (201-1000)', 'Enterprise (1000+)'])
    .withMessage('Please select a valid company size'),
  body('website')
    .optional()
    .isURL()
    .withMessage('Please provide a valid website URL'),
  body('contactPerson.name')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Contact person name must be between 2 and 100 characters'),
  body('contactPerson.email')
    .optional()
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid contact person email'),
  body('contactPerson.phone')
    .optional()
    .isMobilePhone()
    .withMessage('Please provide a valid contact person phone'),
  body('address.street')
    .optional()
    .trim()
    .isLength({ max: 200 })
    .withMessage('Street address cannot exceed 200 characters'),
  body('address.city')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('City cannot exceed 100 characters'),
  body('address.state')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('State cannot exceed 100 characters'),
  body('address.zipCode')
    .optional()
    .trim()
    .isLength({ max: 20 })
    .withMessage('Zip code cannot exceed 20 characters'),
  body('notes')
    .optional()
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Notes cannot exceed 1000 characters'),
  body('status')
    .optional()
    .isIn(['Active', 'Inactive', 'Prospect', 'Former'])
    .withMessage('Invalid status')
];

const updateClientValidation = [
  body('name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Company name must be between 2 and 100 characters'),
  body('email')
    .optional()
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email'),
  body('phone')
    .optional()
    .isMobilePhone()
    .withMessage('Please provide a valid phone number'),
  body('industry')
    .optional()
    .isIn([
      'E-commerce', 'Healthcare', 'Education', 'Finance', 'Technology',
      'Real Estate', 'Food & Beverage', 'Entertainment', 'Non-profit',
      'Manufacturing', 'Consulting', 'Other'
    ])
    .withMessage('Please select a valid industry'),
  body('companySize')
    .optional()
    .isIn(['Startup (1-10)', 'Small (11-50)', 'Medium (51-200)', 'Large (201-1000)', 'Enterprise (1000+)'])
    .withMessage('Please select a valid company size'),
  body('website')
    .optional()
    .isURL()
    .withMessage('Please provide a valid website URL'),
  body('contactPerson.name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Contact person name must be between 2 and 100 characters'),
  body('contactPerson.email')
    .optional()
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid contact person email'),
  body('contactPerson.phone')
    .optional()
    .isMobilePhone()
    .withMessage('Please provide a valid contact person phone'),
  body('notes')
    .optional()
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Notes cannot exceed 1000 characters'),
  body('status')
    .optional()
    .isIn(['Active', 'Inactive', 'Prospect', 'Former'])
    .withMessage('Invalid status')
];

// Routes
router.get(
  '/search',
  protect,
  searchClients
);

router.get(
  '/',
  protect,
  validatePagination,
  validateSort(['name', 'industry', 'status', 'createdAt', 'totalProjectValue']),
  validateSearch,
  getClients
);

router.get(
  '/:id',
  protect,
  getClient
);

router.get(
  '/:id/projects',
  protect,
  getClientProjects
);

router.get(
  '/:id/analytics',
  protect,
  adminOrPM,
  getClientAnalytics
);

router.post(
  '/',
  protect,
  adminOrPM,
  createClientValidation,
  validate,
  createClient
);

router.put(
  '/:id',
  protect,
  adminOrPM,
  updateClientValidation,
  validate,
  updateClient
);

router.delete(
  '/:id',
  protect,
  adminOnly,
  deleteClient
);

module.exports = router;
