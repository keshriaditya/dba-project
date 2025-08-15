const mongoose = require('mongoose');

const invoiceSchema = new mongoose.Schema({
  invoiceNumber: {
    type: String,
    required: true,
    unique: true,
    trim: true
  },
  projectId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Project',
    required: [true, 'Project is required']
  },
  clientId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Client',
    required: [true, 'Client is required']
  },
  amount: {
    type: Number,
    required: [true, 'Amount is required'],
    min: [0, 'Amount cannot be negative']
  },
  tax: {
    rate: {
      type: Number,
      min: 0,
      max: 100,
      default: 0
    },
    amount: {
      type: Number,
      min: 0,
      default: 0
    }
  },
  totalAmount: {
    type: Number,
    required: true
  },
  currency: {
    type: String,
    default: 'USD',
    enum: ['USD', 'EUR', 'GBP', 'CAD', 'AUD', 'INR']
  },
  status: {
    type: String,
    enum: ['Draft', 'Sent', 'Paid', 'Overdue', 'Cancelled', 'Partially Paid'],
    default: 'Draft',
    required: true
  },
  issueDate: {
    type: Date,
    required: true,
    default: Date.now
  },
  dueDate: {
    type: Date,
    required: [true, 'Due date is required'],
    validate: {
      validator: function(v) {
        return v >= this.issueDate;
      },
      message: 'Due date must be after or equal to issue date'
    }
  },
  paidDate: {
    type: Date
  },
  paymentMethod: {
    type: String,
    enum: ['Bank Transfer', 'Credit Card', 'PayPal', 'Check', 'Cash', 'Other']
  },
  paymentTerms: {
    type: String,
    enum: ['Net 15', 'Net 30', 'Net 45', 'Net 60', 'Due on Receipt', 'Custom'],
    default: 'Net 30'
  },
  lineItems: [{
    description: {
      type: String,
      required: true,
      trim: true
    },
    quantity: {
      type: Number,
      required: true,
      min: 0,
      default: 1
    },
    unitPrice: {
      type: Number,
      required: true,
      min: 0
    },
    totalPrice: {
      type: Number,
      required: true,
      min: 0
    },
    category: {
      type: String,
      enum: ['Development', 'Design', 'Consulting', 'Maintenance', 'Hosting', 'Other'],
      default: 'Development'
    }
  }],
  notes: {
    type: String,
    maxlength: [1000, 'Notes cannot exceed 1000 characters']
  },
  paymentInstructions: {
    type: String,
    maxlength: [500, 'Payment instructions cannot exceed 500 characters']
  },
  discounts: [{
    description: String,
    type: {
      type: String,
      enum: ['percentage', 'fixed'],
      required: true
    },
    value: {
      type: Number,
      required: true,
      min: 0
    },
    amount: {
      type: Number,
      required: true,
      min: 0
    }
  }],
  paymentHistory: [{
    amount: {
      type: Number,
      required: true,
      min: 0
    },
    date: {
      type: Date,
      required: true,
      default: Date.now
    },
    method: {
      type: String,
      enum: ['Bank Transfer', 'Credit Card', 'PayPal', 'Check', 'Cash', 'Other']
    },
    reference: String,
    notes: String
  }],
  amountPaid: {
    type: Number,
    default: 0,
    min: 0
  },
  remainingAmount: {
    type: Number,
    default: function() {
      return this.totalAmount;
    }
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  sentDate: Date,
  remindersSent: {
    type: Number,
    default: 0
  },
  lastReminderDate: Date
}, {
  timestamps: true
});

// Indexes for better performance
invoiceSchema.index({ projectId: 1 });
invoiceSchema.index({ clientId: 1 });
invoiceSchema.index({ status: 1 });
invoiceSchema.index({ dueDate: 1 });
invoiceSchema.index({ invoiceNumber: 1 });
invoiceSchema.index({ issueDate: -1 });

// Virtual for days overdue
invoiceSchema.virtual('daysOverdue').get(function() {
  if (this.status === 'Paid' || this.status === 'Cancelled') return 0;
  
  const today = new Date();
  const overdueDays = Math.ceil((today - this.dueDate) / (1000 * 60 * 60 * 24));
  return overdueDays > 0 ? overdueDays : 0;
});

// Virtual for invoice age
invoiceSchema.virtual('ageInDays').get(function() {
  const today = new Date();
  return Math.ceil((today - this.issueDate) / (1000 * 60 * 60 * 24));
});

