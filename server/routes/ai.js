const router = require('express').Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const User = require('../models/User');
const ChatHistory = require('../models/ChatHistory');
const EmailTemplate = require('../models/EmailTemplate');
const { ensureAuth } = require('../middleware/auth');
const { parseResume } = require('../services/resumeParser');
const { chat, generateTemplate } = require('../services/aiService');

const uploadDir = 'uploads/';
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const upload = multer({
  dest: uploadDir,
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (ext === '.pdf' || ext === '.docx') {
      cb(null, true);
    } else {
      cb(new Error('Only PDF and DOCX files are allowed'));
    }
  },
  limits: { fileSize: 10 * 1024 * 1024 } // 10 MB
});

// Upload and parse resume
router.post('/upload-resume', ensureAuth, upload.single('resume'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });

    const text = await parseResume(req.file.path, req.file.originalname);

    // Clean up uploaded file
    fs.unlinkSync(req.file.path);

    // Store resume text in user profile
    req.user.profile.resumeText = text;
    await req.user.save();

    // Initialize chat history with system message
    const systemMessage = {
      role: 'system',
      content: `You are a helpful career assistant. The user has uploaded their resume. Here is the extracted text:\n\n${text.substring(0, 3000)}\n\nYour job is to ask the user clarifying questions to help craft a personalized cold email template. Ask one question at a time. Start by asking what roles they are targeting.`
    };

    const assistantGreeting = {
      role: 'assistant',
      content: `Great! I've analyzed your resume. I can see your experience and skills. Let me ask you a few questions to craft the perfect cold email.\n\n**What roles are you primarily targeting?** (e.g., Software Engineer, Product Manager, Data Scientist)`
    };

    let chatHistory = await ChatHistory.findOne({ userId: req.user._id });
    if (chatHistory) {
      chatHistory.messages = [systemMessage, assistantGreeting];
      await chatHistory.save();
    } else {
      chatHistory = await ChatHistory.create({
        userId: req.user._id,
        messages: [systemMessage, assistantGreeting]
      });
    }

    res.json({
      message: 'Resume parsed successfully',
      resumePreview: text.substring(0, 500),
      chatHistory: chatHistory.messages.filter(m => m.role !== 'system')
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Chat with AI
router.post('/chat', ensureAuth, async (req, res) => {
  try {
    const { message } = req.body;
    if (!message) return res.status(400).json({ error: 'Message required' });

    let chatHistory = await ChatHistory.findOne({ userId: req.user._id });
    if (!chatHistory) {
      return res.status(400).json({ error: 'Please upload your resume first' });
    }

    // Add user message
    chatHistory.messages.push({ role: 'user', content: message });

    // Get AI response
    const reply = await chat(chatHistory.messages);
    chatHistory.messages.push({ role: 'assistant', content: reply });
    await chatHistory.save();

    // Check if AI has gathered enough info to parse profile updates
    await updateUserProfile(req.user, chatHistory.messages);

    res.json({
      reply,
      messages: chatHistory.messages.filter(m => m.role !== 'system')
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Generate email template
router.post('/generate-template', ensureAuth, async (req, res) => {
  try {
    // Fetch chat history so the template reflects the conversation
    const chatHistory = await ChatHistory.findOne({ userId: req.user._id });
    // Use only the last 20 messages to avoid exceeding token limits
    const chatMessages = chatHistory ? chatHistory.messages.slice(-20) : [];

    const templateText = await generateTemplate(req.user.profile, chatMessages);

    const template = await EmailTemplate.create({
      userId: req.user._id,
      templateText
    });

    res.json({ template: templateText, templateId: template._id });
  } catch (err) {
    console.error('Generate template error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// Get chat history
router.get('/chat-history', ensureAuth, async (req, res) => {
  try {
    const chatHistory = await ChatHistory.findOne({ userId: req.user._id });
    if (!chatHistory) return res.json({ messages: [] });
    res.json({ messages: chatHistory.messages.filter(m => m.role !== 'system') });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get latest template
router.get('/template', ensureAuth, async (req, res) => {
  try {
    const template = await EmailTemplate.findOne({ userId: req.user._id }).sort({ createdAt: -1 });
    res.json({ template: template ? template.templateText : null });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * Parse AI conversation to extract user preferences and update profile.
 */
async function updateUserProfile(user, messages) {
  const userMessages = messages.filter(m => m.role === 'user').map(m => m.content).join('\n');

  // Simple keyword extraction from user responses
  const targetRolesMatch = userMessages.match(/(?:targeting|looking for|interested in|applying for)\s*[:\-]?\s*(.+)/i);
  if (targetRolesMatch) {
    user.profile.targetRoles = targetRolesMatch[1].split(/[,;&]/).map(s => s.trim()).filter(Boolean);
  }

  const toneMatch = userMessages.match(/(?:tone|style)\s*[:\-]?\s*(formal|friendly|concise|professional|casual)/i);
  if (toneMatch) {
    user.profile.tone = toneMatch[1].toLowerCase();
  }

  const lengthMatch = userMessages.match(/(?:length|short|detailed|brief|paragraph)/i);
  if (lengthMatch) {
    user.profile.emailLength = /short|brief|concise/i.test(lengthMatch[0]) ? 'short' : 'detailed';
  }

  await user.save();
}

module.exports = router;
