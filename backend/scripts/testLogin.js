const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const User = require('../models/User');

const testLogin = async () => {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('MongoDB Connected...');

    const testEmail = 'admin@dams.com';
    const testPassword = 'admin123';

    console.log('🔍 Testing login for:', testEmail);
    
    // Step 1: Find user
    console.log('\nStep 1: Looking for user...');
    const user = await User.findOne({ email: testEmail.toLowerCase() }).select('+password');
    
    if (!user) {
      console.log('❌ User not found!');
      
      // Let's check what users exist
      console.log('\n📋 Checking all users in database:');
      const allUsers = await User.find({}).select('email name');
      allUsers.forEach(u => {
        console.log(`- ${u.email} (${u.name})`);
      });
      
      return;
    }
    
    console.log('✅ User found:', user.email);
    console.log('👤 Name:', user.name);
    console.log('🔐 Hashed password:', user.password.substring(0, 20) + '...');
    console.log('🟢 Active:', user.isActive);
    
    // Step 2: Test password comparison
    console.log('\nStep 2: Testing password...');
    console.log('Comparing:', testPassword);
    
    const isPasswordValid = await user.comparePassword(testPassword);
    console.log('Password valid:', isPasswordValid);
    
    if (isPasswordValid) {
      console.log('🎉 Login should work!');
    } else {
      console.log('❌ Password comparison failed');
      
      // Test direct bcrypt comparison
      const directCompare = await bcrypt.compare(testPassword, user.password);
      console.log('Direct bcrypt compare:', directCompare);
    }
    
  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error('Stack:', error.stack);
  } finally {
    await mongoose.connection.close();
    console.log('\nDatabase connection closed.');
    process.exit(0);
  }
};

testLogin();
