const router = require('express').Router();
const passport = require('passport');

// Initiate Google OAuth
router.get('/google', passport.authenticate('google', {
  scope: [
    'profile',
    'email',
    'https://mail.google.com/'
  ],
  accessType: 'offline',
  prompt: 'consent'
}));

// Google OAuth callback
router.get('/google/callback',
  passport.authenticate('google', { failureRedirect: `${process.env.CLIENT_URL}/login` }),
  (req, res) => {
    res.redirect(`${process.env.CLIENT_URL}/dashboard`);
  }
);

// Get current user
router.get('/me', (req, res) => {
  if (req.isAuthenticated()) {
    const { _id, name, email, profile } = req.user;
    return res.json({ user: { _id, name, email, profile } });
  }
  res.status(401).json({ user: null });
});

// Logout
router.get('/logout', (req, res) => {
  req.logout((err) => {
    if (err) return res.status(500).json({ error: 'Logout failed' });
    req.session.destroy();
    res.json({ message: 'Logged out' });
  });
});

module.exports = router;
