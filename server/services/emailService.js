const { google } = require('googleapis');
const nodemailer = require('nodemailer');

/**
 * Create an OAuth2-authenticated Nodemailer transporter for a user.
 */
async function createTransporter(user) {
  const oauth2Client = new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    process.env.GOOGLE_CALLBACK_URL
  );

  oauth2Client.setCredentials({
    access_token: user.accessToken,
    refresh_token: user.refreshToken
  });

  // Refresh the access token if needed
  const { credentials } = await oauth2Client.refreshAccessToken();
  const accessToken = credentials.access_token;

  // Update user's access token in DB if refreshed
  if (accessToken !== user.accessToken) {
    user.accessToken = accessToken;
    await user.save();
  }

  return nodemailer.createTransport({
    service: 'gmail',
    auth: {
      type: 'OAuth2',
      user: user.email,
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      refreshToken: user.refreshToken,
      accessToken
    }
  });
}

/**
 * Convert plain text to HTML: newlines → <br>, URLs → clickable links.
 */
function textToHtml(text) {
  // Escape HTML special characters
  let html = text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  // Convert URLs to clickable links
  html = html.replace(
    /(https?:\/\/[^\s]+)/g,
    '<a href="$1" style="color:#1a73e8;">$1</a>'
  );

  // Convert newlines to <br>
  html = html.replace(/\n/g, '<br>');

  return html;
}

/**
 * Send a single email from the user's Gmail account.
 */
async function sendEmail(user, to, subject, body) {
  const transporter = await createTransporter(user);

  // Convert plain text to HTML if it doesn't already contain HTML tags
  const isHtml = /<[a-z][\s\S]*>/i.test(body);
  const htmlBody = isHtml ? body : textToHtml(body);

  const mailOptions = {
    from: `${user.name} <${user.email}>`,
    to,
    subject,
    html: htmlBody
  };

  const info = await transporter.sendMail(mailOptions);
  return info;
}

module.exports = { sendEmail, createTransporter };
