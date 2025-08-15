const mongoose = require('mongoose');

const taskSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Task title is required'],
    trim: true,
    maxlength: [200, 'Task title cannot exceed 200 characters']
  },
  description: {
    type: String,
    maxlength: [1000, 'Description cannot exceed 1000 characters']
  },
  projectId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Project',
    required: [true, 'Project is required']
  },
  assignedTo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Task must be assigned to a user']
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  status: {
    type: String,
    enum: ['Pending', 'In Progress', 'Under Review', 'Done', 'Cancelled'],
    default: 'Pending',
    required: true
  },
  priority: {
    type: String,
    enum: ['Low', 'Medium', 'High', 'Critical'],
    default: 'Medium'
  },
  dueDate: {
    type: Date,
    required: [true, 'Due date is required']
  },
  startDate: {
    type: Date,
    default: Date.now
  },
  completedDate: {
    type: Date
  },
  estimatedHours: {
    type: Number,
    min: [0, 'Estimated hours cannot be negative'],
    default: 0
  },
  actualHours: {
    type: Number,
    min: [0, 'Actual hours cannot be negative'],
    default: 0
  },
  category: {
    type: String,
    enum: ['Development', 'Design', 'Testing', 'Documentation', 'Meeting', 'Research', 'Bug Fix', 'Other'],
    default: 'Development'
  },
  tags: [{
    type: String,
    trim: true,
    lowercase: true
  }],
  dependencies: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Task'
  }],
  comments: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    content: {
      type: String,
      required: true,
      maxlength: [500, 'Comment cannot exceed 500 characters']
    },
    timestamp: {
      type: Date,
      default: Date.now
    }
  }],
  attachments: [{
    name: String,
    url: String,
    type: String,
    uploadedAt: {
      type: Date,
      default: Date.now
    }
  }],
  subtasks: [{
    title: {
      type: String,
      required: true,
      trim: true
    },
    completed: {
      type: Boolean,
      default: false
    },
    completedAt: Date
  }],
  progressNotes: [{
    note: String,
    timestamp: {
      type: Date,
      default: Date.now
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }
  }]
}, {
  timestamps: true
});

// Indexes for better performance
taskSchema.index({ projectId: 1 });
taskSchema.index({ assignedTo: 1 });
taskSchema.index({ status: 1 });
taskSchema.index({ dueDate: 1 });
taskSchema.index({ priority: 1 });
taskSchema.index({ category: 1 });
taskSchema.index({ title: 'text', description: 'text' });

// Virtual for days remaining
taskSchema.virtual('daysRemaining').get(function() {
  const today = new Date();
  const remainingTime = this.dueDate - today;
  return Math.ceil(remainingTime / (1000 * 60 * 60 * 24));
});

// Virtual for task health status
taskSchema.virtual('healthStatus').get(function() {
  const daysRemaining = this.daysRemaining;
  
  if (this.status === 'Done') return 'Completed';
  if (this.status === 'Cancelled') return 'Cancelled';
  if (daysRemaining < 0) return 'Overdue';
  if (daysRemaining <= 1) return 'Due Today';
  if (daysRemaining <= 3) return 'Due Soon';
  return 'On Track';
});

// Virtual for subtask completion percentage
taskSchema.virtual('subtaskProgress').get(function() {
  if (this.subtasks.length === 0) return 0;
  const completed = this.subtasks.filter(subtask => subtask.completed).length;
  return Math.round((completed / this.subtasks.length) * 100);
});

// Pre-save middleware to set completed date
taskSchema.pre('save', function(next) {
  if (this.isModified('status')) {
    if (this.status === 'Done' && !this.completedDate) {
      this.completedDate = new Date();
    } else if (this.status !== 'Done') {
      this.completedDate = undefined;
    }
  }
  next();
});

// Method to add comment
taskSchema.methods.addComment = function(userId, content) {
  this.comments.push({
    user: userId,
    content: content,
    timestamp: new Date()
  });
  return this.save();
};

// Method to update progress with note
taskSchema.methods.updateProgress = function(status, note, userId) {
  this.status = status;
  if (note) {
    this.progressNotes.push({
      note: note,
      timestamp: new Date(),
      updatedBy: userId
    });
  }
  return this.save();
};

// Method to add subtask
taskSchema.methods.addSubtask = function(title) {
  this.subtasks.push({
    title: title,
    completed: false
  });
  return this.save();
};

// Method to toggle subtask completion
taskSchema.methods.toggleSubtask = function(subtaskId) {
  const subtask = this.subtasks.id(subtaskId);
  if (subtask) {
    subtask.completed = !subtask.completed;
    subtask.completedAt = subtask.completed ? new Date() : undefined;
  }
  return this.save();
};

// Static method for getting overdue tasks
taskSchema.statics.getOverdue = function() {
  const today = new Date();
  today.setHours(23, 59, 59, 999); // End of today
  
  return this.find({
    dueDate: { $lt: today },
    status: { $nin: ['Done', 'Cancelled'] }
  }).populate('assignedTo', 'name email')
    .populate('projectId', 'name clientId')
    .sort({ dueDate: 1 });
};

// Static method for getting tasks due soon
taskSchema.statics.getDueSoon = function(days = 3) {
  const today = new Date();
  const futureDate = new Date();
  futureDate.setDate(today.getDate() + days);
  
  return this.find({
    dueDate: { $gte: today, $lte: futureDate },
    status: { $nin: ['Done', 'Cancelled'] }
  }).populate('assignedTo', 'name email')
    .populate('projectId', 'name clientId')
    .sort({ dueDate: 1 });
};

// Static method for getting user tasks
taskSchema.statics.getUserTasks = function(userId, status = null) {
  const query = { assignedTo: userId };
  if (status) {
    query.status = status;
  }
  
  return this.find(query)
    .populate('projectId', 'name clientId status')
    .sort({ dueDate: 1 });
};

module.exports = mongoose.model('Task', taskSchema);
