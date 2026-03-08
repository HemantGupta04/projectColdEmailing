import { useState, useEffect, useRef } from 'react';
import api from '../api/axios';
import toast from 'react-hot-toast';
import {
  Upload, Send, Sparkles, FileText, MessageSquare, Loader2,
  Bot, User, CheckCircle2, ArrowRight, Copy
} from 'lucide-react';

export default function AIAgent() {
  const [step, setStep] = useState(1);
  const [uploading, setUploading] = useState(false);
  const [resumePreview, setResumePreview] = useState('');
  const [messages, setMessages] = useState([]);
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [template, setTemplate] = useState('');
  const [genLoading, setGenLoading] = useState(false);
  const chatEndRef = useRef(null);
  const fileInputRef = useRef(null);

  // Load existing chat history + template
  useEffect(() => {
    loadExistingData();
  }, []);

  const loadExistingData = async () => {
    try {
      const [chatRes, templateRes] = await Promise.all([
        api.get('/api/ai/chat-history'),
        api.get('/api/ai/template')
      ]);
      if (chatRes.data.messages?.length > 0) {
        setMessages(chatRes.data.messages);
        setStep(2);
      }
      if (templateRes.data.template) {
        setTemplate(templateRes.data.template);
      }
    } catch {}
  };

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Step 1: Resume upload
  const handleUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setUploading(true);
    const formData = new FormData();
    formData.append('resume', file);

    try {
      const { data } = await api.post('/api/ai/upload-resume', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setResumePreview(data.resumePreview);
      setMessages(data.chatHistory);
      setStep(2);
      toast.success('Resume uploaded successfully!');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  // Step 2: Chat
  const handleChat = async (e) => {
    e.preventDefault();
    if (!chatInput.trim() || chatLoading) return;

    const userMsg = chatInput.trim();
    setChatInput('');
    setMessages(prev => [...prev, { role: 'user', content: userMsg }]);
    setChatLoading(true);

    try {
      const { data } = await api.post('/api/ai/chat', { message: userMsg });
      setMessages(data.messages);
    } catch (err) {
      toast.error('AI chat failed');
      setMessages(prev => prev.slice(0, -1));
    } finally {
      setChatLoading(false);
    }
  };

  // Step 3: Generate template
  const handleGenerate = async () => {
    setGenLoading(true);
    try {
      const { data } = await api.post('/api/ai/generate-template');
      setTemplate(data.template);
      setStep(3);
      toast.success('Email template generated!');
    } catch (err) {
      toast.error('Template generation failed');
    } finally {
      setGenLoading(false);
    }
  };

  const copyTemplate = () => {
    navigator.clipboard.writeText(template);
    toast.success('Template copied to clipboard');
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-white flex items-center gap-3">
          <div className="p-2 rounded-xl bg-gradient-to-br from-accent-500/20 to-purple-500/20 border border-accent-500/20">
            <Bot size={24} className="text-accent-400" />
          </div>
          AI Email Agent
        </h1>
        <p className="text-dark-400 text-sm mt-2">Upload your resume, chat with AI, and generate personalized cold email templates</p>
      </div>

      {/* Steps indicator */}
      <div className="glass-card p-4">
        <div className="flex items-center gap-2">
          {[
            { n: 1, label: 'Upload Resume', icon: FileText },
            { n: 2, label: 'AI Chat', icon: MessageSquare },
            { n: 3, label: 'Generate Template', icon: Sparkles }
          ].map(({ n, label, icon: Icon }, i) => (
            <div key={n} className="flex items-center gap-2 flex-1">
              <div className={`flex items-center gap-2 px-3 py-2 rounded-xl transition-all duration-300 flex-1
                ${step >= n ? 'bg-accent-500/10 border border-accent-500/20' : 'bg-dark-800/30 border border-dark-700/30'}`}>
                <div className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold
                  ${step > n ? 'bg-emerald-500/20 text-emerald-400' : step === n ? 'bg-accent-500/20 text-accent-400' : 'bg-dark-700 text-dark-400'}`}>
                  {step > n ? <CheckCircle2 size={14} /> : n}
                </div>
                <div className="hidden sm:block">
                  <p className={`text-xs font-medium ${step >= n ? 'text-dark-100' : 'text-dark-400'}`}>{label}</p>
                </div>
              </div>
              {i < 2 && <ArrowRight size={16} className="text-dark-600 flex-shrink-0 hidden sm:block" />}
            </div>
          ))}
        </div>
      </div>

      {/* Step 1: Upload */}
      {step === 1 && (
        <div className="glass-card p-8 text-center animate-fade-in">
          <div className="max-w-md mx-auto">
            <div className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-gradient-to-br from-accent-500/10 to-purple-500/10 border-2 border-dashed border-accent-500/30 flex items-center justify-center">
              <Upload size={32} className="text-accent-400" />
            </div>
            <h2 className="text-xl font-bold text-white mb-2">Upload Your Resume</h2>
            <p className="text-dark-400 text-sm mb-6">Supports PDF and DOCX files (max 10MB)</p>
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.docx"
              className="hidden"
              onChange={handleUpload}
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              className="btn-primary inline-flex items-center gap-2 text-base px-8 py-3"
            >
              {uploading ? <Loader2 size={20} className="animate-spin" /> : <Upload size={20} />}
              {uploading ? 'Parsing resume...' : 'Choose File'}
            </button>
          </div>
        </div>
      )}

      {/* Step 2: Chat */}
      {step >= 2 && (
        <div className="glass-card overflow-hidden animate-fade-in">
          {/* Chat messages */}
          <div className="h-96 overflow-y-auto p-4 space-y-4">
            {messages.map((msg, i) => (
              <div key={i} className={`flex gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : ''} animate-slide-up`}>
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0
                  ${msg.role === 'user' ? 'bg-accent-500/20' : 'bg-purple-500/20'}`}>
                  {msg.role === 'user' ? <User size={16} className="text-accent-400" /> : <Bot size={16} className="text-purple-400" />}
                </div>
                <div className={`max-w-[75%] px-4 py-3 rounded-2xl text-sm leading-relaxed
                  ${msg.role === 'user'
                    ? 'bg-accent-500/10 border border-accent-500/20 text-dark-100 rounded-br-md'
                    : 'bg-dark-800/50 border border-dark-700/30 text-dark-200 rounded-bl-md'
                  }`}
                  style={{ whiteSpace: 'pre-wrap' }}
                >
                  {msg.content}
                </div>
              </div>
            ))}
            {chatLoading && (
              <div className="flex gap-3 animate-fade-in">
                <div className="w-8 h-8 rounded-lg bg-purple-500/20 flex items-center justify-center">
                  <Bot size={16} className="text-purple-400" />
                </div>
                <div className="px-4 py-3 rounded-2xl rounded-bl-md bg-dark-800/50 border border-dark-700/30">
                  <div className="flex gap-1">
                    <div className="w-2 h-2 bg-dark-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                    <div className="w-2 h-2 bg-dark-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                    <div className="w-2 h-2 bg-dark-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                  </div>
                </div>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Chat input */}
          <form onSubmit={handleChat} className="p-4 border-t border-dark-700/50 flex gap-3">
            <input
              value={chatInput}
              onChange={e => setChatInput(e.target.value)}
              placeholder="Type your answer..."
              className="input-field flex-1"
              disabled={chatLoading}
            />
            <button type="submit" disabled={chatLoading || !chatInput.trim()} className="btn-primary px-4">
              <Send size={18} />
            </button>
          </form>

          {/* Generate button */}
          <div className="p-4 border-t border-dark-700/50 bg-dark-800/20">
            <button
              onClick={handleGenerate}
              disabled={genLoading || messages.length < 4}
              className="btn-primary w-full flex items-center justify-center gap-2 py-3"
            >
              {genLoading ? <Loader2 size={18} className="animate-spin" /> : <Sparkles size={18} />}
              {genLoading ? 'Generating template...' : 'Generate Email Template'}
            </button>
            {messages.length < 4 && (
              <p className="text-xs text-dark-500 text-center mt-2">Answer a few more questions before generating</p>
            )}
          </div>
        </div>
      )}

      {/* Step 3: Template preview */}
      {template && (
        <div className="glass-card p-6 animate-slide-up">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <Sparkles size={18} className="text-accent-400" />
              Generated Template
            </h3>
            <button onClick={copyTemplate} className="btn-secondary flex items-center gap-2 text-sm py-2">
              <Copy size={14} /> Copy
            </button>
          </div>
          <div className="bg-dark-800/50 border border-dark-700/30 rounded-xl p-5 text-sm text-dark-200 leading-relaxed whitespace-pre-wrap font-mono">
            {template}
          </div>
          <p className="text-xs text-dark-500 mt-3">
            This template is auto-filled in the Compose panel. Go to Dashboard → select companies → Compose & Send.
          </p>
        </div>
      )}
    </div>
  );
}
