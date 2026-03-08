const mongoose = require('mongoose');

const chatHistorySchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  messages: [{
    role: { type: String, enum: ['system', 'user', 'assistant'], required: true },
    content: { type: String, required: true }
  }],
  createdAt: { type: Date, default: Date.now }
});

chatHistorySchema.index({ userId: 1 });

module.exports = mongoose.model('ChatHistory', chatHistorySchema);
