require('dotenv').config();
const { tavily } = require('@tavily/core');
const client = tavily({ apiKey: process.env.TAVILY_API_KEY });

async function test() {
  const res = await client.search("Vercel recent news");
  console.log(res);
}
test();
