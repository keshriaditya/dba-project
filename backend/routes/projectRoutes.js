const express = require('express');
const { body } = require('express-validator');
const {
  getProjects,
  getProject,
  createProject,
  updateProject,
  deleteProject,
  addTeamMember,
  removeTeamMember,
  getProjectDashboard
} = require('../controllers/projectController');
const { protect, adminOnly, adminOrPM, checkProjectAccess } = require('../middleware/authMiddleware');
const { validate, validatePagination, validateSort, validateSearch, validateDateRange } = require('../middleware/validationMiddleware');

const router = express.Router();

// Validation rules
const createProjectValidation = [
  body('name')
    .trim()
    .isLength({ min: 3, max: 200 })
    .withMessage('Project name must be between 3 and 200 characters'),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 2000 })
    .withMessage('Description cannot exceed 2000 characters'),
  body('clientId')
    .isMongoId()
    .withMessage('Valid client ID is required'),
  body('startDate')
    .isISO8601()
    .withMessage('Valid start date is required'),
  body('endDate')
    .isISO8601()
    .withMessage('Valid end date is required')
    .custom((endDate, { req }) => {
      if (new Date(endDate) <= new Date(req.body.startDate)) {
        throw new Error('End date must be after start date');
      }
      return true;
    }),
  body('status')
    .optional()
    .isIn(['Planning', 'In Progress', 'On Hold', 'Completed', 'Cancelled'])
    .withMessage('Invalid project status'),
  body('priority')
    .optional()
    .isIn(['Low', 'Medium', 'High', 'Critical'])
    .withMessage('Invalid priority'),
  body('budget')
    .optional()
    .isNumeric({ min: 0 })
    .withMessage('Budget must be a positive number'),
  body('projectType')
    .isIn(['Website', 'Mobile App', 'Web App', 'E-commerce', 'Branding', 'Marketing', 'Other'])
    .withMessage('Invalid project type'),
  body('technologies')
    .optional()
    .isArray()
    .withMessage('Technologies must be an array'),
  body('teamMembers')
    .optional()
    .isArray()
    .withMessage('Team members must be an array'),
  body('teamMembers.*.user')
    .optional()
    .isMongoId()
    .withMessage('Valid user ID is required for team members'),
  body('teamMembers.*.role')
    .optional()
    .isIn(['Project Manager', 'Lead Developer', 'Developer', 'Designer', 'QA Engineer'])
    .withMessage('Invalid team member role')
];

const updateProjectValidation = [
  body('name')
    .optional()
    .trim()
    .isLength({ min: 3, max: 200 })
    .withMessage('Project name must be between 3 and 200 characters'),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 2000 })
    .withMessage('Description cannot exceed 2000 characters'),
  body('startDate')
    .optional()
    .isISO8601()
    .withMessage('Valid start date is required'),
  body('endDate')
    .optional()
    .isISO8601()
    .withMessage('Valid end date is required'),
  body('status')
    .optional()
    .isIn(['Planning', 'In Progress', 'On Hold', 'Completed', 'Cancelled'])
    .withMessage('Invalid project status'),
  body('priority')
    .optional()
    .isIn(['Low', 'Medium', 'High', 'Critical'])
    .withMessage('Invalid priority'),
  body('budget')
    .optional()
    .isNumeric({ min: 0 })
    .withMessage('Budget must be a positive number'),
  body('actualCost')
    .optional()
    .isNumeric({ min: 0 })
    .withMessage('Actual cost must be a positive number'),
  body('progress')
    .optional()
    .isInt({ min: 0, max: 100 })
    .withMessage('Progress must be between 0 and 100')
];

const addTeamMemberValidation = [
  body('userId')
    .isMongoId()
    .withMessage('Valid user ID is required'),
  body('role')
    .isIn(['Project Manager', 'Lead Developer', 'Developer', 'Designer', 'QA Engineer'])
    .withMessage('Invalid team member role')
];

// Routes
router.get(
  '/',
  protect,
  validatePagination,
  validateSort(['name', 'startDate', 'endDate', 'status', 'priority', 'createdAt']),
  validateSearch,
  getProjects
);

router.get(
  '/:id',
  protect,
  checkProjectAccess,
  getProject
);

router.get(
  '/:id/dashboard',
  protect,
  checkProjectAccess,
  getProjectDashboard
);

router.post(
  '/',
  protect,
  adminOrPM,
  createProjectValidation,
  validate,
  validateDateRange,
  createProject
);

router.put(
  '/:id',
  protect,
  adminOrPM,
  updateProjectValidation,
  validate,
  updateProject
);

router.delete(
  '/:id',
  protect,
  adminOnly,
  deleteProject
);

router.post(
  '/:id/team',
  protect,
  adminOrPM,
  addTeamMemberValidation,
  validate,
  addTeamMember
);

router.delete(
  '/:id/team/:userId',
  protect,
  adminOrPM,
  removeTeamMember
);

module.exports = router;
