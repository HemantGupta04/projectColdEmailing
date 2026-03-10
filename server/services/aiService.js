const { GoogleGenerativeAI } = require('@google/generative-ai');
const { tavily } = require('@tavily/core');
const cheerio = require('cheerio');
const axios = require('axios');

// Initialize Gemini
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || process.env.OPENAI_API_KEY || '');
// Initialize Tavily (fallback to empty key to avoid crash on load if missing)
const tvly = tavily({ apiKey: process.env.TAVILY_API_KEY || 'MISSING' });

/**
 * Conversational chat with Gemini.
 */
async function chat(messages) {
  let systemInstruction = '';
  for (const msg of messages) {
    if (msg.role === 'system') {
      systemInstruction += msg.content + '\n';
    }
  }

  const model = genAI.getGenerativeModel({ 
    model: 'gemini-2.0-flash',
    systemInstruction: systemInstruction || undefined
  });

  const history = [];
  for (const msg of messages) {
    if (msg.role === 'system') continue;
    if (history.length === 0 && msg.role === 'assistant') {
      history.push({ role: 'user', parts: [{ text: 'Here is my resume. Please ask me questions.' }] });
    }
    if (msg.role === 'user') {
      history.push({ role: 'user', parts: [{ text: msg.content }] });
    } else if (msg.role === 'assistant') {
      history.push({ role: 'model', parts: [{ text: msg.content }] });
    }
  }

  const lastMessage = history.pop();
  const chatSession = model.startChat({
    history: history,
    generationConfig: { temperature: 0.7, maxOutputTokens: 1024 }
  });

  const result = await chatSession.sendMessage(lastMessage.parts[0].text);
  return result.response.text();
}

/**
 * Generate a generic cold email template from user profile data.
 */
async function generateTemplate(profile, chatMessages) {
  const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });

  // Build chat context from conversation history
  let chatContext = '';
  if (chatMessages && chatMessages.length > 0) {
    const relevantMessages = chatMessages
      .filter(m => m.role !== 'system')
      .map(m => `${m.role === 'user' ? 'USER' : 'ASSISTANT'}: ${m.content}`)
      .join('\n\n');
    chatContext = `\nCHAT CONVERSATION (the user refined their email preferences through this conversation — use the FINAL refined email discussed here as the base):\n${relevantMessages.substring(0, 6000)}\n`;
  }

  const prompt = `You are a professional cold email writer. Based on the candidate's profile AND the chat conversation below, generate a compelling cold email template for job outreach.

CANDIDATE PROFILE:
- Skills: ${(profile.skills || []).join(', ')}
- Target Roles: ${(profile.targetRoles || []).join(', ')}
- Preferred Tone: ${profile.tone || 'professional'}
- Preferred Email Length: ${profile.emailLength || 'short'}
- Key Achievements: ${profile.achievements || 'N/A'}
- Resume Summary: ${(profile.resumeText || '').substring(0, 2000)}
${chatContext}

CRITICAL INSTRUCTIONS:
1. If a chat conversation is provided above, use it as the PRIMARY source. The user refined their email through that conversation — extract the FINAL version of the email they liked and use it as the template. Keep the structure, tone, and content they agreed on.
2. Use these EXACT placeholders (they will be replaced per-company when sending): {{recruiterName}}, {{companyName}}, {{role}}
3. The email MUST sound human, not AI-generated. AVOID: "delve", "leverage", "keen interest", "I am writing to express", "passionate about contributing", "innovative", "cutting-edge". Write like a real person.
4. Keep it CRISP and CONCISE — 2 short paragraphs maximum for the body. Highlight only the top achievements to make the recruiter curious enough to open the resume. Don't list everything.
5. Output as PLAIN TEXT only — NO HTML tags (no <b>, <i>, <br>, <a>, etc.) and NO markdown. Just clean, readable text with proper line breaks between paragraphs. The user will use AI Polish later to add formatting.
6. Preserve any links (resume, portfolio, profiles) from the conversation.
7. Include a clear call to action and professional sign-off.

Return ONLY the email template text, no explanations or subject line.`;

  const result = await model.generateContent({
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    generationConfig: { temperature: 0.7 }
  });
  return result.response.text();
}

/**
 * Simple placeholder replacement fallback.
 */
async function personalizeEmail(template, company) {
  const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });
  const prompt = `You are a professional email personalizer. Take the following cold email template and fine-tune it for the specific company and role below. Make subtle adjustments so it doesn't feel copy-pasted.

TEMPLATE:
${template}

COMPANY: ${company.companyName}
RECRUITER: ${company.recruiterName}
ROLE: ${company.role}

INSTRUCTIONS:
- Replace all placeholders with actual values
- Add a subtle company-specific touch
- Return ONLY the final email text.`;

  const result = await model.generateContent({
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    generationConfig: { temperature: 0.7, maxOutputTokens: 1024 }
  });
  return result.response.text();
}

/**
 * Multi-step Agentic Workflow for ultra-personalized emails.
 * Calls onProgress(message) to emit SSE events to the frontend.
 */
