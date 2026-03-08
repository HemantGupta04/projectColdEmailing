import { useState, useEffect } from 'react';
import api from '../api/axios';
import toast from 'react-hot-toast';
import { History as HistoryIcon, RefreshCw, Mail, Clock, Loader2, Inbox } from 'lucide-react';

export default function History() {
  const [emails, setEmails] = useState([]);
  const [loading, setLoading] = useState(true);
  const [resending, setResending] = useState(null);

  useEffect(() => {
    fetchHistory();
  }, []);

  const fetchHistory = async () => {
    try {
      setLoading(true);
      const { data } = await api.get('/api/history');
      setEmails(data);
    } catch {
      toast.error('Failed to load history');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async (id) => {
    setResending(id);
    try {
      await api.post(`/api/history/resend/${id}`);
      toast.success('Email resent!');
      fetchHistory();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Resend failed');
    } finally {
      setResending(null);
    }
  };

  const statusBadge = (status) => {
    const map = { sent: 'badge-sent', failed: 'badge-failed' };
    return <span className={map[status] || 'badge-pending'}>{status}</span>;
  };

  const formatDate = (date) => {
    if (!date) return '—';
    return new Date(date).toLocaleDateString('en-US', {
      month: 'short', day: 'numeric', year: 'numeric',
      hour: '2-digit', minute: '2-digit'
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-3">
            <div className="p-2 rounded-xl bg-gradient-to-br from-emerald-500/20 to-teal-500/20 border border-emerald-500/20">
              <HistoryIcon size={24} className="text-emerald-400" />
            </div>
            Email History
          </h1>
          <p className="text-dark-400 text-sm mt-2">{emails.length} emails tracked</p>
        </div>
        <button onClick={fetchHistory} className="btn-secondary flex items-center gap-2 text-sm">
          <RefreshCw size={14} /> Refresh
        </button>
      </div>

      {/* Table */}
      <div className="glass-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-dark-700/50 text-dark-400 text-xs uppercase tracking-wider">
                <th className="p-4 text-left">Company</th>
                <th className="p-4 text-left hidden md:table-cell">Email</th>
                <th className="p-4 text-left hidden sm:table-cell">Role</th>
                <th className="p-4 text-left hidden lg:table-cell">Sent At</th>
                <th className="p-4 text-left">Status</th>
                <th className="p-4 text-left w-24">Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i} className="border-b border-dark-800/50">
                    {Array.from({ length: 6 }).map((_, j) => (
                      <td key={j} className="p-4"><div className="skeleton h-4 w-24" /></td>
                    ))}
                  </tr>
                ))
              ) : emails.length === 0 ? (
                <tr>
                  <td colSpan="6" className="p-12 text-center">
                    <Inbox size={40} className="mx-auto text-dark-600 mb-3" />
                    <p className="text-dark-400 font-medium">No emails sent yet</p>
                    <p className="text-dark-500 text-xs mt-1">Go to Dashboard to compose and send emails</p>
                  </td>
                </tr>
              ) : (
                emails.map(e => (
                  <tr key={e._id} className="border-b border-dark-800/50 hover:bg-dark-800/30 transition-colors">
                    <td className="p-4">
                      <p className="font-medium text-dark-100">{e.companyName}</p>
                      <p className="text-xs text-dark-400 mt-0.5">{e.recruiterName || 'N/A'}</p>
                    </td>
                    <td className="p-4 text-dark-400 text-xs hidden md:table-cell">{e.email}</td>
                    <td className="p-4 text-dark-300 hidden sm:table-cell">{e.role || '—'}</td>
                    <td className="p-4 hidden lg:table-cell">
                      <div className="flex items-center gap-1.5 text-dark-400 text-xs">
                        <Clock size={12} />
                        {formatDate(e.sentAt)}
                      </div>
                    </td>
                    <td className="p-4">{statusBadge(e.status)}</td>
                    <td className="p-4">
                      {e.status === 'failed' && (
                        <button
                          onClick={() => handleResend(e._id)}
                          disabled={resending === e._id}
                          className="btn-secondary flex items-center gap-1.5 text-xs py-1.5 px-3"
                        >
                          {resending === e._id ? <Loader2 size={12} className="animate-spin" /> : <RefreshCw size={12} />}
                          Resend
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
