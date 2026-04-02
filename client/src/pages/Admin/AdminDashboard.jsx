import { getLeads, getUsers, assignLead, deleteUser } from '../../services/api';
import { useSocket } from '../../context/SocketContext';
import { Users, BarChart2, Search, UserCheck, UserPlus, Trash2, ChevronDown, ChevronUp } from 'lucide-react';
import { format } from 'date-fns';
import EmployeeModal from '../../components/EmployeeModal';
import { useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';

const stageColors = { Sales: '#22c55e', Support: '#f59e0b', Processing: '#a855f7', Installation: '#38bdf8' };
const roleBadge = {
  Admin: { bg: 'rgba(99,102,241,0.15)', color: '#6366f1' },
  Sales: { bg: 'rgba(34,197,94,0.15)', color: '#22c55e' },
  Support: { bg: 'rgba(245,158,11,0.15)', color: '#f59e0b' },
  Processing: { bg: 'rgba(168,85,247,0.15)', color: '#a855f7' },
  Installation: { bg: 'rgba(56,189,248,0.15)', color: '#38bdf8' },
};

const AdminDashboard = () => {
  const [leads, setLeads] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expandedUser, setExpandedUser] = useState(null);
  const [assignModal, setAssignModal] = useState(null);
  const [selectedUser, setSelectedUser] = useState('');
  const navigate = useNavigate();

  const fetchAll = async () => {
    try {
      const [leadRes, userRes] = await Promise.all([getLeads(), getUsers()]);
      setLeads(leadRes.data);
      setUsers(userRes.data || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const socket = useSocket();

  useEffect(() => { fetchAll(); }, []);

  useEffect(() => {
    if (!socket) return;
    socket.on('lead_updated', fetchAll);
    socket.on('lead_created', fetchAll);
    socket.on('bulk_lead_updated', fetchAll);
    return () => {
      socket.off('lead_updated', fetchAll);
      socket.off('lead_created', fetchAll);
      socket.off('bulk_lead_updated', fetchAll);
    };
  }, [socket]);

  const handleAssign = async () => {
    if (!selectedUser || !assignModal) return;
    await assignLead({ leadId: assignModal, userId: selectedUser });
    setAssignModal(null);
    setSelectedUser('');
    fetchAll();
  };

  const stageCounts = ['Sales', 'Support', 'Processing', 'Installation'].reduce((acc, s) => {
    acc[s] = leads.filter(l => l.stage === s).length;
    return acc;
  }, {});

  const leadsPerUser = users.map(u => {
    const userLeads = leads.filter(l => l.assignedTo?._id === u._id || l.assignedTo === u._id);
    const statusCounts = userLeads.reduce((acc, l) => {
      acc[l.status] = (acc[l.status] || 0) + 1;
      return acc;
    }, {});
    return { user: u, leads: userLeads, statusCounts, total: userLeads.length };
  }).sort((a, b) => b.total - a.total);

  const unassigned = leads.filter(l => !l.assignedTo);

  return (
    <div className='page-container'>
      <div className="page-header" style={{ paddingBottom: 24 }}>
        <h1>Overview</h1>
        <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>System-wide metrics and performance</p>
      </div>

      <div className="page-body" style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
        {/* Stats */}
        <div className="stats-grid">
          <div className="stat-card">
            <div style={{ color: '#6366f1' }}><BarChart2 size={20} /></div>
            <div className="stat-value">{leads.length}</div>
            <div className="stat-label">Total Leads</div>
          </div>
          {Object.entries(stageCounts).map(([stage, count]) => (
            <div key={stage} className="stat-card">
              <div style={{ color: stageColors[stage] }}><Users size={20} /></div>
              <div className="stat-value">{count}</div>
              <div className="stat-label">{stage}</div>
            </div>
          ))}
          <div className="stat-card" onClick={() => navigate('/admin/employees')} style={{ cursor: 'pointer' }}>
            <div style={{ color: '#38bdf8' }}><UserPlus size={20} /></div>
            <div className="stat-value">{users.length}</div>
            <div className="stat-label">Employees</div>
          </div>
        </div>

        {/* Section: Performance by User */}
        <div style={{ marginTop: 10 }}>
          <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 16 }}>Lead Distribution per Agent</h2>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {unassigned.length > 0 && (
              <div className="card" style={{ padding: '14px 20px', borderLeft: '3px solid var(--warning)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <span style={{ color: 'var(--warning)', fontWeight: 600 }}>⚠ Unassigned Leads</span>
                  <span style={{ marginLeft: 10, color: 'var(--text-muted)', fontSize: 13 }}>{unassigned.length} leads not assigned to anyone</span>
                </div>
                <button className="btn btn-sm btn-secondary" onClick={() => navigate('/admin/leads')}>Assign Now</button>
              </div>
            )}

            {leadsPerUser.map(({ user: u, leads: uLeads, statusCounts, total }) => {
              const isOpen = expandedUser === u._id;
              const rc = roleBadge[u.role] || roleBadge.Sales;
              return (
                <div key={u._id} className="card" style={{ padding: 0, overflow: 'hidden' }}>
                  <div
                    onClick={() => setExpandedUser(isOpen ? null : u._id)}
                    style={{
                      padding: '16px 20px', display: 'flex', alignItems: 'center',
                      gap: 14, cursor: 'pointer', userSelect: 'none',
                      background: isOpen ? 'var(--bg-hover)' : 'transparent',
                      transition: '0.15s'
                    }}
                  >
                    <div style={{
                      width: 40, height: 40, borderRadius: '50%', flexShrink: 0,
                      background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: 15, fontWeight: 700, color: '#fff'
                    }}>{u.name?.[0]?.toUpperCase()}</div>

                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 600, fontSize: 15 }}>{u.name}</div>
                      <div style={{ display: 'flex', gap: 6, marginTop: 4, flexWrap: 'wrap' }}>
                        <span className="badge" style={{ background: rc.bg, color: rc.color }}>{u.role}</span>
                        <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>{u.email}</span>
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: 16 }}>
                      <div style={{ textAlign: 'center' }}>
                        <div style={{ fontSize: 20, fontWeight: 700 }}>{total}</div>
                        <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Total</div>
                      </div>
                      {[['New', '#38bdf8'], ['Converted', '#22c55e']].map(([s, color]) =>
                        (statusCounts[s] || 0) > 0 ? (
                          <div key={s} style={{ textAlign: 'center' }}>
                            <div style={{ fontSize: 18, fontWeight: 700, color }}>{statusCounts[s]}</div>
                            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{s}</div>
                          </div>
                        ) : null
                      )}
                    </div>

                    <div style={{ color: 'var(--text-muted)', flexShrink: 0 }}>
                      {isOpen ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                    </div>
                  </div>

                  {isOpen && (
                    <div style={{ borderTop: '1px solid var(--border)' }}>
                      {uLeads.length === 0 ? (
                        <div style={{ padding: '20px 24px', color: 'var(--text-muted)', fontSize: 13 }}>No leads assigned.</div>
                      ) : (
                        <table className="data-table">
                          <thead>
                            <tr><th>Name</th><th>Stage</th><th>Status</th><th>Created</th><th></th></tr>
                          </thead>
                          <tbody>
                            {uLeads.map(lead => (
                              <tr key={lead._id} onClick={() => navigate(`/leads/${lead._id}`)} style={{ cursor: 'pointer' }}>
                                <td style={{ fontWeight: 600, color: 'var(--accent)' }}>{lead.name}</td>
                                <td><span className="badge" style={{ background: `${stageColors[lead.stage]}22`, color: stageColors[lead.stage] }}>{lead.stage}</span></td>
                                <td><span className="badge badge-new">{lead.status}</span></td>
                                <td style={{ color: 'var(--text-muted)', fontSize: 12 }}>{format(new Date(lead.createdAt), 'MMM d, yyyy')}</td>
                                <td><button className="btn btn-sm btn-secondary" onClick={e => { e.stopPropagation(); setAssignModal(lead._id); }}>Reassign</button></td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {assignModal && (
        <div className="modal-overlay" onClick={() => setAssignModal(null)}>
          <div className="modal-box" onClick={e => e.stopPropagation()}>
            <h3 style={{ marginBottom: 20 }}>Assign Lead</h3>
            <div className="form-group">
              <label className="form-label">Select Employee</label>
              <select className="input-field" value={selectedUser} onChange={e => setSelectedUser(e.target.value)}>
                <option value="">Choose an employee...</option>
                {users.map(u => <option key={u._id} value={u._id}>{u.name} ({u.role})</option>)}
              </select>
            </div>
            <div style={{ display: 'flex', gap: 10, marginTop: 20, justifyContent: 'flex-end' }}>
              <button className="btn btn-secondary" onClick={() => setAssignModal(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleAssign}>Assign</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
