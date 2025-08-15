const bcrypt = require('bcryptjs');
const User = require('../models/User');
const { generateToken, generateRefreshToken, verifyRefreshToken } = require('../utils/generateToken');
const { asyncHandler, validationError, unauthorizedError } = require('../utils/errorHandler');
const Logger = require('../utils/logger');

/**
 * @desc    Register a new user
 * @route   POST /api/v1/auth/register
 * @access  Private (Admin only)
 */
const register = asyncHandler(async (req, res) => {
  const { name, email, password, role, phone, department } = req.body;

  // Check if user already exists
  const existingUser = await User.findOne({ email: email.toLowerCase() });
  if (existingUser) {
    throw validationError('User with this email already exists', 'email');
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

  // Generate token
  const token = generateToken(user._id, user.role);

  res.status(201).json({
    success: true,
    message: 'User registered successfully',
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
      },
      token
    }
  });
});

/**
 * @desc    Login user
 * @route   POST /api/v1/auth/login
 * @access  Public
 */
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  // Validate input
  if (!email || !password) {
    throw validationError('Please provide email and password');
  }

  // Check for user (include password field)
  const user = await User.findOne({ email: email.toLowerCase() }).select('+password');

  if (!user) {
    // Log failed login attempt
    await Logger.logAuth(
      'user_login',
      null,
      false,
      {
        email,
        ipAddress: req.ip,
        userAgent: req.get('User-Agent'),
        reason: 'User not found'
      }
    );
    throw unauthorizedError('Invalid credentials');
  }

  // Check if user is active
  if (!user.isActive) {
    await Logger.logAuth(
      'user_login',
      user._id,
      false,
      {
        userName: user.name,
        email,
        ipAddress: req.ip,
        userAgent: req.get('User-Agent'),
        reason: 'Account deactivated'
      }
    );
    throw unauthorizedError('Account is deactivated');
  }

  // Check password
  const isPasswordValid = await user.comparePassword(password);

  if (!isPasswordValid) {
    await Logger.logAuth(
      'user_login',
      user._id,
      false,
      {
        userName: user.name,
        email,
        ipAddress: req.ip,
        userAgent: req.get('User-Agent'),
        reason: 'Invalid password'
      }
    );
    throw unauthorizedError('Invalid credentials');
  }

  // Update last login
  user.lastLogin = new Date();
  await user.save();

  // Log successful login
  await Logger.logAuth(
    'user_login',
    user._id,
    true,
    {
      userName: user.name,
      email,
      ipAddress: req.ip,
      userAgent: req.get('User-Agent')
    }
  );

  // Generate tokens
  const token = generateToken(user._id, user.role);
  const refreshToken = generateRefreshToken(user._id);

  res.json({
    success: true,
    message: 'Login successful',
    data: {
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        department: user.department,
        isActive: user.isActive,
        lastLogin: user.lastLogin,
        profileImage: user.profileImage
      },
      token,
      refreshToken
    }
  });
});

/**
 * @desc    Logout user
 * @route   POST /api/v1/auth/logout
 * @access  Private
 */
const logout = asyncHandler(async (req, res) => {
  // Log logout activity
  await Logger.logAuth(
    'user_logout',
    req.user.userId,
    true,
    {
      userName: req.user.name,
      ipAddress: req.ip,
      userAgent: req.get('User-Agent')
    }
  );

  res.json({
    success: true,
    message: 'Logout successful'
  });
});

/**
 * @desc    Get current user profile
 * @route   GET /api/v1/auth/me
 * @access  Private
 */
const getMe = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.userId)
    .populate('assignedTasks', 'title status priority dueDate projectId')
    .select('-password');

  if (!user) {
    throw unauthorizedError('User not found');
  }

  res.json({
    success: true,
    data: {
      user
    }
  });
});

/**
 * @desc    Update current user profile
 * @route   PUT /api/v1/auth/me
 * @access  Private
 */
const updateMe = asyncHandler(async (req, res) => {
  const { name, phone, department, profileImage } = req.body;

  const user = await User.findById(req.user.userId);

  if (!user) {
    throw unauthorizedError('User not found');
  }

  // Store old values for logging
  const oldValues = {
    name: user.name,
    phone: user.phone,
    department: user.department,
    profileImage: user.profileImage
  };

  // Update allowed fields
  if (name) user.name = name.trim();
  if (phone !== undefined) user.phone = phone;
  if (department !== undefined) user.department = department;
  if (profileImage !== undefined) user.profileImage = profileImage;

  await user.save();

  // Log update activity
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
        profileImage: user.profileImage
      }
    },
    req.metadata
  );

  res.json({
    success: true,
    message: 'Profile updated successfully',
    data: {
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        department: user.department,
        profileImage: user.profileImage,
        isActive: user.isActive
      }
    }
  });
});

/**
 * @desc    Change password
 * @route   PUT /api/v1/auth/change-password
 * @access  Private
 */
const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  // Validate input
  if (!currentPassword || !newPassword) {
    throw validationError('Please provide current and new password');
  }

  if (newPassword.length < 6) {
    throw validationError('New password must be at least 6 characters long');
  }

  // Get user with password
  const user = await User.findById(req.user.userId).select('+password');

  // Check current password
  const isCurrentPasswordValid = await user.comparePassword(currentPassword);

  if (!isCurrentPasswordValid) {
    await Logger.logAuth(
      'password_changed',
      req.user.userId,
      false,
      {
        userName: user.name,
        ipAddress: req.ip,
        userAgent: req.get('User-Agent'),
        reason: 'Invalid current password'
      }
    );
    throw unauthorizedError('Current password is incorrect');
  }

  // Update password
  user.password = newPassword;
  await user.save();

  // Log successful password change
  await Logger.logAuth(
    'password_changed',
    req.user.userId,
    true,
    {
      userName: user.name,
      ipAddress: req.ip,
      userAgent: req.get('User-Agent')
    }
  );

  res.json({
    success: true,
    message: 'Password changed successfully'
  });
});

/**
 * @desc    Refresh token
 * @route   POST /api/v1/auth/refresh
 * @access  Public
 */
const refreshToken = asyncHandler(async (req, res) => {
  const { refreshToken } = req.body;

  if (!refreshToken) {
    throw validationError('Refresh token is required');
  }

  try {
    // Verify refresh token
    const decoded = verifyRefreshToken(refreshToken);

    // Get user
    const user = await User.findById(decoded.userId);

    if (!user || !user.isActive) {
      throw unauthorizedError('User not found or inactive');
    }

    // Generate new tokens
    const newToken = generateToken(user._id, user.role);
    const newRefreshToken = generateRefreshToken(user._id);

    res.json({
      success: true,
      message: 'Token refreshed successfully',
      data: {
        token: newToken,
        refreshToken: newRefreshToken
      }
    });
  } catch (error) {
    throw unauthorizedError('Invalid refresh token');
  }
});

/**
 * @desc    Get user permissions
 * @route   GET /api/v1/auth/permissions
 * @access  Private
 */
const getPermissions = asyncHandler(async (req, res) => {
  const { getUserPermissions } = require('../middleware/roleMiddleware');
  const permissions = getUserPermissions(req.user.role);

  res.json({
    success: true,
    data: {
      role: req.user.role,
      permissions
    }
  });
});

module.exports = {
  register,
  login,
  logout,
  getMe,
  updateMe,
  changePassword,
  refreshToken,
  getPermissions
};
