const mongoose = require('mongoose');

const projectSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Project name is required'],
    trim: true,
    maxlength: [200, 'Project name cannot exceed 200 characters']
  },
  description: {
    type: String,
    maxlength: [2000, 'Description cannot exceed 2000 characters']
  },
  clientId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Client',
    required: [true, 'Client is required']
  },
  startDate: {
    type: Date,
    required: [true, 'Start date is required']
  },
  endDate: {
    type: Date,
    required: [true, 'End date is required'],
    validate: {
      validator: function(v) {
        return v > this.startDate;
      },
      message: 'End date must be after start date'
    }
  },
  actualEndDate: {
    type: Date
  },
  status: {
    type: String,
    enum: ['Planning', 'In Progress', 'On Hold', 'Completed', 'Cancelled'],
    default: 'Planning',
    required: true
  },
  priority: {
    type: String,
    enum: ['Low', 'Medium', 'High', 'Critical'],
    default: 'Medium'
  },
  budget: {
    type: Number,
    min: [0, 'Budget cannot be negative'],
    default: 0
  },
  actualCost: {
    type: Number,
    min: [0, 'Actual cost cannot be negative'],
    default: 0
  },
  teamMembers: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    role: {
      type: String,
      enum: ['Project Manager', 'Lead Developer', 'Developer', 'Designer', 'QA Engineer'],
      required: true
    },
    assignedDate: {
      type: Date,
      default: Date.now
    }
  }],
  tasks: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Task'
  }],
  invoices: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Invoice'
  }],
  projectType: {
    type: String,
    enum: ['Website', 'Mobile App', 'Web App', 'E-commerce', 'Branding', 'Marketing', 'Other'],
    required: true
  },
  technologies: [{
    type: String,
    trim: true
  }],
  deliverables: [{
    name: {
      type: String,
      required: true,
      trim: true
    },
    description: String,
    status: {
      type: String,
      enum: ['Pending', 'In Progress', 'Delivered', 'Approved'],
      default: 'Pending'
    },
    deliveryDate: Date
  }],
  attachments: [{
    name: String,
    url: String,
    type: String,
    uploadedAt: {
      type: Date,
      default: Date.now
    },
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }
  }],
  progress: {
    type: Number,
    min: 0,
    max: 100,
    default: 0
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  }
}, {
  timestamps: true
});

// Indexes for better performance
projectSchema.index({ clientId: 1 });
projectSchema.index({ status: 1 });
projectSchema.index({ startDate: 1, endDate: 1 });
projectSchema.index({ 'teamMembers.user': 1 });
projectSchema.index({ priority: 1 });
projectSchema.index({ name: 'text', description: 'text' });

// Virtual for project duration in days
projectSchema.virtual('durationDays').get(function() {
  return Math.ceil((this.endDate - this.startDate) / (1000 * 60 * 60 * 24));
});

// Virtual for days remaining
projectSchema.virtual('daysRemaining').get(function() {
  const today = new Date();
  const remainingTime = this.endDate - today;
  return Math.ceil(remainingTime / (1000 * 60 * 60 * 24));
});

// Virtual for project health status
projectSchema.virtual('healthStatus').get(function() {
  const today = new Date();
  const daysRemaining = this.daysRemaining;
  
  if (this.status === 'Completed') return 'Completed';
  if (this.status === 'Cancelled') return 'Cancelled';
  if (this.status === 'On Hold') return 'On Hold';
  
  if (daysRemaining < 0) return 'Overdue';
  if (daysRemaining <= 7) return 'At Risk';
  if (this.progress >= 80) return 'Good';
  if (this.progress >= 50) return 'Fair';
  return 'Poor';
});

// Method to calculate project progress based on completed tasks
projectSchema.methods.calculateProgress = async function() {
  const Task = mongoose.model('Task');
  const tasks = await Task.find({ projectId: this._id });
  
  if (tasks.length === 0) {
    this.progress = 0;
    return 0;
  }
  
  const completedTasks = tasks.filter(task => task.status === 'Done').length;
  const progressPercentage = Math.round((completedTasks / tasks.length) * 100);
  
  this.progress = progressPercentage;
  await this.save();
  return progressPercentage;
};

// Method to add team member
projectSchema.methods.addTeamMember = function(userId, role) {
  const existingMember = this.teamMembers.find(
    member => member.user.toString() === userId.toString()
  );
  
  if (!existingMember) {
    this.teamMembers.push({
      user: userId,
      role: role,
      assignedDate: new Date()
    });
  }
  
  return this.save();
};

// Method to remove team member
projectSchema.methods.removeTeamMember = function(userId) {
  this.teamMembers = this.teamMembers.filter(
    member => member.user.toString() !== userId.toString()
  );
  return this.save();
};

// Static method for getting projects by status
projectSchema.statics.getByStatus = function(status) {
  return this.find({ status })
    .populate('clientId', 'name email')
    .populate('teamMembers.user', 'name email role')
    .sort({ startDate: -1 });
};

// Static method for getting overdue projects
projectSchema.statics.getOverdue = function() {
  const today = new Date();
  return this.find({
    endDate: { $lt: today },
    status: { $in: ['Planning', 'In Progress'] }
  }).populate('clientId', 'name email');
};

module.exports = mongoose.model('Project', projectSchema);
