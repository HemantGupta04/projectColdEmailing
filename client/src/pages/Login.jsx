import { useAuth } from '../context/AuthContext';
import { Navigate } from 'react-router-dom';
import { Mail, Sparkles, Shield, Zap } from 'lucide-react';
import { FaGoogle } from 'react-icons/fa';

export default function Login() {
  const { user, login, loading } = useAuth();

  if (loading) return null;
  if (user) return <Navigate to="/dashboard" replace />;

  return (
    <div className="min-h-screen bg-dark-950 flex">
      {/* Left — Hero */}
      <div className="hidden lg:flex flex-1 relative overflow-hidden items-center justify-center">
        {/* Background gradient blobs */}
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-accent-500/10 rounded-full blur-3xl animate-pulse-slow" />
        <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-purple-500/10 rounded-full blur-3xl animate-pulse-slow" style={{ animationDelay: '1.5s' }} />

        <div className="relative z-10 max-w-lg px-12">
          <div className="flex items-center gap-3 mb-8">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-accent-500 to-accent-700 flex items-center justify-center shadow-2xl shadow-accent-500/30">
              <Mail size={28} className="text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-bold bg-gradient-to-r from-white to-dark-200 bg-clip-text text-transparent">
                ColdReach
              </h1>
              <p className="text-xs text-dark-400 uppercase tracking-widest">AI Email Platform</p>
            </div>
          </div>

          <h2 className="text-4xl font-bold text-white leading-tight mb-6">
            Land your dream job with{' '}
            <span className="bg-gradient-to-r from-accent-400 to-purple-400 bg-clip-text text-transparent">
              AI-powered
            </span>{' '}
            cold emails
          </h2>

          <p className="text-dark-300 text-lg mb-10 leading-relaxed">
            Upload your resume, let AI craft personalized emails, and send to hundreds of recruiters — all from your own Gmail account.
          </p>

          <div className="space-y-4">
            {[
              { icon: Sparkles, title: 'AI Personalization', desc: 'GPT-4o crafts unique emails for each company' },
              { icon: Shield, title: 'Your Gmail, Your Brand', desc: 'Emails sent directly from your Google account' },
              { icon: Zap, title: 'Bulk Send', desc: 'Reach hundreds of recruiters with one click' },
            ].map(({ icon: Icon, title, desc }) => (
              <div key={title} className="flex items-start gap-4 p-4 rounded-xl bg-dark-800/30 border border-dark-700/30">
                <div className="p-2 rounded-lg bg-accent-500/10">
                  <Icon size={20} className="text-accent-400" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-white">{title}</h3>
                  <p className="text-xs text-dark-400 mt-0.5">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right — Login form */}
      <div className="flex-1 lg:max-w-xl flex items-center justify-center px-6">
        <div className="w-full max-w-md">
          {/* Mobile logo */}
          <div className="lg:hidden flex items-center gap-3 justify-center mb-10">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-accent-500 to-accent-700 flex items-center justify-center shadow-lg shadow-accent-500/20">
              <Mail size={24} className="text-white" />
            </div>
            <h1 className="text-2xl font-bold bg-gradient-to-r from-white to-dark-200 bg-clip-text text-transparent">
              ColdReach
            </h1>
          </div>

          <div className="glass-card p-8">
            <h2 className="text-2xl font-bold text-white mb-2">Welcome back</h2>
            <p className="text-dark-400 mb-8">Sign in with your Google account to get started</p>

            <button
              onClick={login}
              className="w-full flex items-center justify-center gap-3 bg-white text-gray-800 px-6 py-3.5 rounded-xl font-semibold
                         transition-all duration-300 hover:bg-gray-100 hover:shadow-xl hover:shadow-white/10 active:scale-[0.98]"
            >
              <FaGoogle className="text-lg" />
              Sign in with Google
            </button>

            <div className="mt-6 flex items-center gap-3">
              <div className="flex-1 h-px bg-dark-700" />
              <span className="text-xs text-dark-500">Secured by Google OAuth2</span>
              <div className="flex-1 h-px bg-dark-700" />
            </div>

            <p className="text-xs text-dark-500 text-center mt-6 leading-relaxed">
              By signing in, you allow ColdReach to send emails on your behalf via your Gmail account. We never store your password.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
