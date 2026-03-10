import { useState, useEffect, useCallback } from 'react';
import api from '../api/axios';
import toast from 'react-hot-toast';
import {
  Plus, Search, Upload, Trash2, Edit3, Send, X, Check,
  ChevronDown, Filter, Users, Mail, AlertCircle, Loader2, Sparkles
} from 'lucide-react';

export default function Dashboard() {
  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selected, setSelected] = useState(new Set());
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingCompany, setEditingCompany] = useState(null);
  const [showCompose, setShowCompose] = useState(false);

  const fetchCompanies = useCallback(async () => {
    try {
      setLoading(true);
      const params = {};
      if (search) params.search = search;
      if (statusFilter !== 'all') params.status = statusFilter;
      const { data } = await api.get('/api/companies', { params });
      setCompanies(data);
    } catch (err) {
      toast.error('Failed to load companies');
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter]);

  useEffect(() => {
    const timer = setTimeout(fetchCompanies, 300);
    return () => clearTimeout(timer);
  }, [fetchCompanies]);

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this company?')) return;
    try {
      await api.delete(`/api/companies/${id}`);
      toast.success('Company deleted');
      fetchCompanies();
      selected.delete(id);
      setSelected(new Set(selected));
    } catch { toast.error('Delete failed'); }
  };

  const handleBulkDelete = async () => {
    if (!window.confirm(`Delete ${selected.size} companies?`)) return;
    try {
      await api.post('/api/companies/bulk-delete', { ids: Array.from(selected) });
      toast.success(`Deleted ${selected.size} companies`);
      setSelected(new Set());
      fetchCompanies();
    } catch { toast.error('Bulk delete failed'); }
  };

  const handleCSVUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const formData = new FormData();
    formData.append('file', file);
    try {
      const { data } = await api.post('/api/companies/import-csv', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      toast.success(data.message);
      fetchCompanies();
    } catch (err) {
      toast.error(err.response?.data?.error || 'CSV import failed');
    }
    e.target.value = '';
  };

  const toggleSelectAll = () => {
    if (selected.size === companies.length) {
      setSelected(new Set());
    } else {
      setSelected(new Set(companies.map(c => c._id)));
    }
  };

  const toggleSelect = (id) => {
    const next = new Set(selected);
    next.has(id) ? next.delete(id) : next.add(id);
    setSelected(next);
  };

  const statusBadge = (status) => {
    const map = { sent: 'badge-sent', pending: 'badge-pending', failed: 'badge-failed' };
    return <span className={map[status] || 'badge-pending'}>{status}</span>;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Company Dashboard</h1>
          <p className="text-dark-400 text-sm mt-1">{companies.length} companies • {selected.size} selected</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <label className="btn-secondary cursor-pointer flex items-center gap-2 text-sm">
            <Upload size={16} /> Import CSV
            <input type="file" accept=".csv" className="hidden" onChange={handleCSVUpload} />
          </label>
          <button onClick={() => setShowAddModal(true)} className="btn-primary flex items-center gap-2 text-sm">
            <Plus size={16} /> Add Company
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="glass-card p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-dark-400" />
          <input
            type="text"
            placeholder="Search companies, names, roles..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="input-field pl-10"
          />
        </div>
        <div className="relative">
          <Filter size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-dark-400" />
          <select
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
            className="input-field pl-9 pr-8 appearance-none cursor-pointer min-w-[140px]"
          >
            <option value="all">All Status</option>
            <option value="pending">Pending</option>
            <option value="sent">Sent</option>
            <option value="failed">Failed</option>
          </select>
          <ChevronDown size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-dark-400 pointer-events-none" />
        </div>
      </div>

      {/* Bulk actions */}
      {selected.size > 0 && (
        <div className="glass-card p-3 flex items-center justify-between animate-slide-up">
          <span className="text-sm text-dark-300">{selected.size} selected</span>
          <div className="flex items-center gap-2">
            <button onClick={() => setShowCompose(true)} className="btn-primary flex items-center gap-2 text-sm py-2">
              <Send size={14} /> Compose & Send
            </button>
            <button onClick={handleBulkDelete} className="btn-danger flex items-center gap-2 text-sm py-2">
              <Trash2 size={14} /> Delete
            </button>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="glass-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-dark-700/50 text-dark-400 text-xs uppercase tracking-wider">
                <th className="p-4 text-left w-10">
                  <input
                    type="checkbox"
                    checked={companies.length > 0 && selected.size === companies.length}
                    onChange={toggleSelectAll}
                    className="rounded border-dark-500 bg-dark-700 text-accent-500 focus:ring-accent-500/40"
                  />
                </th>
                <th className="p-4 text-left">Company</th>
                <th className="p-4 text-left hidden md:table-cell">Contact</th>
                <th className="p-4 text-left hidden sm:table-cell">Role</th>
                <th className="p-4 text-left hidden lg:table-cell">Email</th>
                <th className="p-4 text-left">Status</th>
                <th className="p-4 text-left w-24">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i} className="border-b border-dark-800/50">
                    {Array.from({ length: 7 }).map((_, j) => (
                      <td key={j} className="p-4"><div className="skeleton h-4 w-24" /></td>
                    ))}
                  </tr>
                ))
              ) : companies.length === 0 ? (
                <tr>
                  <td colSpan="7" className="p-12 text-center">
                    <Users size={40} className="mx-auto text-dark-600 mb-3" />
                    <p className="text-dark-400 font-medium">No companies yet</p>
                    <p className="text-dark-500 text-xs mt-1">Add companies manually or import via CSV</p>
                  </td>
                </tr>
              ) : (
                companies.map(c => (
                  <tr key={c._id} className="border-b border-dark-800/50 hover:bg-dark-800/30 transition-colors">
                    <td className="p-4">
                      <input
                        type="checkbox"
                        checked={selected.has(c._id)}
                        onChange={() => toggleSelect(c._id)}
                        className="rounded border-dark-500 bg-dark-700 text-accent-500 focus:ring-accent-500/40"
                      />
                    </td>
                    <td className="p-4 font-medium text-dark-100">{c.companyName}</td>
                    <td className="p-4 text-dark-300 hidden md:table-cell">{c.recruiterName || '—'}</td>
                    <td className="p-4 text-dark-300 hidden sm:table-cell">{c.role || '—'}</td>
                    <td className="p-4 text-dark-400 hidden lg:table-cell text-xs">{c.email}</td>
                    <td className="p-4">{statusBadge(c.status)}</td>
                    <td className="p-4">
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => setEditingCompany(c)}
                          className="btn-ghost p-1.5"
                          title="Edit"
                        >
                          <Edit3 size={14} />
                        </button>
                        <button
                          onClick={() => handleDelete(c._id)}
                          className="btn-ghost p-1.5 hover:text-red-400"
                          title="Delete"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Modal */}
      {(showAddModal || editingCompany) && (
        <CompanyModal
          company={editingCompany}
          onClose={() => { setShowAddModal(false); setEditingCompany(null); }}
          onSave={() => { setShowAddModal(false); setEditingCompany(null); fetchCompanies(); }}
        />
      )}

      {/* Compose & Send Panel */}
      {showCompose && (
        <ComposePanel
          selectedIds={Array.from(selected)}
          companies={companies.filter(c => selected.has(c._id))}
          onClose={() => setShowCompose(false)}
          onSent={() => { setShowCompose(false); setSelected(new Set()); fetchCompanies(); }}
        />
      )}
    </div>
  );
}