async function agenticPersonalizeEmail(template, company, profile, onProgress) {
  const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });
  
  // Step 1: Research
  onProgress(`🔍 Researching ${company.companyName}...`);
  let companyContext = 'No external context gathered.';
  if (process.env.TAVILY_API_KEY && process.env.TAVILY_API_KEY !== 'MISSING') {
    try {
      const searchRes = await tvly.search(`${company.companyName} ${company.role || 'company'} recent news achievements engineering`);
      const results = searchRes.results.map(r => r.content).join('\n');
      if (results) {
        // Summarize the search
        const contextPrompt = `Summarize these search results into 3 key bullet points about what ${company.companyName} is doing right now (missions, stack, achievements):\n\n${results}`;
        const sumResult = await model.generateContent(contextPrompt);
        companyContext = sumResult.response.text();
      }
    } catch (err) {
      console.log('Tavily search failed:', err.message);
    }
  }

  // Step 2: Matchmaker
  onProgress(`🧠 Analyzing resume fit for "${company.role || 'open position'}"...`);
  const matchPrompt = `You are an expert technical recruiter matching a candidate to a company.
COMPANY SUMMARY: ${companyContext}
ROLE: ${company.role || 'open position'}
CANDIDATE PROFILE: ${(profile.resumeText || '').substring(0, 2000)}

Identify the top 2-3 specific skills or experiences from the candidate's profile that make them a perfect fit for this company and role. Return ONLY a concise bulleted list of the matching points.`;
  const matchResult = await model.generateContent({ contents: [{ role: 'user', parts: [{ text: matchPrompt }] }] });
  const matchingSkills = matchResult.response.text();

  // Step 3: Writer
  onProgress('✍️ Drafting personalized email...');
  const writePrompt = `You are writing a cold email to ${company.recruiterName || 'the Hiring Manager'} at ${company.companyName} for the ${company.role || 'open'} position.
  
BASE TEMPLATE (Keep the general structure/call to action from this):
${template}

COMPANY CONTEXT:
${companyContext}

KEY OVERLAPPING SKILLS TO HIGHLIGHT:
${matchingSkills}

USER PREFERENCES: Tone: ${profile.tone || 'professional'}. Length: ${profile.emailLength || 'short'}.

Instructions:
- Write the email.
- Seamlessly weave 1 specific fact about the company (from CONTEXT) and 1-2 matching skills into the email.
- Do NOT use placeholders. Use the actual names.
- Ensure the tone and length match user preferences.
- Return ONLY the drafted email.`;
  const draftResult = await model.generateContent({ contents: [{ role: 'user', parts: [{ text: writePrompt }] }] });
  const draft = draftResult.response.text();

  // Step 4: Critic
  onProgress('✨ Refining draft (Self-Correction)...');
  const criticPrompt = `Review and refine the following cold email draft. 
DRAFT:
${draft}

INSTRUCTIONS:
- Ensure it sounds highly personalized and human, NOT like generic AI output (remove words like "delve", "testament", "innovative landscape").
- Ensure it flows naturally to the call to action.
- If it's too long, concisely tighten it.
- Return ONLY the final polished email text, ready to be sent.`;
  const finalResult = await model.generateContent({ contents: [{ role: 'user', parts: [{ text: criticPrompt }] }] });
  
  onProgress('✅ Custom email ready!');
  return finalResult.response.text();
}

/**
 * Polish a rough email draft: fix grammar, punctuation, spacing,
 * and frame it as sent on behalf of the given company.
 */
async function polishEmail(subject, body) {
  const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });

  const prompt = `You are an expert cold email formatter and copywriter. The user is writing a cold email for job outreach. Your job is to polish, restructure, and finalize the email so it reads professionally.

IMPORTANT: The email will be sent to MULTIPLE companies. You MUST keep these exact placeholders in the output — they will be replaced with real values later:
- {{companyName}} — for the company name
- {{role}} — for the job role/position
- {{recruiterName}} — for the recruiter/HR name (use in greeting if present in the draft)

INPUTS:
- Subject Line: ${subject}
- Email Body (rough draft): ${body}

INSTRUCTIONS:
1. Use {{companyName}} wherever the company name should appear (in subject, greeting, body, etc.). Use {{role}} wherever the role/position should appear. Use {{recruiterName}} for the greeting if appropriate. Do NOT hardcode any specific company name or role — always use placeholders.
2. Refine the subject line to be concise, compelling, and professional. Keep it under 60 characters if possible. MUST include {{companyName}} in the subject. The subject line MUST be plain text only — absolutely NO HTML tags like <b>, <i>, etc. in the subject.
3. Fix all spelling, grammar, and punctuation errors. Ensure proper capitalization, proper paragraph spacing, salutation, and sign-off.
4. Maintain a professional yet approachable tone. Ensure the email flows logically: hook → context → value proposition → call to action. Remove filler words, redundancy, and verbose language.
5. Keep paragraphs to 2-3 sentences max. Include a clear, specific call to action. End with a professional sign-off.
6. Preserve any links (resume, portfolio, profiles) from the original draft. Do not remove them.
7. Output as HTML-ready text. Use <b> tags to bold important terms like key skills, achievements, company name, job title, and notable credentials (e.g., ICPC Regionalist, SIH Winner). Use <i> tags sparingly for emphasis where natural. Use <br><br> between paragraphs for spacing. Put each link on its own line. Do NOT use markdown formatting (no **, no ##, no backticks) — use HTML tags only.
8. SOUND HUMAN, NOT AI. This is critical. Write like a real person would — use natural, conversational language. AVOID these AI giveaway words/phrases: "delve", "leverage", "synergy", "innovative", "cutting-edge", "I am writing to express", "I would like to take this opportunity", "I am reaching out", "testament", "keen interest", "eager", "passionate about contributing". Instead use simple, direct language like a real person. Vary sentence lengths — short punchy sentences mixed with longer ones.

OUTPUT FORMAT:
Return the result in this exact format and nothing else:

Subject: <polished subject line with {{companyName}}>

<polished email body with {{companyName}} and {{role}} placeholders>`;

  const result = await model.generateContent({
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    generationConfig: { temperature: 0.7 }
  });
  const text = result.response.text();
  console.log('--- POLISH RAW RESPONSE ---');
  console.log(text);
  console.log('--- END POLISH RESPONSE ---');
  return text;
}

module.exports = { chat, generateTemplate, personalizeEmail, agenticPersonalizeEmail, polishEmail };
