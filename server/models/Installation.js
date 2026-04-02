const mongoose = require('mongoose');

const installationSchema = new mongoose.Schema({
  leadId: { type: mongoose.Schema.Types.ObjectId, ref: 'Lead', required: true },
  scheduleDate: { type: Date },
  status: {
    type: String,
    enum: ['Scheduled', 'In Progress', 'Installed', 'Cancelled', 'Disconnected'],
    default: 'Scheduled'
  },
  cancelReason: { type: String },
  rescheduleReason: { type: String },
  technician: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

installationSchema.pre('save', function() {
  this.updatedAt = Date.now();
});

module.exports = mongoose.model('Installation', installationSchema);