// Pre-save middleware to calculate totals and update status
invoiceSchema.pre('save', function(next) {
  // Calculate line items total
  const subtotal = this.lineItems.reduce((sum, item) => {
    item.totalPrice = item.quantity * item.unitPrice;
    return sum + item.totalPrice;
  }, 0);
  
  // Apply discounts
  const totalDiscounts = this.discounts.reduce((sum, discount) => {
    if (discount.type === 'percentage') {
      discount.amount = (subtotal * discount.value) / 100;
    } else {
      discount.amount = discount.value;
    }
    return sum + discount.amount;
  }, 0);
  
  // Calculate tax
  this.tax.amount = ((subtotal - totalDiscounts) * this.tax.rate) / 100;
  
  // Calculate total amount
  this.amount = subtotal - totalDiscounts;
  this.totalAmount = this.amount + this.tax.amount;
  
  // Update remaining amount
  this.remainingAmount = this.totalAmount - this.amountPaid;
  
  // Update status based on payment
  if (this.amountPaid >= this.totalAmount && this.status !== 'Paid') {
    this.status = 'Paid';
    this.paidDate = new Date();
  } else if (this.amountPaid > 0 && this.amountPaid < this.totalAmount) {
    this.status = 'Partially Paid';
  } else if (this.daysOverdue > 0 && this.status === 'Sent') {
    this.status = 'Overdue';
  }
  
  next();
});

// Static method to generate invoice number
invoiceSchema.statics.generateInvoiceNumber = async function() {
  const currentYear = new Date().getFullYear();
  const prefix = `INV-${currentYear}-`;
  
  const lastInvoice = await this.findOne({
    invoiceNumber: { $regex: `^${prefix}` }
  }).sort({ invoiceNumber: -1 });
  
  let nextNumber = 1;
  if (lastInvoice) {
    const lastNumber = parseInt(lastInvoice.invoiceNumber.split('-')[2]);
    nextNumber = lastNumber + 1;
  }
  
  return `${prefix}${nextNumber.toString().padStart(4, '0')}`;
};

// Method to add payment
invoiceSchema.methods.addPayment = function(amount, method, reference, notes) {
  this.paymentHistory.push({
    amount: amount,
    date: new Date(),
    method: method,
    reference: reference,
    notes: notes
  });
  
  this.amountPaid += amount;
  this.remainingAmount = this.totalAmount - this.amountPaid;
  
  // Update status
  if (this.amountPaid >= this.totalAmount) {
    this.status = 'Paid';
    this.paidDate = new Date();
  } else if (this.amountPaid > 0) {
    this.status = 'Partially Paid';
  }
  
  return this.save();
};

// Method to mark as sent
invoiceSchema.methods.markAsSent = function() {
  this.status = 'Sent';
  this.sentDate = new Date();
  return this.save();
};

// Method to send reminder
invoiceSchema.methods.sendReminder = function() {
  this.remindersSent += 1;
  this.lastReminderDate = new Date();
  return this.save();
};

// Static method to get overdue invoices
invoiceSchema.statics.getOverdue = function() {
  const today = new Date();
  return this.find({
    dueDate: { $lt: today },
    status: { $in: ['Sent', 'Partially Paid'] }
  }).populate('clientId', 'name email')
    .populate('projectId', 'name')
    .sort({ dueDate: 1 });
};

// Static method to get revenue statistics
invoiceSchema.statics.getRevenueStats = async function(startDate, endDate) {
  const pipeline = [
    {
      $match: {
        issueDate: { $gte: startDate, $lte: endDate },
        status: { $ne: 'Cancelled' }
      }
    },
    {
      $group: {
        _id: null,
        totalInvoiced: { $sum: '$totalAmount' },
        totalPaid: { $sum: '$amountPaid' },
        totalOutstanding: { $sum: '$remainingAmount' },
        invoiceCount: { $sum: 1 },
        paidInvoices: {
          $sum: { $cond: [{ $eq: ['$status', 'Paid'] }, 1, 0] }
        }
      }
    }
  ];
  
  const result = await this.aggregate(pipeline);
  return result[0] || {
    totalInvoiced: 0,
    totalPaid: 0,
    totalOutstanding: 0,
    invoiceCount: 0,
    paidInvoices: 0
  };
};

module.exports = mongoose.model('Invoice', invoiceSchema);
