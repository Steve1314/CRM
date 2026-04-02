import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { getLeads } from '../../services/api';
import { ShieldCheck, Search, CheckCircle, XCircle, AlertCircle, Clock, Eye, TrendingUp } from 'lucide-react';
import { format } from 'date-fns';

const SupportDashboard = () => {
  const { user } = useAuth();
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const navigate = useNavigate();

  const socket = useSocket();
  const fetchLeads = () => getLeads().then(res => setLeads(res.data.filter(l => l.stage === 'Support'))).finally(() => setLoading(false));

  useEffect(() => {
    fetchLeads();
  }, []);

  useEffect(() => {
    if (!socket) return;
    socket.on('lead_updated', fetchLeads);
    socket.on('lead_created', fetchLeads);
    socket.on('bulk_lead_updated', fetchLeads);
    return () => {
      socket.off('lead_updated', fetchLeads);
      socket.off('lead_created', fetchLeads);
      socket.off('bulk_lead_updated', fetchLeads);
    };
  }, [socket]);

  const activeLeads = leads.filter(l => {
    if (l.stage !== 'Support') return false;
    if (l.status === 'Cancelled' || l.status === 'Disconnected') return false;
    if (user?.role === 'Sales') {
      return l.assignedTo?._id === user.id || l.assignedTo === user.id;
    }
    return true;
  });
  const filtered = activeLeads.filter(l =>
    l.name?.toLowerCase().includes(search.toLowerCase()) ||
    l.phone?.includes(search)
  );

  const stats = {
    total: activeLeads.length,
    approved: activeLeads.filter(l => l.status === 'QC Approved').length,
    rejected: activeLeads.filter(l => l.status === 'QC Rejected').length,
    pending: activeLeads.filter(l => l.status === 'QC Pending' || l.status === 'Missing Info').length,
  };

  return (
    <div className='page-container'>
      <div className="page-header" style={{ paddingBottom: 24, borderBottom: '1px solid var(--border)', marginBottom: 28 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 11, fontWeight: 800, color: 'var(--accent)', textTransform: 'uppercase', letterSpacing: '0.15em', marginBottom: 8 }}>
              <div style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--accent)', boxShadow: '0 0 10px var(--accent)' }} />
              Quality Assurance Division
            </div>
            <h1 style={{ fontSize: 28, fontWeight: 800, letterSpacing: '-0.02em' }}>QC Audit Ledger</h1>
            <p style={{ color: 'var(--text-muted)', fontSize: 13, marginTop: 4 }}>High-fidelity queue management for lead verification and processing.</p>
          </div>
          <button className="btn btn-secondary" onClick={fetchLeads} style={{ height: 40, gap: 10 }}>
            <TrendingUp size={14} /> Refresh Data
          </button>
        </div>
      </div>

      <div style={{ height: 20 }} />

      <div className="page-body" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 20 }}>
          {[
            { label: 'Total QC Leads', value: stats.total, icon: <ShieldCheck size={20} />, color: '#6366f1', bg: 'rgba(99, 102, 241, 0.08)' },
            { label: 'Approved Today', value: stats.approved, icon: <CheckCircle size={20} />, color: '#10b981', bg: 'rgba(16, 185, 129, 0.08)' },
            { label: 'Rejected / Missing', value: stats.rejected + activeLeads.filter(l => l.status === 'Missing Info').length, icon: <XCircle size={20} />, color: '#ef4444', bg: 'rgba(239, 68, 68, 0.08)' },
            { label: 'Action Required', value: stats.pending, icon: <AlertCircle size={20} />, color: '#f59e0b', bg: 'rgba(245, 158, 11, 0.08)' },
          ].map(s => (
            <div key={s.label} className="stat-card" style={{ borderLeft: `4px solid ${s.color}`, padding: '24px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div style={{ color: s.color, background: s.bg, padding: 10, borderRadius: 10 }}>{s.icon}</div>
                <div style={{ fontSize: 24, fontWeight: 800, color: 'var(--text-primary)' }}>{s.value}</div>
              </div>
              <div className="stat-label" style={{ marginTop: 12, fontWeight: 700, textTransform: 'uppercase', fontSize: 10, letterSpacing: '0.05em' }}>{s.label}</div>
            </div>
          ))}
        </div>

        <div style={{ position: 'relative' }}>
          <Search size={14} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
          <input className="input-field" placeholder="Search leads..." value={search}
            onChange={e => setSearch(e.target.value)} style={{ paddingLeft: 34 }} />
        </div>

        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          {loading ? (
            <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>Loading...</div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Client Identity</th>
                  <th>Contact Information</th>
                  <th>Closing Agent</th>
                  <th>Audit Status</th>
                  <th>Wait Time</th>
                  <th>Timestamp</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr><td colSpan={6} style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>No leads in QC queue</td></tr>
                ) : filtered.map(lead => (
                  <tr key={lead._id}>
                    <td style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{lead.name}</td>
                    <td style={{ fontSize: 13, color: 'var(--text-secondary)', fontFamily: 'monospace' }}>{lead.phone}</td>
                    <td style={{ color: 'var(--text-secondary)', fontSize: 13 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <div style={{ width: 24, height: 24, borderRadius: '50%', background: 'var(--bg-hover)', border: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 10, fontWeight: 800 }}>
                          {lead.assignedTo?.name?.charAt(0)}
                        </div>
                        {lead.assignedTo?.name || '—'}
                      </div>
                    </td>
                    <td>
                      <span className={`badge ${lead.status === 'QC Approved' ? 'badge-approved' : lead.status === 'QC Rejected' ? 'badge-rejected' : 'badge-pending'}`}>
                        {lead.status}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: 'var(--text-muted)', fontWeight: 600 }}>
                        <Clock size={12} />
                        {Math.floor((new Date() - new Date(lead.updatedAt || lead.createdAt)) / (1000 * 60 * 60))}h in queue
                      </div>
                    </td>
                    <td style={{ color: 'var(--text-muted)', fontSize: 12 }}>{format(new Date(lead.updatedAt || lead.createdAt), 'MMM d, h:mm a')}</td>
                    <td style={{ textAlign: 'right' }}>
                      <button className="btn btn-sm btn-primary" onClick={() => navigate(`/leads/${lead._id}`)} style={{ gap: 8, padding: '6px 14px' }}>
                        <Eye size={14} /> Review Audit
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
};

export default SupportDashboard;
