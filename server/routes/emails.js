const router = require('express').Router();
const Company = require('../models/Company');
const EmailTemplate = require('../models/EmailTemplate');
const { ensureAuth } = require('../middleware/auth');
const { sendEmail } = require('../services/emailService');
const { personalizeEmail, agenticPersonalizeEmail, polishEmail } = require('../services/aiService');

// Send emails to selected companies (Legacy blocking method)
router.post('/send', ensureAuth, async (req, res) => {
  try {
    const { companyIds, subject, template, personalize } = req.body;
    if (!companyIds || companyIds.length === 0) return res.status(400).json({ error: 'No companies selected' });

    const companies = await Company.find({ _id: { $in: companyIds }, userId: req.user._id });
    if (companies.length === 0) return res.status(404).json({ error: 'No companies found' });

    const results = [];
    for (const company of companies) {
      try {
        let emailBody = template;
        if (personalize) {
          emailBody = await personalizeEmail(template, company);
        } else {
          emailBody = template
            .replace(/\{\{recruiterName\}\}/g, company.recruiterName || 'Hiring Manager')
            .replace(/\{\{companyName\}\}/g, company.companyName)
            .replace(/\{\{role\}\}/g, company.role || 'the open position');
        }

        const emailSubject = subject
          .replace(/\{\{companyName\}\}/g, company.companyName)
          .replace(/\{\{role\}\}/g, company.role || 'Open Position');

        await sendEmail(req.user, company.email, emailSubject, emailBody);

        company.status = 'sent';
        company.sentAt = new Date();
        company.lastEmailSubject = emailSubject;
        company.lastEmailBody = emailBody;
        await company.save();

        results.push({ companyId: company._id, status: 'sent' });
      } catch (err) {
        company.status = 'failed';
        await company.save();
        results.push({ companyId: company._id, status: 'failed', error: err.message });
      }
    }
    res.json({ results, total: companies.length, sent: results.filter(r => r.status === 'sent').length });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Send emails with Agentic AI and SSE streaming for real-time progress
router.post('/send-stream', ensureAuth, async (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');

  const sendEvent = (event, data) => {
    res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  };

  try {
    const { companyIds, subject, template, personalize } = req.body;
    if (!companyIds || companyIds.length === 0) {
      sendEvent('error', { message: 'No companies selected' });
      return res.end();
    }

    const companies = await Company.find({ _id: { $in: companyIds }, userId: req.user._id });
    if (companies.length === 0) {
      sendEvent('error', { message: 'No companies found' });
      return res.end();
    }

    sendEvent('start', { total: companies.length });

    const results = [];
    let sentCount = 0;

    for (const company of companies) {
      try {
        let emailBody = template;
        
        if (personalize) {
          // Use our new Agentic Pipeline with progress callbacks
          emailBody = await agenticPersonalizeEmail(template, company, req.user.profile, (msg) => {
            sendEvent('progress', { companyId: company._id, message: msg });
          });
        } else {
          emailBody = template
            .replace(/\{\{recruiterName\}\}/g, company.recruiterName || 'Hiring Manager')
            .replace(/\{\{companyName\}\}/g, company.companyName)
            .replace(/\{\{role\}\}/g, company.role || 'the open position');
        }

        const emailSubject = subject
          .replace(/\{\{companyName\}\}/g, company.companyName)
          .replace(/\{\{role\}\}/g, company.role || 'Open Position');

        sendEvent('progress', { companyId: company._id, message: '🚀 Dispatching email to SMTP server...' });
        await sendEmail(req.user, company.email, emailSubject, emailBody);

        company.status = 'sent';
        company.sentAt = new Date();
        company.lastEmailSubject = emailSubject;
        company.lastEmailBody = emailBody;
        await company.save();

        sentCount++;
        results.push({ companyId: company._id, status: 'sent' });
        sendEvent('company_done', { companyId: company._id, success: true });
      } catch (err) {
        company.status = 'failed';
        await company.save();
        results.push({ companyId: company._id, status: 'failed', error: err.message });
        sendEvent('company_done', { companyId: company._id, success: false, error: err.message });
      }
    }

    sendEvent('done', { results, total: companies.length, sent: sentCount });
    res.end();
  } catch (err) {
    sendEvent('error', { message: err.message });
    res.end();
  }
});

// Polish a rough email draft using AI
router.post('/polish', ensureAuth, async (req, res) => {
  try {
    const { subject, body } = req.body;
    if (!subject || !body) return res.status(400).json({ error: 'Subject and body are required' });

    const polished = await polishEmail(subject, body);

    // Parse the response: "Subject: ...\n\n<body>"
    const lines = polished.split('\n');
    let polishedSubject = subject;
    let polishedBody = polished;

    const subjectLineIdx = lines.findIndex(l => l.toLowerCase().startsWith('subject:'));
    if (subjectLineIdx !== -1) {
      polishedSubject = lines[subjectLineIdx].replace(/^subject:\s*/i, '').trim();
      // Strip any HTML tags from subject — email subjects are plain text only
      polishedSubject = polishedSubject.replace(/<[^>]*>/g, '');
      // Body is everything after the subject line (skip blank lines right after)
      const bodyLines = lines.slice(subjectLineIdx + 1);
      const firstNonEmpty = bodyLines.findIndex(l => l.trim() !== '');
      polishedBody = bodyLines.slice(firstNonEmpty !== -1 ? firstNonEmpty : 0).join('\n').trim();
    }

    res.json({ polishedSubject, polishedBody });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
