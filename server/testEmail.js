require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User');
const { sendEmail } = require('./services/emailService');

async function test() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    const user = await User.findOne();
    if (!user) {
      console.log('No user found in DB');
      process.exit();
    }
    console.log('Testing email send for user:', user.email);
    console.log('Has access token:', !!user.accessToken);
    console.log('Has refresh token:', !!user.refreshToken);

    const info = await sendEmail(user, user.email, 'Test Subject from ColdReach', '<h1>It works!</h1>');
    console.log('Success - Message sent:', info.messageId);
  } catch (err) {
    console.error('EMAIL ERROR:', err);
  }
  process.exit();
}

test();
