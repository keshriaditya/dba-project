const express = require('express');
const { body } = require('express-validator');
const { getTasks, getTask, createTask, updateTask, deleteTask } = require('../controllers/taskController');
const { protect, adminOrPM, checkTaskAccess } = require('../middleware/authMiddleware');
const { validate, validatePagination } = require('../middleware/validationMiddleware');

const router = express.Router();

const createTaskValidation = [
  body('title').trim().isLength({ min: 3, max: 200 }).withMessage('Title must be between 3 and 200 characters'),
  body('projectId').isMongoId().withMessage('Valid project ID is required'),
  body('assignedTo').isMongoId().withMessage('Valid assignee ID is required'),
  body('dueDate').isISO8601().withMessage('Valid due date is required'),
  body('priority').optional().isIn(['Low', 'Medium', 'High', 'Critical']),
  body('category').optional().isIn(['Development', 'Design', 'Testing', 'Documentation', 'Meeting', 'Research', 'Bug Fix', 'Other'])
];

router.get('/', protect, validatePagination, getTasks);
router.get('/:id', protect, checkTaskAccess, getTask);
router.post('/', protect, adminOrPM, createTaskValidation, validate, createTask);
router.put('/:id', protect, updateTask);
router.delete('/:id', protect, adminOrPM, deleteTask);

module.exports = router;
