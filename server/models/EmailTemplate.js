const mongoose = require('mongoose');

const emailTemplateSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  templateText: { type: String, required: true },
  createdAt: { type: Date, default: Date.now }
});

emailTemplateSchema.index({ userId: 1 });

module.exports = mongoose.model('EmailTemplate', emailTemplateSchema);
