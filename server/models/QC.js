const mongoose = require('mongoose');

const qcSchema = new mongoose.Schema({
  leadId: { type: mongoose.Schema.Types.ObjectId, ref: 'Lead', required: true },
  recording: { type: String }, // Path to audio file
  missingFields: [String],
  note: { type: String },
  status: {
    type: String,
    enum: ['Pending', 'Approved', 'Rejected', 'Missing Info'],
    default: 'Pending'
  },
  verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  aiAnalysis: { type: mongoose.Schema.Types.Mixed }, // Re-added for Replit AI
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

qcSchema.pre('save', function () {
  this.updatedAt = Date.now();
});

module.exports = mongoose.model('QC', qcSchema);
