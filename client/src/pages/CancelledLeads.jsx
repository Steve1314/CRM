import { getLeads } from '../services/api';
import { useSocket } from '../context/SocketContext';
import { Trash2, Search, XCircle, PhoneOff } from 'lucide-react';
import { format } from 'date-fns';
import { useNavigate } from 'react-router-dom';
import { useState, useEffect } from 'react';

const CancelledLeads = () => {
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const navigate = useNavigate();

  const socket = useSocket();
  const fetchLeads = () => getLeads().then(res => setLeads(res.data)).finally(() => setLoading(false));

  useEffect(() => { fetchLeads(); }, []);

  useEffect(() => {
    if (!socket) return;
    socket.on('lead_updated', fetchLeads);
    return () => {
      socket.off('lead_updated', fetchLeads);
    };
  }, [socket]);

  const deadLeads = leads.filter(l => l.status === 'Cancelled' || l.status === 'Disconnected');

  const filtered = deadLeads.filter(l =>
    l.name?.toLowerCase().includes(search.toLowerCase()) ||
    l.phone?.includes(search)
  );

  const stats = {
    total: deadLeads.length,
    cancelled: deadLeads.filter(l => l.status === 'Cancelled').length,
    disconnected: deadLeads.filter(l => l.status === 'Disconnected').length,
  };

  return (
    <div className='page-container'>
      <div className="page-header" style={{ paddingBottom: 20 }}>
        <h1>Dead/Cancelled Leads</h1>
        <p style={{ color: 'var(--text-muted)', fontSize: 14, marginTop: 4 }}>History of leads marked as Cancelled or Disconnected</p>
      </div>
      
      <div className="page-body" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        <div className="stats-grid">
          {[
            { label: 'Total Inactive', value: stats.total, icon: <Trash2 size={20} />, color: '#ef4444' },
            { label: 'Cancelled', value: stats.cancelled, icon: <XCircle size={20} />, color: '#f87171' },
            { label: 'Disconnected', value: stats.disconnected, icon: <PhoneOff size={20} />, color: '#fb923c' },
          ].map(s => (
            <div key={s.label} className="stat-card">
              <div style={{ color: s.color }}>{s.icon}</div>
              <div className="stat-value">{s.value}</div>
              <div className="stat-label">{s.label}</div>
            </div>
          ))}
        </div>

        <div style={{ position: 'relative' }}>
          <Search size={14} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
          <input className="input-field" placeholder="Search dead leads..." value={search}
            onChange={e => setSearch(e.target.value)} style={{ paddingLeft: 34 }} />
        </div>

        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          {loading ? (
            <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>Loading...</div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Name</th><th>Phone</th><th>Status</th><th>Last Stage</th><th>Last Updated</th><th>Action</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr><td colSpan={6} style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>No inactive leads found in your scope.</td></tr>
                ) : filtered.map(lead => (
                  <tr key={lead._id}>
                    <td style={{ fontWeight: 600 }}>{lead.name}</td>
                    <td>{lead.phone}</td>
                    <td><span className="badge badge-rejected">{lead.status}</span></td>
                    <td><span className="badge badge-secondary">{lead.stage}</span></td>
                    <td style={{ color: 'var(--text-muted)', fontSize: 12 }}>{format(new Date(lead.updatedAt || lead.createdAt), 'MMM d, yyyy')}</td>
                    <td>
                      <button className="btn btn-sm btn-secondary" onClick={() => navigate(`/leads/${lead._id}`)}>
                        View History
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

export default CancelledLeads;
