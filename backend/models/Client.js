const mongoose = require('mongoose');

const clientSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Client name is required'],
    trim: true,
    maxlength: [100, 'Client name cannot exceed 100 characters']
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    trim: true,
    lowercase: true,
    match: [
      /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/,
      'Please enter a valid email'
    ]
  },
  phone: {
    type: String,
    required: [true, 'Phone number is required'],
    trim: true
  },
  industry: {
    type: String,
    required: [true, 'Industry is required'],
    trim: true,
    enum: [
      'E-commerce',
      'Healthcare',
      'Education',
      'Finance',
      'Technology',
      'Real Estate',
      'Food & Beverage',
      'Entertainment',
      'Non-profit',
      'Manufacturing',
      'Consulting',
      'Other'
    ]
  },
  companySize: {
    type: String,
    enum: ['Startup (1-10)', 'Small (11-50)', 'Medium (51-200)', 'Large (201-1000)', 'Enterprise (1000+)'],
    default: 'Small (11-50)'
  },
  address: {
    street: String,
    city: String,
    state: String,
    zipCode: String,
    country: {
      type: String,
      default: 'United States'
    }
  },
  website: {
    type: String,
    trim: true,
    validate: {
      validator: function(v) {
        return !v || /^https?:\/\/.+/.test(v);
      },
      message: 'Website must be a valid URL starting with http:// or https://'
    }
  },
  contactPerson: {
    name: {
      type: String,
      required: true,
      trim: true
    },
    title: {
      type: String,
      trim: true
    },
    email: {
      type: String,
      trim: true,
      lowercase: true
    },
    phone: {
      type: String,
      trim: true
    }
  },
  projects: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Project'
  }],
  notes: {
    type: String,
    maxlength: [1000, 'Notes cannot exceed 1000 characters']
  },
  status: {
    type: String,
    enum: ['Active', 'Inactive', 'Prospect', 'Former'],
    default: 'Active'
  },
  totalProjectValue: {
    type: Number,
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
clientSchema.index({ name: 'text', industry: 'text' });
clientSchema.index({ email: 1 });
clientSchema.index({ status: 1 });
clientSchema.index({ industry: 1 });
clientSchema.index({ createdAt: -1 });

// Virtual for active projects count
clientSchema.virtual('activeProjectsCount', {
  ref: 'Project',
  localField: '_id',
  foreignField: 'clientId',
  count: true,
  match: { status: { $in: ['Planning', 'In Progress'] } }
});

// Virtual for total projects count
clientSchema.virtual('totalProjectsCount', {
  ref: 'Project',
  localField: '_id',
  foreignField: 'clientId',
  count: true
});

// Method to calculate total project value
clientSchema.methods.calculateTotalValue = async function() {
  const Project = mongoose.model('Project');
  const projects = await Project.find({ clientId: this._id });
  
  const total = projects.reduce((sum, project) => {
    return sum + (project.budget || 0);
  }, 0);
  
  this.totalProjectValue = total;
  await this.save();
  return total;
};

// Static method for search
clientSchema.statics.search = function(searchTerm) {
  return this.find({
    $or: [
      { name: { $regex: searchTerm, $options: 'i' } },
      { industry: { $regex: searchTerm, $options: 'i' } },
      { 'contactPerson.name': { $regex: searchTerm, $options: 'i' } }
    ]
  });
};

module.exports = mongoose.model('Client', clientSchema);
