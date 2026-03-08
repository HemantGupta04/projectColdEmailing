const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  googleId: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  email: { type: String, required: true },
  accessToken: { type: String },
  refreshToken: { type: String },
  profile: {
    skills: [String],
    targetRoles: [String],
    tone: { type: String, default: 'professional' },
    resumeText: { type: String, default: '' },
    achievements: { type: String, default: '' },
    emailLength: { type: String, default: 'short' }
  }
}, { timestamps: true });

module.exports = mongoose.model('User', userSchema);
