const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI);

    console.log(`📁 MongoDB Connected: ${conn.connection.host}`);

    // Create indexes for better performance
    await createIndexes();
    
  } catch (error) {
    console.error('❌ Database connection error:', error.message);
    process.exit(1);
  }
};

const createIndexes = async () => {
  try {
    // User indexes
    await mongoose.connection.db.collection('users').createIndex({ email: 1 }, { unique: true });
    
    // Client indexes
    await mongoose.connection.db.collection('clients').createIndex({ email: 1 });
    await mongoose.connection.db.collection('clients').createIndex({ name: 'text', industry: 'text' });
    
    // Project indexes
    await mongoose.connection.db.collection('projects').createIndex({ clientId: 1 });
    await mongoose.connection.db.collection('projects').createIndex({ status: 1 });
    await mongoose.connection.db.collection('projects').createIndex({ startDate: 1, endDate: 1 });
    
    // Task indexes
    await mongoose.connection.db.collection('tasks').createIndex({ projectId: 1 });
    await mongoose.connection.db.collection('tasks').createIndex({ assignedTo: 1 });
    await mongoose.connection.db.collection('tasks').createIndex({ status: 1 });
    await mongoose.connection.db.collection('tasks').createIndex({ dueDate: 1 });
    
    // Invoice indexes
    await mongoose.connection.db.collection('invoices').createIndex({ projectId: 1 });
    await mongoose.connection.db.collection('invoices').createIndex({ status: 1 });
    await mongoose.connection.db.collection('invoices').createIndex({ dueDate: 1 });
    
    // Activity log indexes
    await mongoose.connection.db.collection('activitylogs').createIndex({ userId: 1 });
    await mongoose.connection.db.collection('activitylogs').createIndex({ timestamp: -1 });
    
    console.log('📊 Database indexes created successfully');
  } catch (error) {
    console.warn('⚠️ Error creating indexes:', error.message);
  }
};

module.exports = connectDB;