/* ─── Company Modal ─── */
function CompanyModal({ company, onClose, onSave }) {
  const [form, setForm] = useState({
    companyName: company?.companyName || '',
    recruiterName: company?.recruiterName || '',
    email: company?.email || '',
    role: company?.role || '',
    notes: company?.notes || ''
  });
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (company) {
        await api.put(`/api/companies/${company._id}`, form);
        toast.success('Company updated');
      } else {
        await api.post('/api/companies', form);
        toast.success('Company added');
      }
      onSave();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
      <div className="glass-card w-full max-w-lg p-6 animate-slide-up">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-bold text-white">{company ? 'Edit Company' : 'Add Company'}</h2>
          <button onClick={onClose} className="btn-ghost p-1"><X size={20} /></button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-dark-300 mb-1.5">Company Name *</label>
            <input required value={form.companyName} onChange={e => setForm({ ...form, companyName: e.target.value })} className="input-field" placeholder="e.g. Google" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-dark-300 mb-1.5">Recruiter / HR Name</label>
              <input value={form.recruiterName} onChange={e => setForm({ ...form, recruiterName: e.target.value })} className="input-field" placeholder="e.g. Jane Smith" />
            </div>
            <div>
              <label className="block text-xs font-medium text-dark-300 mb-1.5">Email *</label>
              <input required type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} className="input-field" placeholder="hr@company.com" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-dark-300 mb-1.5">Role / Position</label>
            <input value={form.role} onChange={e => setForm({ ...form, role: e.target.value })} className="input-field" placeholder="e.g. Software Engineer" />
          </div>
          <div>
            <label className="block text-xs font-medium text-dark-300 mb-1.5">Notes</label>
            <textarea value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} className="input-field h-20 resize-none" placeholder="Any additional notes..." />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary text-sm">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary text-sm flex items-center gap-2">
              {saving ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />}
              {company ? 'Update' : 'Add'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ─── Compose & Send Panel ─── */
function ComposePanel({ selectedIds, companies, onClose, onSent }) {
  const [subject, setSubject] = useState('Application for {{role}} position at {{companyName}}');
  const [template, setTemplate] = useState('');
  const [personalize, setPersonalize] = useState(false);
  const [sending, setSending] = useState(false);
  const [polishing, setPolishing] = useState(false);
  const [progress, setProgress] = useState({ sent: 0, total: 0 });
  const [results, setResults] = useState(null);
  const [statusMessage, setStatusMessage] = useState('');

  // Auto-load latest template
  useEffect(() => {
    api.get('/api/ai/template')
      .then(({ data }) => { if (data.template) setTemplate(data.template); })
      .catch(() => {});
  }, []);

  const handlePolish = async () => {
    if (!subject.trim() || !template.trim()) {
      toast.error('Please enter both subject and body before polishing');
      return;
    }
    setPolishing(true);
    try {
      const { data } = await api.post('/api/emails/polish', {
        subject,
        body: template
      });
      setSubject(data.polishedSubject);
      setTemplate(data.polishedBody);
      toast.success('Email polished!');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Polish failed');
    } finally {
      setPolishing(false);
    }
  };

  const handleSend = async () => {
    setSending(true);
    setProgress({ sent: 0, total: selectedIds.length });
    setStatusMessage('Initializing...');
    try {
      const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000';
      const response = await fetch(`${apiUrl}/api/emails/send-stream`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ companyIds: selectedIds, subject, template, personalize })
      });

      if (!response.ok) throw new Error('Send failed');

      const reader = response.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let doneReading = false;
      let buffer = '';
      let currentSent = 0;

      while (!doneReading) {
        const { value, done } = await reader.read();
        if (done) break;
        
        buffer += decoder.decode(value, { stream: true });
        const blocks = buffer.split('\n\n');
        buffer = blocks.pop() || ''; // Keep incomplete block in buffer

        for (const block of blocks) {
          const lines = block.split('\n');
          let currentEvent = null;
          let currentData = '';
          
          for (const line of lines) {
            if (line.startsWith('event: ')) currentEvent = line.substring(7).trim();
            else if (line.startsWith('data: ')) currentData = line.substring(6).trim();
          }

          if (currentEvent && currentData) {
            try {
              const data = JSON.parse(currentData);
              if (currentEvent === 'start') {
                setProgress(p => ({ ...p, total: data.total }));
              } else if (currentEvent === 'progress') {
                setStatusMessage(data.message);
              } else if (currentEvent === 'company_done') {
                if (data.success) {
                  currentSent++;
                  setProgress(p => ({ ...p, sent: currentSent }));
                }
              } else if (currentEvent === 'done') {
                setResults(data);
                setStatusMessage('All emails processed!');
                toast.success(`${data.sent} of ${data.total} emails sent!`);
                setTimeout(onSent, 2000);
              } else if (currentEvent === 'error') {
                toast.error(data.message || 'Stream error');
              }
            } catch (e) {
              console.error('Failed to parse SSE data', e);
            }
          }
        }
      }
    } catch (err) {
      toast.error(err.message || 'Send failed');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
      <div className="glass-card w-full sm:max-w-2xl max-h-[90vh] overflow-y-auto p-6 animate-slide-up rounded-t-2xl sm:rounded-2xl">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-lg font-bold text-white">Compose & Send</h2>
            <p className="text-xs text-dark-400 mt-0.5">Sending to {companies.length} recipients</p>
          </div>
          <button onClick={onClose} className="btn-ghost p-1"><X size={20} /></button>
        </div>

        {/* Recipients preview */}
        <div className="mb-4 p-3 rounded-xl bg-dark-800/30 border border-dark-700/30 max-h-32 overflow-y-auto">
          <p className="text-xs text-dark-400 mb-2 font-medium">Recipients:</p>
          <div className="flex flex-wrap gap-1.5">
            {companies.map(c => (
              <span key={c._id} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-dark-700 text-xs text-dark-200">
                <Mail size={10} /> {c.companyName} — {c.role || 'N/A'}
              </span>
            ))}
          </div>
        </div>

        {/* Subject */}
        <div className="mb-4">
          <label className="block text-xs font-medium text-dark-300 mb-1.5">Subject Line</label>
          <input value={subject} onChange={e => setSubject(e.target.value)} className="input-field" placeholder="Email subject..." />
        </div>

        {/* Template */}
        <div className="mb-4">
          <label className="block text-xs font-medium text-dark-300 mb-1.5">
            Email Template
            <span className="text-dark-500 ml-2">Use {'{{recruiterName}}'}, {'{{companyName}}'}, {'{{role}}'} as placeholders</span>
          </label>
          <textarea
            value={template}
            onChange={e => setTemplate(e.target.value)}
            className="input-field h-48 resize-none font-mono text-xs leading-relaxed"
            placeholder="Dear {{recruiterName}},&#10;&#10;I'm writing to express my interest in the {{role}} position at {{companyName}}..."
          />
          <button
            type="button"
            onClick={handlePolish}
            disabled={polishing || sending}
            className="btn-secondary flex items-center gap-2 text-sm mt-2"
          >
            {polishing ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
            {polishing ? 'Polishing...' : '✨ AI Polish'}
          </button>
        </div>

        {/* AI personalization toggle */}
        <label className="flex items-center gap-3 mb-6 p-3 rounded-xl bg-dark-800/30 border border-dark-700/30 cursor-pointer hover:border-accent-500/30 transition-colors">
          <input
            type="checkbox"
            checked={personalize}
            onChange={e => setPersonalize(e.target.checked)}
            className="rounded border-dark-500 bg-dark-700 text-accent-500 focus:ring-accent-500/40"
          />
          <div>
            <p className="text-sm font-medium text-dark-100">AI Personalization</p>
            <p className="text-xs text-dark-400">GPT-4o will fine-tune each email per company (slower, but more personalized)</p>
          </div>
        </label>

        {/* Progress bar */}
        {sending && (
          <div className="mb-4 animate-fade-in">
            <div className="flex justify-between text-xs text-dark-400 mb-1">
              <span className="font-medium text-accent-400">{statusMessage || 'Sending emails...'}</span>
              <span>{progress.sent} / {progress.total}</span>
            </div>
            <div className="w-full h-2 bg-dark-700 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-accent-500 to-accent-400 rounded-full transition-all duration-500"
                style={{ width: `${progress.total > 0 ? (progress.sent / progress.total) * 100 : 0}%` }}
              />
            </div>
          </div>
        )}

        {/* Results */}
        {results && (
          <div className="mb-4 p-3 rounded-xl bg-emerald-500/5 border border-emerald-500/20 animate-slide-up">
            <p className="text-sm text-emerald-400 font-medium">
              ✓ {results.sent} of {results.total} emails sent successfully
            </p>
          </div>
        )}

        {/* Actions */}
        <div className="flex justify-end gap-3">
          <button onClick={onClose} className="btn-secondary text-sm">Cancel</button>
          <button
            onClick={handleSend}
            disabled={sending || !template.trim()}
            className="btn-primary flex items-center gap-2 text-sm"
          >
            {sending ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
            {sending ? 'Sending...' : `Send to ${companies.length} Recipients`}
          </button>
        </div>
      </div>
    </div>
  );
}
