import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getUserById, getUserLeads } from '../../services/api';
import { useSocket } from '../../context/SocketContext';
import { useConfirmation } from '../../context/ConfirmationContext';
import { ArrowLeft, Mail, Calendar, User, Briefcase, BarChart2 } from 'lucide-react';
import { format } from 'date-fns';

const stageColors = { Sales: '#22c55e', Support: '#f59e0b', Processing: '#a855f7', Installation: '#38bdf8' };
const roleBadge = {
  Admin: { bg: 'rgba(99,102,241,0.15)', color: '#6366f1' },
  Sales: { bg: 'rgba(34,197,94,0.15)', color: '#22c55e' },
  Support: { bg: 'rgba(245,158,11,0.15)', color: '#f59e0b' },
  Processing: { bg: 'rgba(168,85,247,0.15)', color: '#a855f7' },
  Installation: { bg: 'rgba(56,189,248,0.15)', color: '#38bdf8' },
};

const EmployeeDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const socket = useSocket();
  const { showAlert } = useConfirmation();
  
  const [employee, setEmployee] = useState(null);
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    try {
      const [empRes, leadsRes] = await Promise.all([
        getUserById(id),
        getUserLeads(id)
      ]);
      setEmployee(empRes.data);
      setLeads(leadsRes.data || []);
    } catch (err) {
      console.error(err);
      showAlert('Error', 'Failed to load employee details');
      navigate(-1);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [id]);

  useEffect(() => {
    if (!socket) return;
    socket.on('lead_updated', fetchData);
    socket.on('bulk_lead_updated', fetchData);
    return () => {
      socket.off('lead_updated', fetchData);
      socket.off('bulk_lead_updated', fetchData);
    };
  }, [socket]);

  if (loading) {
    return <div className="page-container" style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>Loading profile...</div>;
  }

  if (!employee) {
    return <div className="page-container" style={{ padding: 40, textAlign: 'center', color: 'var(--danger)' }}>Employee not found</div>;
  }

  const rc = roleBadge[employee.role] || roleBadge.Sales;

  // Stats
  const activeLeads = leads.filter(l => l.status !== 'Closed');
  const closedLeads = leads.filter(l => l.status === 'Closed');
  
  // Pipeline distribution
  const pipeline = leads.reduce((acc, l) => {
    acc[l.stage] = (acc[l.stage] || 0) + 1;
    return acc;
  }, {});

  return (
    <div className="page-container">
      <div className="page-header" style={{ marginBottom: 24 }}>
        <button onClick={() => navigate(-1)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer', marginBottom: 16 }}>
          <ArrowLeft size={16} /> Back to Employees
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(300px, 1fr) 2fr', gap: 24 }}>
        
        {/* Profile Sidebar */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          <div className="card" style={{ textAlign: 'center', padding: '32px 24px' }}>
            <div style={{
              width: 80, height: 80, borderRadius: '50%', margin: '0 auto 16px',
              background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 32, fontWeight: 700, color: '#fff',
              boxShadow: '0 8px 16px rgba(99,102,241,0.2)'
            }}>
              {employee.name?.[0]?.toUpperCase()}
            </div>
            <h2 style={{ fontSize: 20, fontWeight: 700, marginBottom: 8 }}>{employee.name}</h2>
            <span className="badge" style={{ background: rc.bg, color: rc.color, fontSize: 13, padding: '4px 12px' }}>
              {employee.role}
            </span>
            
            <div style={{ marginTop: 32, display: 'flex', flexDirection: 'column', gap: 16, textAlign: 'left' }}>
              <div style={{ display: 'flex', gap: 12, alignItems: 'center', color: 'var(--text-secondary)', fontSize: 14 }}>
                <Mail size={16} style={{ color: 'var(--text-muted)' }} /> {employee.email}
              </div>
              <div style={{ display: 'flex', gap: 12, alignItems: 'center', color: 'var(--text-secondary)', fontSize: 14 }}>
                <Calendar size={16} style={{ color: 'var(--text-muted)' }} /> Joined {format(new Date(employee.createdAt), 'MMM d, yyyy')}
              </div>
              <div style={{ display: 'flex', gap: 12, alignItems: 'center', color: 'var(--text-secondary)', fontSize: 14 }}>
                <Briefcase size={16} style={{ color: 'var(--text-muted)' }} /> Department: {employee.role}
              </div>
            </div>
          </div>

          <div className="card">
            <h3 style={{ fontSize: 16, fontWeight: 600, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
              <BarChart2 size={18} className="text-accent" /> Performance Overview
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div style={{ background: 'var(--bg-secondary)', padding: 16, borderRadius: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ color: 'var(--text-secondary)', fontSize: 14 }}>Total Assigned Leads</span>
                <span style={{ fontSize: 20, fontWeight: 700 }}>{leads.length}</span>
              </div>
              <div style={{ display: 'flex', gap: 12 }}>
                <div style={{ flex: 1, background: 'rgba(56,189,248,0.1)', padding: 16, borderRadius: 12, textAlign: 'center' }}>
                  <div style={{ fontSize: 24, fontWeight: 700, color: 'var(--info)' }}>{activeLeads.length}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>Active</div>
                </div>
                <div style={{ flex: 1, background: 'rgba(34,197,94,0.1)', padding: 16, borderRadius: 12, textAlign: 'center' }}>
                  <div style={{ fontSize: 24, fontWeight: 700, color: 'var(--success)' }}>{closedLeads.length}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>Closed</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Assigned Leads Table */}
        <div className="card" style={{ padding: 0, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
          <div style={{ padding: '20px 24px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h3 style={{ fontSize: 16, fontWeight: 600 }}>Currently Assigned Leads</h3>
          </div>
          
          <div style={{ flex: 1, overflowY: 'auto' }}>
            {leads.length === 0 ? (
              <div style={{ padding: 60, textAlign: 'center', color: 'var(--text-muted)' }}>
                <div style={{ background: 'var(--bg-secondary)', width: 64, height: 64, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
                  <User size={24} style={{ opacity: 0.5 }} />
                </div>
                No leads currently assigned to {employee.name.split(' ')[0]}
              </div>
            ) : (
              <table className="data-table">
                <thead>
                  <tr><th>Lead Name</th><th>Stage</th><th>Status</th><th>Last Updated</th></tr>
                </thead>
                <tbody>
                  {leads.map(lead => (
                    <tr key={lead._id} onClick={() => navigate(`/leads/${lead._id}`)}>
                      <td style={{ fontWeight: 600, color: 'var(--accent)' }}>{lead.name}</td>
                      <td>
                        <span className="badge" style={{ background: `${stageColors[lead.stage]}22`, color: stageColors[lead.stage] }}>
                          {lead.stage}
                        </span>
                      </td>
                      <td>
                        <span className={`badge ${lead.status === 'Closed' ? 'badge-success' : 'badge-new'}`}>
                          {lead.status}
                        </span>
                      </td>
                      <td style={{ color: 'var(--text-muted)', fontSize: 13 }}>
                        {format(new Date(lead.updatedAt), 'MMM d, h:mm a')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
        
      </div>
    </div>
  );
};

export default EmployeeDetails;
