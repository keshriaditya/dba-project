const mongoose = require('mongoose');
require('dotenv').config();

const User = require('../models/User');

const createAdminUser = async () => {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('MongoDB Connected...');

    // Check if admin user already exists
    const existingAdmin = await User.findOne({ email: 'admin@dams.com' });
    
    if (existingAdmin) {
      console.log('Admin user already exists!');
      console.log('Email: admin@dams.com');
      console.log('Password: admin123');
      process.exit(0);
    }

    // Create admin user
    const adminUser = new User({
      name: 'System Administrator',
      email: 'admin@dams.com',
      password: 'admin123', // This will be hashed automatically by the User model
      role: 'Admin',
      department: 'IT',
      isActive: true
    });

    await adminUser.save();
    
    console.log('✅ Admin user created successfully!');
    console.log('📧 Email: admin@dams.com');
    console.log('🔐 Password: admin123');
    console.log('👤 Role: Admin');
    
  } catch (error) {
    console.error('❌ Error creating admin user:', error.message);
  } finally {
    await mongoose.connection.close();
    console.log('Database connection closed.');
    process.exit(0);
  }
};

createAdminUser();
