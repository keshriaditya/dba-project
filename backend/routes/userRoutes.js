const express = require('express');
const { body } = require('express-validator');
const {
  getUsers,
  getUser,
  createUser,
  updateUser,
  deleteUser,
  getUserDashboard,
  getUsersForAssignment
} = require('../controllers/userController');
const { protect, adminOnly, adminOrPM } = require('../middleware/authMiddleware');
const { canReadUser, canUpdateUser } = require('../middleware/roleMiddleware');
const { validate, validatePagination, validateSort, validateSearch } = require('../middleware/validationMiddleware');

const router = express.Router();

// Validation rules
const createUserValidation = [
  body('name')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Name must be between 2 and 100 characters'),
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email'),
  body('password')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters long')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .withMessage('Password must contain at least one uppercase letter, one lowercase letter, and one number'),
  body('role')
    .optional()
    .isIn(['Admin', 'PM', 'Designer', 'Developer'])
    .withMessage('Invalid role'),
  body('phone')
    .optional()
    .isMobilePhone()
    .withMessage('Please provide a valid phone number'),
  body('department')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Department cannot exceed 100 characters')
];

const updateUserValidation = [
  body('name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Name must be between 2 and 100 characters'),
  body('phone')
    .optional()
    .isMobilePhone()
    .withMessage('Please provide a valid phone number'),
  body('department')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Department cannot exceed 100 characters'),
  body('role')
    .optional()
    .isIn(['Admin', 'PM', 'Designer', 'Developer'])
    .withMessage('Invalid role'),
  body('isActive')
    .optional()
    .isBoolean()
    .withMessage('isActive must be a boolean value')
];

// Routes
router.get(
  '/',
  protect,
  adminOrPM,
  validatePagination,
  validateSort(['name', 'email', 'role', 'createdAt', 'lastLogin']),
  validateSearch,
  getUsers
);

router.get(
  '/assignment-list',
  protect,
  adminOrPM,
  validateSearch,
  getUsersForAssignment
);

router.get(
  '/:id',
  protect,
  canReadUser,
  getUser
);

router.get(
  '/:id/dashboard',
  protect,
  canReadUser,
  getUserDashboard
);

router.post(
  '/',
  protect,
  adminOnly,
  createUserValidation,
  validate,
  createUser
);

router.put(
  '/:id',
  protect,
  canUpdateUser,
  updateUserValidation,
  validate,
  updateUser
);

router.delete(
  '/:id',
  protect,
  adminOnly,
  deleteUser
);

module.exports = router;
