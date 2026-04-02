import { useState, useEffect } from 'react';
import { getLeads, getUsers, assignLead, autoAssignLeads, bulkTransferLeads } from '../../services/api';
import { useSocket } from '../../context/SocketContext';
import { Search, UserCheck, Plus, Upload, Wand2, X } from 'lucide-react';
import { format } from 'date-fns';
import { useNavigate } from 'react-router-dom';
import LeadModal from '../../components/LeadModal';
import CSVImportModal from '../../components/CSVImportModal';

const stageColors = { Sales: '#22c55e', Support: '#f59e0b', Processing: '#a855f7', Installation: '#38bdf8' };

const ManageLeads = () => {
  const [leads, setLeads] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const { confirm, showAlert } = useConfirmation();
  const [selectedLeads, setSelectedLeads] = useState([]);
  const [showLeadModal, setShowLeadModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [assignModal, setAssignModal] = useState(null);
  const [selectedUser, setSelectedUser] = useState('');
  const [isAutoAssigning, setIsAutoAssigning] = useState(false);
  
  const navigate = useNavigate();
  const socket = useSocket();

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

  useEffect(() => {
    fetchAll();
  }, []);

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
    try {
      if (Array.isArray(assignModal)) {
        await bulkTransferLeads({ leadIds: assignModal, assignedTo: selectedUser });
      } else {
        await assignLead({ leadId: assignModal, userId: selectedUser });
      }
      setAssignModal(null);
      setSelectedUser('');
      setSelectedLeads([]);
      fetchAll();
    } catch (err) {
      showAlert('Error', 'Assignment failed');
    }
  };

  const handleAutoAssign = async () => {
    const isConfirmed = await confirm({
      title: 'Auto-Assign Leads',
      message: 'This will distribute all unassigned leads among Sales employees. Continue?',
      type: 'confirm'
    });
    if (!isConfirmed) return;
    
    setIsAutoAssigning(true);
    try {
      const res = await autoAssignLeads();
      showAlert('Success', res.data.message);
      fetchAll();
    } catch (err) {
      showAlert('Error', err.response?.data?.message || 'Auto-assignment failed');
    } finally {
      setIsAutoAssigning(false);
    }
  };

  const toggleSelectAll = () => {
    if (selectedLeads.length === filtered.length) setSelectedLeads([]);
    else setSelectedLeads(filtered.map(l => l._id));
  };

  const toggleSelectOne = (id) => {
    setSelectedLeads(prev => 
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  const filtered = leads.filter(l =>
    l.name?.toLowerCase().includes(search.toLowerCase()) ||
    l.phone?.includes(search) ||
    l.status?.toLowerCase().includes(search.toLowerCase()) ||
    l.stage?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="page-container">
      <div className="page-header" style={{ marginBottom: 24, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 700 }}>Manage All Leads</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>Global lead management and automated assignment</p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button className="btn btn-secondary" onClick={handleAutoAssign} disabled={isAutoAssigning}>
            <Wand2 size={16} /> {isAutoAssigning ? 'Assigning...' : 'Auto Assign'}
          </button>
          <button className="btn btn-secondary" onClick={() => setShowImportModal(true)}>
            <Upload size={16} /> Import Excel
          </button>
          <button className="btn btn-primary" onClick={() => setShowLeadModal(true)}>
            <Plus size={16} /> Create Lead
          </button>
        </div>
      </div>

      <div style={{ marginBottom: 20, position: 'relative' }}>
        <Search size={14} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
        <input className="input-field" placeholder="Search by name, phone, status, or stage..." value={search}
          onChange={e => setSearch(e.target.value)} style={{ paddingLeft: 34 }} />
      </div>

      <div className="card" style={{ padding: 0, overflow: 'hidden', position: 'relative' }}>
        {loading ? (
          <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>Loading leads...</div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th style={{ width: 40 }}>
                  <input type="checkbox" checked={selectedLeads.length === filtered.length && filtered.length > 0} 
                    onChange={toggleSelectAll} style={{ cursor: 'pointer' }} />
                </th>
                <th>Name</th><th>Phone</th><th>Stage</th><th>Status</th><th>Assigned To</th><th>Created</th><th style={{ textAlign: 'right' }}>Actions</th></tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr><td colSpan={8} style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>No leads found</td></tr>
              ) : filtered.map(lead => (
                <tr key={lead._id} className={selectedLeads.includes(lead._id) ? 'row-selected' : ''}>
                  <td>
                    <input type="checkbox" checked={selectedLeads.includes(lead._id)} 
                      onChange={() => toggleSelectOne(lead._id)} style={{ cursor: 'pointer' }} />
                  </td>
                  <td style={{ fontWeight: 600, color: 'var(--accent)', cursor: 'pointer' }}
                    onClick={() => navigate(`/leads/${lead._id}`)}>{lead.name}</td>
                  <td>{lead.phone}</td>
                  <td>
                    <span className="badge" style={{ background: `${stageColors[lead.stage]}22`, color: stageColors[lead.stage] }}>
                      {lead.stage}
                    </span>
                  </td>
                  <td><span className="badge badge-new">{lead.status}</span></td>
                  <td style={{ color: 'var(--text-secondary)' }}>{lead.assignedTo?.name || '—'}</td>
                  <td style={{ color: 'var(--text-muted)', fontSize: 12 }}>{format(new Date(lead.createdAt), 'MMM d, yyyy')}</td>
                  <td style={{ textAlign: 'right' }}>
                    <button className="btn btn-sm btn-secondary" onClick={() => setAssignModal(lead._id)}>
                      <UserCheck size={14} /> Assign
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {/* Bulk Action Bar */}
        {selectedLeads.length > 0 && (
          <div className="floating-bar">
            <div className="floating-bar-label">
              <span className="count">{selectedLeads.length}</span>
              leads selected
            </div>
            <div className="floating-bar-divider" />
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <select 
                className="input-field" 
                style={{ width: 180, height: 38, fontSize: 13, background: 'var(--bg-hover)' }}
                value={selectedUser} 
                onChange={e => setSelectedUser(e.target.value)}
              >
                <option value="">Assign to employee...</option>
                {users.map(u => <option key={u._id} value={u._id}>{u.name} ({u.role})</option>)}
              </select>
              <button 
                className="btn btn-primary" 
                style={{ height: 38, padding: '0 24px', fontSize: 13, fontWeight: 600 }}
                disabled={!selectedUser}
                onClick={() => setAssignModal(selectedLeads)}
              >
                Assign Now
              </button>
              <button 
                className="btn btn-icon" 
                style={{ background: 'var(--bg-hover)', borderRadius: '50%', padding: 8 }} 
                onClick={() => setSelectedLeads([])}
              >
                <X size={18} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Manual Add Modal */}
      {showLeadModal && (
        <LeadModal onClose={() => setShowLeadModal(false)} onSave={fetchAll} />
      )}

      {/* Excel Import Modal */}
      {showImportModal && (
        <CSVImportModal onClose={() => setShowImportModal(false)} onSave={fetchAll} />
      )}

      {/* Single/Bulk Assign Modal Confirmation */}
      {assignModal && (
        <div className="modal-overlay" onClick={() => setAssignModal(null)}>
          <div className="modal-box" onClick={e => e.stopPropagation()}>
            <h3 style={{ marginBottom: 20 }}>Confirm Assignment</h3>
            <p style={{ color: 'var(--text-secondary)', marginBottom: 20 }}>
              {Array.isArray(assignModal) 
                ? `Are you sure you want to assign ${assignModal.length} leads to the selected employee?` 
                : 'Assign this lead to the selected employee?'}
            </p>
            <div className="form-group">
              <label className="form-label">Employee</label>
              {!Array.isArray(assignModal) ? (
                <select className="input-field" value={selectedUser} onChange={e => setSelectedUser(e.target.value)}>
                  <option value="">Choose an employee...</option>
                  {users.map(u => <option key={u._id} value={u._id}>{u.name} ({u.role})</option>)}
                </select>
              ) : (
                <div style={{ padding: '10px 14px', background: 'var(--bg-hover)', borderRadius: 8, fontWeight: 600 }}>
                  {users.find(u => u._id === selectedUser)?.name}
                </div>
              )}
            </div>
            <div style={{ display: 'flex', gap: 10, marginTop: 24, justifyContent: 'flex-end' }}>
              <button className="btn btn-secondary" onClick={() => setAssignModal(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleAssign} disabled={!selectedUser}>Assign Now</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ManageLeads;
