const mongoose = require('mongoose');

const reminderSchema = new mongoose.Schema({
  leadId: { type: mongoose.Schema.Types.ObjectId, ref: 'Lead', required: true },
  supportId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  scheduledTime: { type: Date, required: true },
  templateId: { type: mongoose.Schema.Types.ObjectId, ref: 'EmailTemplate', required: true },
  fromEmail: { type: String, required: true }, // The email address to send from
  status: { type: String, enum: ['Pending', 'Sent', 'Failed'], default: 'Pending' },
  errorMessage: { type: String },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

reminderSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

module.exports = mongoose.model('Reminder', reminderSchema);
