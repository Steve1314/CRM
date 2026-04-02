import { getLeads } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { Heart, Search } from 'lucide-react';
import { format } from 'date-fns';
import { useNavigate } from 'react-router-dom';
import { useState, useEffect } from 'react';

const RetentionLeads = () => {
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const { user } = useAuth();
  const navigate = useNavigate();

  const socket = useSocket();
  const fetchLeads = () => getLeads().then(res => setLeads(res.data)).finally(() => setLoading(false));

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

  const records = leads.filter(l => {
    if (l.stage !== 'Retention') return false;
    if (user?.role === 'Sales') {
      return l.assignedTo?._id === user.id || l.assignedTo === user.id;
    }
    return true;
  });

  const filtered = records.filter(l =>
    l.name?.toLowerCase().includes(search.toLowerCase()) ||
    l.phone?.includes(search)
  );

  return (
    <div className='page-container'>
      <div className="page-header" style={{ paddingBottom: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ padding: 10, background: 'rgba(236, 72, 153, 0.1)', color: '#ec4899', borderRadius: 12 }}>
             <Heart size={24} />
          </div>
          <div>
            <h1>Retention Phase</h1>
            <p style={{ color: 'var(--text-muted)', fontSize: 14, marginTop: 4 }}>Manage and nurture successfully installed customers</p>
          </div>
        </div>
      </div>

      <div className="page-body" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        <div style={{ position: 'relative' }}>
          <Search size={14} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
          <input className="input-field" placeholder="Search retention leads..." value={search}
            onChange={e => setSearch(e.target.value)} style={{ paddingLeft: 34 }} />
        </div>

        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          {loading ? (
            <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>Loading records...</div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Name</th><th>Phone</th><th>Agent</th><th>Status</th><th>Last Updated</th><th>Action</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr><td colSpan={6} style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>No leads in retention yet</td></tr>
                ) : filtered.map(lead => (
                  <tr key={lead._id}>
                    <td style={{ fontWeight: 600 }}>{lead.name}</td>
                    <td>{lead.phone}</td>
                    <td style={{ color: 'var(--text-secondary)' }}>{lead.assignedTo?.name || '—'}</td>
                    <td><span className="badge" style={{ background: 'rgba(236, 72, 153, 0.1)', color: '#ec4899' }}>Retention</span></td>
                    <td style={{ color: 'var(--text-muted)', fontSize: 12 }}>{format(new Date(lead.updatedAt || lead.createdAt), 'MMM d, yyyy')}</td>
                    <td>
                      <button className="btn btn-sm btn-primary" onClick={() => navigate(`/leads/${lead._id}`)}>
                        View Details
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

export default RetentionLeads;
