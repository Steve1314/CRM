import { getLeads } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { Cpu, Search, Clock, CheckCircle, ArrowRight } from 'lucide-react';
import { format } from 'date-fns';
import { useNavigate } from 'react-router-dom';
import { useState, useEffect } from 'react';

const ProcessingDashboard = () => {
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const navigate = useNavigate();

  const socket = useSocket();
  const fetchLeads = () => getLeads().then(res => setLeads(res.data.filter(l => l.stage === 'Processing'))).finally(() => setLoading(false));

  useEffect(() => { fetchLeads(); }, []);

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

  const { user } = useAuth();
  const activeLeads = leads.filter(l => {
    if (l.stage !== 'Processing') return false;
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

  return (
    <div className='page-container'>
      <div className="page-header" style={{ paddingBottom: 20 }}>
        <h1>Processing Queue</h1>
        <p style={{ color: 'var(--text-muted)', fontSize: 14, marginTop: 4 }}>Handle QC-approved leads and prepare for installation</p>
      </div>
      <div className="page-body" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        <div className="stats-grid">
          {[
            { label: 'Total Processing', value: activeLeads.length, icon: <Cpu size={20} />, color: '#a855f7' },
            { label: 'In Progress', value: activeLeads.filter(l => l.status === 'Processing').length, icon: <Clock size={20} />, color: '#f59e0b' },
            { label: 'Ready for Install', value: activeLeads.filter(l => l.status === 'Installation Scheduled').length, icon: <CheckCircle size={20} />, color: '#22c55e' },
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
          <input className="input-field" placeholder="Search leads..." value={search}
            onChange={e => setSearch(e.target.value)} style={{ paddingLeft: 34 }} />
        </div>

        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          {loading ? (
            <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>Loading...</div>
          ) : (
            <table className="data-table">
              <thead>
                <tr><th>Name</th><th>Phone</th><th>Status</th><th>Agent</th><th>Created</th><th>Action</th></tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr><td colSpan={6} style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>No processing leads</td></tr>
                ) : filtered.map(lead => (
                  <tr key={lead._id}>
                    <td style={{ fontWeight: 600 }}>{lead.name}</td>
                    <td>{lead.phone}</td>
                    <td><span className="badge badge-processing">{lead.status}</span></td>
                    <td style={{ color: 'var(--text-secondary)' }}>{lead.assignedTo?.name || '—'}</td>
                    <td style={{ color: 'var(--text-muted)', fontSize: 12 }}>{format(new Date(lead.createdAt), 'MMM d, yyyy')}</td>
                    <td>
                      <button className="btn btn-sm btn-primary" onClick={() => navigate(`/leads/${lead._id}`)}>
                        <ArrowRight size={12} /> Process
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

export default ProcessingDashboard;
