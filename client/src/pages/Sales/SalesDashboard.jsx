import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSocket } from '../../context/SocketContext';
import { getLeads, bulkTransferLeads, getUsers } from '../../services/api';
import { useConfirmation } from '../../context/ConfirmationContext';
import { Plus, Users, TrendingUp, Clock, CheckCircle, Search, Filter, FileText, Send, X } from 'lucide-react';
import LeadModal from '../../components/LeadModal';
import ProposalModal from '../../components/ProposalModal';
import { format } from 'date-fns';

const statusColors = {
  'New': 'badge-new', 'Contacted': 'badge-sales', 'Follow-up': 'badge-support',
  'Interested': 'badge-processing', 'Converted': 'badge-approved',
  'Not Interested': 'badge-rejected', 'QC Pending': 'badge-pending',
  'QC Approved': 'badge-approved', 'QC Rejected': 'badge-rejected',
  'Processing': 'badge-processing', 'Installation Scheduled': 'badge-installation',
  'Installed': 'badge-approved', 'Cancelled': 'badge-rejected'
};

const SalesDashboard = () => {
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('All');
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [view, setView] = useState('table'); // 'table' or 'kanban'
  const [selectedLeads, setSelectedLeads] = useState([]);
  const [teammates, setTeammates] = useState([]);
  const [selectedTeammate, setSelectedTeammate] = useState('');
  const navigate = useNavigate();

  const fetchLeads = async () => {
    try {
      const res = await getLeads();
      setLeads(res.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const fetchTeammates = async () => {
    try {
      const res = await getUsers();
      setTeammates((res.data || []).filter(u => u.role === 'Sales'));
    } catch (e) { }
  };


  useEffect(() => {
    fetchLeads();
    fetchTeammates();
  }, []);

  const handleBulkTransfer = async () => {
    if (selectedLeads.length === 0 || !selectedTeammate) return;

    const isConfirmed = await confirm({
      title: 'Transfer Leads',
      message: `Are you sure you want to transfer ${selectedLeads.length} leads to ${teammates.find(t => t._id === selectedTeammate)?.name}?`,
      type: 'confirm'
    });

    if (!isConfirmed) return;

    try {
      await bulkTransferLeads({
        leadIds: selectedLeads,
        assignedTo: selectedTeammate
      });
      setSelectedLeads([]);
      setSelectedTeammate('');
      fetchLeads();
    } catch (err) {
      showAlert('Error', 'Bulk transfer failed');
    }
  };

  const toggleSelectAll = () => {
    if (selectedLeads.length === filtered.length) {
      setSelectedLeads([]);
    } else {
      setSelectedLeads(filtered.map(l => l._id));
    }
  };

  const toggleSelectOne = (id) => {
    setSelectedLeads(prev =>
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  const socket = useSocket();

  useEffect(() => {
    if (!socket) return;
    socket.on('lead_created', fetchLeads);
    socket.on('lead_updated', fetchLeads);
    socket.on('bulk_lead_updated', fetchLeads);
    return () => {
      socket.off('lead_created', fetchLeads);
      socket.off('lead_updated', fetchLeads);
      socket.off('bulk_lead_updated', fetchLeads);
    };
  }, [socket]);

  const activeLeads = leads.filter(l => l.status !== 'Cancelled' && l.status !== 'Disconnected');

  // Tab-based filtering
  const tabFiltered = activeLeads.filter(l => {
    if (activeTab === 'All') return true;
    if (activeTab === 'Manual Leads') return l.source === 'Manual';
    if (activeTab === 'Leads Rain') return l.source === 'Leads Rain';
    if (activeTab === 'Support Transferred leads') return ['Support', 'Processing', 'Installation'].includes(l.stage);
    if (activeTab === 'My Leads') return l.stage === 'Sales';
    if (activeTab === 'Sales Record') return l.status === 'Converted' || l.status === 'QC Approved' || l.status === 'QC Pending' || l.status === 'Processing';
    if (activeTab === 'Installations') return l.status === 'Installed';
    if (activeTab === 'Cancelled') return l.status === 'Cancelled';
    if (activeTab === 'Disconnected') return l.status === 'Disconnected';
    return true;
  });

  const filtered = tabFiltered.filter(l =>
    l.name?.toLowerCase().includes(search.toLowerCase()) ||
    l.phone?.includes(search) ||
    l.status?.toLowerCase().includes(search.toLowerCase())
  );

  const stats = {
    total: leads.length,
    contacted: leads.filter(l => l.status === 'Contacted').length,
    followUp: leads.filter(l => l.status === 'Follow-up').length,
    converted: leads.filter(l => l.status === 'Converted' || l.status === 'QC Approved').length
  };
  const convRate = stats.total > 0 ? ((stats.converted / stats.total) * 100).toFixed(1) : 0;

  const kanbanStages = ['New', 'Contacted', 'Follow-up', 'Interested', 'Converted'];

  return (
    <div className="page-container">
      <div className="page-header" style={{ marginBottom: 24, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 700 }}>Sales Dashboard</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: 14, marginTop: 4 }}>Manage your leads and follow-ups</p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button className="btn btn-primary" onClick={() => setShowModal(true)}>
            <Plus size={16} /> New Lead
          </button>
        </div>
      </div>

      <div className="page-body" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        {/* Stats */}
        <div className="stats-grid">
          {[
            { label: 'Total Leads', value: stats.total, icon: <Users size={20} />, color: '#6366f1' },
            { label: 'Contacted', value: stats.contacted, icon: <CheckCircle size={20} />, color: '#22c55e' },
            { label: 'Follow-ups Due', value: stats.followUp, icon: <Clock size={20} />, color: '#f59e0b' },
            { label: 'Conversion Rate', value: `${convRate}%`, icon: <TrendingUp size={20} />, color: '#38bdf8' },
          ].map((s) => (
            <div key={s.label} className="stat-card">
              <div style={{ color: s.color }}>{s.icon}</div>
              <div className="stat-value">{s.value}</div>
              <div className="stat-label">{s.label}</div>
            </div>
          ))}
        </div>

        {/* Toolbar */}
        {/* Tabs */}
        <div style={{ display: 'flex', gap: 4, borderBottom: '1px solid var(--border)', paddingBottom: '0', overflowX: 'auto' }}>
          {['All', 'Manual Leads', 'Leads Rain', 'my leads', 'Support Transferred leads'].map(tab => (
            <button key={tab} onClick={() => setActiveTab(tab)}
              style={{
                padding: '12px 20px', background: 'none', border: 'none', cursor: 'pointer',
                whiteSpace: 'nowrap',
                color: activeTab === tab ? 'var(--accent)' : 'var(--text-secondary)',
                borderBottom: `2px solid ${activeTab === tab ? 'var(--accent)' : 'transparent'}`,
                fontWeight: 600, fontSize: 14, textTransform: 'capitalize', marginBottom: '-1px',
                transition: '0.2s'
              }}>{tab}</button>
          ))}
        </div>

        {/* Toolbar */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center' }}>
          <div style={{ position: 'relative', flex: 1, minWidth: 200 }}>
            <Search size={14} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input className="input-field" placeholder="Search name, email, phone..." value={search}
              onChange={e => setSearch(e.target.value)} style={{ paddingLeft: 34 }} />
          </div>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            {['All Status', 'Newest'].map(f => (
              <button key={f} className="btn btn-secondary" style={{ background: '#fff', border: '1px solid var(--border)', fontSize: 13, padding: '8px 16px' }}>
                {f} <Filter size={12} style={{ marginLeft: 4, opacity: 0.5 }} />
              </button>
            ))}

            <div style={{ padding: '0 8px', color: 'var(--text-muted)', fontSize: 13, fontWeight: 500 }}>
              {filtered.length} Leads
            </div>

            <div style={{ width: 1, height: 24, background: 'var(--border)', margin: '0 4px' }} />

            <div style={{ display: 'flex', gap: 4 }}>
              {['table', 'kanban'].map(v => (
                <button key={v} className={`btn ${view === v ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => setView(v)} style={{ textTransform: 'capitalize', padding: '8px 16px', fontSize: 13 }}>{v}</button>
              ))}
            </div>
          </div>
        </div>

        {/* Floating Bulk Action Bar */}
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
                style={{ width: 160, height: 38, fontSize: 13, background: 'var(--bg-hover)' }}
                value={selectedTeammate}
                onChange={e => setSelectedTeammate(e.target.value)}
              >
                <option value="">Transfer to...</option>
                {teammates.map(t => <option key={t._id} value={t._id}>{t.name}</option>)}
              </select>
              <button
                className="btn btn-primary"
                style={{ height: 38, padding: '0 24px', fontSize: 13, fontWeight: 600 }}
                disabled={!selectedTeammate}
                onClick={handleBulkTransfer}
              >
                Transfer Now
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

        {/* Proposals View */}
        {activeTab === 'Proposals' && (
          <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Client</th><th>Amount</th><th>Status</th><th>Date</th><th>Action</th>
                </tr>
              </thead>
              <tbody>
                {proposals.length === 0 ? (
                  <tr><td colSpan={5} style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>No proposals found</td></tr>
                ) : proposals.map(p => (
                  <tr key={p._id}>
                    <td>
                      <div style={{ fontWeight: 600 }}>{p.clientName}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{p.clientEmail}</div>
                    </td>
                    <td>{p.currency} {p.amount}</td>
                    <td><span className={`badge ${p.status === 'Sent' ? 'badge-approved' : p.status === 'Pending Review' ? 'badge-pending' : 'badge-new'}`}>{p.status}</span></td>
                    <td style={{ color: 'var(--text-muted)', fontSize: 12 }}>{format(new Date(p.createdAt), 'MMM d, yyyy')}</td>
                    <td>
                      <div style={{ display: 'flex', gap: 8 }}>
                        {(p.status === 'Draft' || p.status === 'Rejected') && (
                          <>
                            <button className="btn btn-sm btn-secondary" onClick={() => { setSelectedProposal(p); setShowProposalModal(true); }}>Edit</button>
                            <button className="btn btn-sm btn-primary" onClick={async () => {
                              const isConfirmed = await confirm({
                                title: 'Submit Proposal',
                                message: 'Are you sure you want to submit this proposal for support review?',
                                type: 'confirm'
                              });
                              if (isConfirmed) {
                                await submitProposalForReview(p._id);
                                fetchProposals();
                              }
                            }}><Send size={14} /> Submit</button>
                          </>
                        )}
                        {p.status === 'Sent' && <span style={{ fontSize: 12, color: 'var(--text-approved)' }}>Completed</span>}
                        {p.status === 'Pending Review' && <span style={{ fontSize: 12, color: 'var(--text-pending)' }}>Reviewing...</span>}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Table View */}
        {view === 'table' && activeTab !== 'Proposals' && (
          <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
            {loading ? (
              <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>Loading leads...</div>
            ) : (
              <table className="data-table">
                <thead>
                  <tr>
                    <th style={{ width: 40 }}>
                      <input type="checkbox" checked={selectedLeads.length > 0 && selectedLeads.length === filtered.length}
                        onChange={toggleSelectAll} style={{ cursor: 'pointer' }} />
                    </th>
                    <th>Name</th><th>Email</th><th>Phone</th>
                    <th>Source</th><th>Status</th><th>Owner</th><th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.length === 0 ? (
                    <tr><td colSpan={8} style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>No leads found</td></tr>
                  ) : filtered.map(lead => (
                    <tr key={lead._id} className={selectedLeads.includes(lead._id) ? 'row-selected' : ''}>
                      <td>
                        <input type="checkbox" checked={selectedLeads.includes(lead._id)}
                          onChange={() => toggleSelectOne(lead._id)} onClick={e => e.stopPropagation()} style={{ cursor: 'pointer' }} />
                      </td>
                      <td style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{lead.name}</td>
                      <td style={{ color: 'var(--accent)' }}>{lead.email || '—'}</td>
                      <td style={{ color: 'var(--accent)' }}>{lead.stage === 'Sales' ? lead.phone : (lead.phone?.length > 5 ? lead.phone.slice(0, 3) + '****' + lead.phone.slice(-2) : '***')}</td>
                      <td style={{ color: 'var(--text-secondary)' }}>{lead.source || '—'}</td>
                      <td><span className={`badge ${statusColors[lead.status] || 'badge-new'}`}>{lead.status}</span></td>
                      <td style={{ color: 'var(--text-secondary)' }}>{lead.assignedTo?.name || '—'}</td>
                      <td>
                        <button className="btn btn-primary btn-sm" style={{ padding: '6px 20px', borderRadius: 6 }} onClick={() => navigate(`/leads/${lead._id}`)}>
                          View
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {/* Kanban View */}
        {view === 'kanban' && (
          <div className="kanban-board">
            {kanbanStages.map(stage => {
              const stageLeads = filtered.filter(l => l.status === stage);
              return (
                <div key={stage} className="kanban-column">
                  <div className="kanban-column-header">
                    <span>{stage}</span>
                    <span className="badge badge-new">{stageLeads.length}</span>
                  </div>
                  {stageLeads.map(lead => (
                    <div key={lead._id} className="kanban-card" onClick={() => navigate(`/leads/${lead._id}`)}>
                      <div style={{ fontWeight: 600, fontSize: 14 }}>{lead.name}</div>
                      <div style={{ color: 'var(--text-muted)', fontSize: 12, marginTop: 4 }}>{lead.phone}</div>
                      {lead.source && <div style={{ color: 'var(--text-secondary)', fontSize: 12, marginTop: 6 }}>📌 {lead.source}</div>}
                    </div>
                  ))}
                  {stageLeads.length === 0 && <div style={{ color: 'var(--text-muted)', fontSize: 13, textAlign: 'center', padding: '20px 0' }}>Empty</div>}
                </div>
              );
            })}
          </div>
        )}
        {/* Bulk Action Bar removed from fixed bottom */}
      </div>

      {showModal && <LeadModal onClose={() => setShowModal(false)} onSave={fetchLeads} />}
    </div>
  );
};

export default SalesDashboard;
