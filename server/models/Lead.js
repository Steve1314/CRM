const mongoose = require('mongoose');

const leadSchema = new mongoose.Schema({
  name: { type: String, required: true },
  phone: { type: String, required: true },
  email: { type: String },
  source: { type: String },
  companyName: { type: String },
  company: { type: String },
  address: { type: String },
  city: { type: String },
  state: { type: String },
  zipCode: { type: String },
  website: { type: String },
  title: { type: String },
  industry: { type: String },
  service: { type: String },
  reason: { type: String },
  type: { type: String },
  comments: { type: String },
  assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  status: {
    type: String,
    enum: ['New', 'Contacted', 'Follow-up', 'Interested', 'Not Interested', 'Converted', 'QC Pending', 'QC Approved', 'QC Rejected', 'Processing', 'Processed', 'Installation Scheduled', 'Installed', 'Retention', 'Cancelled', 'Disconnected', 'Missing Info'],
    default: 'New'
  },
  stage: {
    type: String,
    enum: ['Sales', 'Support', 'Processing', 'Installation', 'Retention'],
    default: 'Sales'
  },
  isLocked: { type: Boolean, default: false },
  lockedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  lockUntil: { type: Date },
  recording: { type: String }, // Keep for legacy/backward compatibility 
  recordings: [{
    url: { type: String, required: true },
    filename: { type: String },
    uploadedAt: { type: Date, default: Date.now },
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
  }],
  documents: [{
    url: { type: String, required: true },
    filename: { type: String },
    uploadedAt: { type: Date, default: Date.now },
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
  }],
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

leadSchema.pre('save', function() {
  this.updatedAt = Date.now();
});

module.exports = mongoose.model('Lead', leadSchema);
