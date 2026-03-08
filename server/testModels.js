require('dotenv').config();
const { GoogleGenerativeAI } = require('@google/generative-ai');
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

/* 
async function list() {
  const models = await genAI.listModels(); // Method doesn't exist on genAI object directly in some SDK versions, might need rest API. 
}
*/

async function testCurrent() {
  try {
    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
    const result = await model.generateContent("Hello");
    console.log("gemini-1.5-flash works");
  } catch(e) { console.log(e.message); }
  
  try {
    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash-latest' });
    const result = await model.generateContent("Hello");
    console.log("gemini-1.5-flash-latest works");
  } catch(e) { console.log(e.message); }

  try {
    const model = genAI.getGenerativeModel({ model: 'gemini-pro' });
    const result = await model.generateContent("Hello");
    console.log("gemini-pro works");
  } catch(e) { console.log(e.message); }
}

testCurrent();
