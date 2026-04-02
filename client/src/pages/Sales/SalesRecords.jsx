import { getLeads } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { TrendingUp, Search } from 'lucide-react';
import { format } from 'date-fns';
import { useNavigate } from 'react-router-dom';
import { useState, useEffect } from 'react';

const statusColors = {
  'Converted': 'badge-approved', 'QC Pending': 'badge-pending',
  'QC Approved': 'badge-approved', 'QC Rejected': 'badge-rejected',
  'Processing': 'badge-processing', 'Installation Scheduled': 'badge-installation',
  'Installed': 'badge-approved', 'Cancelled': 'badge-rejected',
  'Disconnected': 'badge-rejected'
};

const SalesRecords = () => {
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const { user } = useAuth();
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

  // Sales Records: any lead that has reached conversion stage
  const records = leads.filter(l => {
    const isConverted = ['Converted', 'QC Pending', 'QC Approved', 'QC Rejected', 'Processing', 'Installation Scheduled', 'Installed', 'Cancelled', 'Disconnected'].includes(l.status);
    if (!isConverted) return false;
    
    // Role-based filtering
    if (user?.role === 'Sales') {
      return l.assignedTo?._id === user.id || l.assignedTo === user.id;
    }
    return true; // Admin, Support, etc. see all
  });

  const filtered = records.filter(l =>
    l.name?.toLowerCase().includes(search.toLowerCase()) ||
    l.phone?.includes(search) ||
    l.status?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className='page-container'>
      <div className="page-header" style={{ paddingBottom: 20 }}>
        <h1>Sales Records</h1>
        <p style={{ color: 'var(--text-muted)', fontSize: 14, marginTop: 4 }}>Full history of all converted leads and their current status</p>
      </div>
      
      <div className="page-body" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        <div className="stats-grid">
          <div className="stat-card">
            <div style={{ color: 'var(--accent)' }}><TrendingUp size={20} /></div>
            <div className="stat-value">{records.length}</div>
            <div className="stat-label">Total Conversions</div>
          </div>
        </div>

        <div style={{ position: 'relative' }}>
          <Search size={14} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
          <input className="input-field" placeholder="Search sales records..." value={search}
            onChange={e => setSearch(e.target.value)} style={{ paddingLeft: 34 }} />
        </div>

        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          {loading ? (
            <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>Loading...</div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Name</th><th>Phone</th><th>Agent</th><th>Status</th><th>Current Stage</th><th>Last Updated</th><th>Action</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr><td colSpan={6} style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>No sales records found.</td></tr>
                ) : filtered.map(lead => (
                  <tr key={lead._id}>
                    <td style={{ fontWeight: 600 }}>{lead.name}</td>
                    <td>{lead.phone}</td>
                    <td style={{ color: 'var(--text-secondary)' }}>{lead.assignedTo?.name || '—'}</td>
                    <td><span className={`badge ${statusColors[lead.status] || 'badge-secondary'}`}>{lead.status}</span></td>
                    <td><span className="badge badge-secondary">{lead.stage}</span></td>
                    <td style={{ color: 'var(--text-muted)', fontSize: 12 }}>{format(new Date(lead.updatedAt || lead.createdAt), 'MMM d, yyyy')}</td>
                    <td>
                      <button className="btn btn-sm btn-secondary" onClick={() => navigate(`/leads/${lead._id}`)}>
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

export default SalesRecords;
