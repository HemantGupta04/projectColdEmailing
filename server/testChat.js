require('dotenv').config();

const { chat } = require('./services/aiService');

async function test() {
  try {
    const messages = [
      { role: 'system', content: 'You are helpful.' },
      { role: 'assistant', content: 'Hello! What role are you targeting?' },
      { role: 'user', content: 'Software Engineer' }
    ];
    console.log('Testing chat...');
    const result = await chat(messages);
    console.log('Result:', result);
  } catch (err) {
    console.error('CHAT ERROR:', err);
  }
}

test();
