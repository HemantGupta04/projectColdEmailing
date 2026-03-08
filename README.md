# 🚀 Auto Cold Emailing Platform

An automated cold emailing platform where you simply add the company name, role, and recruiter details — then either write your own email template or use the **AI chatbot** to craft one. The platform polishes your emails into professional, human-readable English and sends them directly from your Gmail account.

## ✨ Features

- **Company Dashboard** — Add, edit, and manage target companies with recruiter details, roles, and email addresses. Import in bulk via CSV.
- **AI Chatbot** — Upload your resume and chat with an AI assistant that asks you questions to generate a personalized cold email template.
- **AI Polish** — Write a rough subject + body, hit ✨ AI Polish, and get a professionally formatted, human-sounding email with proper grammar, punctuation, and spacing.
- **Multi-Company Send** — Select multiple companies, compose once with `{{companyName}}`, `{{role}}`, and `{{recruiterName}}` placeholders, and send personalized emails to all of them at once.
- **Agentic AI Pipeline** — An advanced mode that researches each company, analyzes your resume fit, drafts a hyper-personalized email, and self-corrects it — all with real-time SSE progress updates.
- **Gmail OAuth Integration** — Sends emails directly from your Google account using OAuth2.
- **Email History** — Track sent emails, statuses, and timestamps.

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React, Vite, TailwindCSS |
| Backend | Node.js, Express |
| Database | MongoDB Atlas |
| AI | Google Gemini (gemini-2.5-flash) |
| Search | Tavily API (for company research) |
| Auth | Google OAuth 2.0, Passport.js |
| Email | Nodemailer + Gmail OAuth2 |

## 📦 Getting Started

### Prerequisites
- Node.js v18+
- MongoDB Atlas account (or local MongoDB)
- Google Cloud Console project with OAuth credentials
- Google Gemini API key

### 1. Clone the repo
```bash
git clone https://github.com/HemantGupta04/projectColdEmailing.git
cd projectColdEmailing
```

### 2. Setup Server
```bash
cd server
npm install
```

Create a `.env` file in `/server`:
```env
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret
GOOGLE_CALLBACK_URL=http://localhost:5000/auth/google/callback
MONGODB_URI=your_mongodb_connection_string
SESSION_SECRET=your_session_secret
PORT=5000
CLIENT_URL=http://localhost:5173
GEMINI_API_KEY=your_gemini_api_key
TAVILY_API_KEY=your_tavily_api_key
```

### 3. Setup Client
```bash
cd ../client
npm install
```

### 4. Run the app
```bash
# Terminal 1 — Server
cd server
npm run dev

# Terminal 2 — Client
cd client
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

## 📸 How It Works

1. **Login** with Google OAuth
2. **Upload your resume** in the AI Agent tab → chat with the AI to generate an email template
3. **Add companies** to your dashboard (manually or via CSV)
4. **Select companies** → click **Compose & Send**
5. **Write or paste** your email subject + body → click **✨ AI Polish** to refine it
6. **Send** — each company gets a personalized email with their name, role, and recruiter

## 📄 License

MIT
