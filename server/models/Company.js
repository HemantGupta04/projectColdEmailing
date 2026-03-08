const mongoose = require('mongoose');

const companySchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  companyName: { type: String, required: true },
  recruiterName: { type: String, default: '' },
  email: { type: String, required: true },
  role: { type: String, default: '' },
  notes: { type: String, default: '' },
  status: { type: String, enum: ['pending', 'sent', 'failed'], default: 'pending' },
  sentAt: { type: Date, default: null },
  lastEmailSubject: { type: String, default: '' },
  lastEmailBody: { type: String, default: '' }
}, { timestamps: true });

companySchema.index({ userId: 1 });
companySchema.index({ companyName: 'text', recruiterName: 'text', role: 'text' });

module.exports = mongoose.model('Company', companySchema);
