const router = require('express').Router();
const Company = require('../models/Company');
const { ensureAuth } = require('../middleware/auth');
const { sendEmail } = require('../services/emailService');

// Get email history
router.get('/', ensureAuth, async (req, res) => {
  try {
    const companies = await Company.find({
      userId: req.user._id,
      status: { $in: ['sent', 'failed'] }
    }).sort({ sentAt: -1 });

    res.json(companies);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Resend a failed email
router.post('/resend/:id', ensureAuth, async (req, res) => {
  try {
    const company = await Company.findOne({
      _id: req.params.id,
      userId: req.user._id
    });

    if (!company) return res.status(404).json({ error: 'Company not found' });
    if (!company.lastEmailBody) return res.status(400).json({ error: 'No previous email to resend' });

    try {
      await sendEmail(
        req.user,
        company.email,
        company.lastEmailSubject || 'Following up',
        company.lastEmailBody
      );

      company.status = 'sent';
      company.sentAt = new Date();
      await company.save();

      res.json({ message: 'Email resent successfully', company });
    } catch (err) {
      company.status = 'failed';
      await company.save();
      res.status(500).json({ error: `Failed to resend: ${err.message}` });
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
