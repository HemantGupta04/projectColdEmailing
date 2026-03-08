const router = require('express').Router();
const multer = require('multer');
const csv = require('csv-parser');
const fs = require('fs');
const Company = require('../models/Company');
const { ensureAuth } = require('../middleware/auth');

const uploadDir = 'uploads/';
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const upload = multer({ dest: uploadDir });
// List companies (with search)
router.get('/', ensureAuth, async (req, res) => {
  try {
    const { search, status } = req.query;
    const filter = { userId: req.user._id };

    if (search) {
      filter.$or = [
        { companyName: { $regex: search, $options: 'i' } },
        { recruiterName: { $regex: search, $options: 'i' } },
        { role: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } }
      ];
    }

    if (status && status !== 'all') {
      filter.status = status;
    }

    const companies = await Company.find(filter).sort({ createdAt: -1 });
    res.json(companies);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Create company
router.post('/', ensureAuth, async (req, res) => {
  try {
    const company = await Company.create({
      ...req.body,
      userId: req.user._id
    });
    res.status(201).json(company);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update company
router.put('/:id', ensureAuth, async (req, res) => {
  try {
    const company = await Company.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      req.body,
      { new: true }
    );
    if (!company) return res.status(404).json({ error: 'Company not found' });
    res.json(company);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Delete company
router.delete('/:id', ensureAuth, async (req, res) => {
  try {
    await Company.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
    res.json({ message: 'Deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Bulk delete
router.post('/bulk-delete', ensureAuth, async (req, res) => {
  try {
    const { ids } = req.body;
    await Company.deleteMany({ _id: { $in: ids }, userId: req.user._id });
    res.json({ message: `Deleted ${ids.length} companies` });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// CSV import
router.post('/import-csv', ensureAuth, upload.single('file'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });

    const results = [];
    fs.createReadStream(req.file.path)
      .pipe(csv())
      .on('data', (row) => {
        // Map CSV columns flexibly
        results.push({
          userId: req.user._id,
          companyName: row.company || row.companyName || row['Company Name'] || '',
          recruiterName: row.name || row.recruiterName || row['Recruiter Name'] || '',
          email: row.email || row.Email || '',
          role: row.role || row.Role || row.position || '',
          notes: row.notes || row.Notes || ''
        });
      })
      .on('end', async () => {
        // Clean up uploaded file
        fs.unlinkSync(req.file.path);

        // Filter out entries without email
        const valid = results.filter(r => r.email && r.companyName);
        if (valid.length === 0) {
          return res.status(400).json({ error: 'No valid entries found in CSV' });
        }

        const inserted = await Company.insertMany(valid);
        res.json({ message: `Imported ${inserted.length} companies`, companies: inserted });
      })
      .on('error', (err) => {
        fs.unlinkSync(req.file.path);
        res.status(500).json({ error: err.message });
      });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
