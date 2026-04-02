import { getLeads } from '../../services/api';
import { useSocket } from '../../context/SocketContext';
import { Wrench, Search, CalendarCheck, CheckCircle, XCircle } from 'lucide-react';
import { format } from 'date-fns';
import { useNavigate } from 'react-router-dom';
import { useState, useEffect } from 'react';

const InstallationDashboard = () => {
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
    socket.on('lead_created', fetchLeads);
    socket.on('bulk_lead_updated', fetchLeads);
    return () => {
      socket.off('lead_updated', fetchLeads);
      socket.off('lead_created', fetchLeads);
      socket.off('bulk_lead_updated', fetchLeads);
    };
  }, [socket]);

  const filtered = leads.filter(l =>
    l.name?.toLowerCase().includes(search.toLowerCase()) ||
    l.phone?.includes(search)
  );

  return (
    <div>
      <div className="page-header" style={{ paddingBottom: 20 }}>
        <h1>Installation Dashboard</h1>
        <p style={{ color: 'var(--text-muted)', fontSize: 14, marginTop: 4 }}>Schedule and manage field installations</p>
      </div>
      <div className="page-body" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        <div className="stats-grid">
          {[
            { label: 'Total', value: leads.length, icon: <Wrench size={20} />, color: '#38bdf8' },
            { label: 'Scheduled', value: leads.filter(l => l.status === 'Installation Scheduled').length, icon: <CalendarCheck size={20} />, color: '#6366f1' },
            { label: 'Installed', value: leads.filter(l => l.status === 'Installed').length, icon: <CheckCircle size={20} />, color: '#22c55e' },
            { label: 'Cancelled', value: leads.filter(l => l.status === 'Cancelled').length, icon: <XCircle size={20} />, color: '#ef4444' },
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
          <input className="input-field" placeholder="Search..." value={search}
            onChange={e => setSearch(e.target.value)} style={{ paddingLeft: 34 }} />
        </div>

        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          {loading ? (
            <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>Loading...</div>
          ) : (
            <table className="data-table">
              <thead>
                <tr><th>Name</th><th>Phone</th><th>Status</th><th>Stage</th><th>Date</th><th>Action</th></tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr><td colSpan={6} style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>No installation leads</td></tr>
                ) : filtered.map(lead => (
                  <tr key={lead._id}>
                    <td style={{ fontWeight: 600 }}>{lead.name}</td>
                    <td>{lead.phone}</td>
                    <td>
                      <span className={`badge ${lead.status === 'Installed' ? 'badge-approved' : lead.status === 'Cancelled' ? 'badge-rejected' : 'badge-installation'}`}>
                        {lead.status}
                      </span>
                    </td>
                    <td><span className="badge badge-installation">{lead.stage}</span></td>
                    <td style={{ color: 'var(--text-muted)', fontSize: 12 }}>{format(new Date(lead.createdAt), 'MMM d, yyyy')}</td>
                    <td>
                      <button className="btn btn-sm btn-primary" onClick={() => navigate(`/leads/${lead._id}`)}>Manage</button>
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

export default InstallationDashboard;
