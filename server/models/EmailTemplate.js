const mongoose = require('mongoose');

const emailTemplateSchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true },
  subject: { type: String, required: true },
  body: { type: String, required: true }, // HTML content
  placeholders: [{ type: String }], // e.g., ['clientName', 'amount', 'salesPerson']
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

emailTemplateSchema.pre('save', function() {
  this.updatedAt = Date.now();
});

module.exports = mongoose.model('EmailTemplate', emailTemplateSchema);
