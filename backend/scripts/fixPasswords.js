const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const User = require('../models/User');

const fixPasswords = async () => {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('MongoDB Connected...');

    // Get all users
    const users = await User.find({}).select('+password');
    console.log(`Found ${users.length} users to fix`);

    for (const user of users) {
      // Check if password is already hashed (starts with $2a$ or $2b$)
      if (!user.password.startsWith('$2')) {
        console.log(`Fixing password for: ${user.email}`);
        
        // Hash the plain text password
        const salt = await bcrypt.genSalt(12);
        const hashedPassword = await bcrypt.hash(user.password, salt);
        
        // Update the user with hashed password
        await User.findByIdAndUpdate(user._id, { password: hashedPassword });
        
        console.log(`✅ Fixed password for: ${user.email}`);
      } else {
        console.log(`✅ Password already hashed for: ${user.email}`);
      }
    }

    console.log('\n🎉 All passwords have been fixed!');
    console.log('\n📋 You can now login with:');
    console.log('Admin: admin@dams.com / admin123');
    console.log('PM: pm@dams.com / pm12345');
    console.log('Designer: designer@dams.com / designer123');
    console.log('Developer: developer@dams.com / developer123');
    console.log('Frontend Dev: frontend@dams.com / frontend123');
    
  } catch (error) {
    console.error('❌ Error fixing passwords:', error.message);
  } finally {
    await mongoose.connection.close();
    console.log('\nDatabase connection closed.');
    process.exit(0);
  }
};

fixPasswords();
