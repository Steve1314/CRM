const mongoose = require('mongoose');

const emailConfigSchema = new mongoose.Schema({
  host: { type: String, required: true },
  port: { type: Number, required: true },
  secure: { type: Boolean, default: true },
  auth: {
    user: { type: String, required: true },
    pass: { type: String, required: true }
  },
  isDefault: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

emailConfigSchema.pre('save', function() {
  this.updatedAt = Date.now();
});

module.exports = mongoose.model('EmailConfig', emailConfigSchema);
