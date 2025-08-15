const express = require('express');
const cors = require('cors');
require('dotenv').config();

const connectDB = require('../config/db');
const authRoutes = require('../routes/authRoutes');

const testAPILogin = async () => {
  // Connect to database
  await connectDB();

  // Create a minimal Express app
  const app = express();
  app.use(express.json());
  app.use(cors());
  app.use('/api/v1/auth', authRoutes);

  const server = app.listen(5001, () => {
    console.log('Test server running on port 5001');
  });

  // Wait a moment for server to start
  await new Promise(resolve => setTimeout(resolve, 1000));

  // Test the login endpoint
  try {
    const response = await fetch('http://localhost:5001/api/v1/auth/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: 'admin@dams.com',
        password: 'admin123'
      })
    });

    const result = await response.json();
    
    console.log('\n🧪 API Test Results:');
    console.log('Status:', response.status);
    console.log('Response:', JSON.stringify(result, null, 2));

    if (response.ok) {
      console.log('🎉 API Login successful!');
    } else {
      console.log('❌ API Login failed');
    }

  } catch (error) {
    console.error('❌ Test error:', error.message);
  }

  server.close();
  process.exit(0);
};

testAPILogin();
