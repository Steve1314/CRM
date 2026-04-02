import { useState, useEffect } from 'react';
import { getLeads, getInstallation, scheduleInstallation, updateInstallation } from '../../services/api';
import { useSocket } from '../../context/SocketContext';
import { Wrench, Search, Clock, CheckCircle, Calendar, RefreshCw, ChevronDown, ChevronUp } from 'lucide-react';
import { format } from 'date-fns';
import { useNavigate } from 'react-router-dom';
import { useConfirmation } from '../../context/ConfirmationContext';

const ManageInstallations = () => {
  const [leads, setLeads] = useState([]);
  const [installMap, setInstallMap] = useState({});
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [expandedId, setExpandedId] = useState(null);
  const [rescheduleDate, setRescheduleDate] = useState('');
  const [saving, setSaving] = useState(false);
  const navigate = useNavigate();
  const socket = useSocket();
  const { showAlert } = useConfirmation();

  const fetchLeads = async () => {
    try {
      const res = await getLeads();
      const installLeads = (res.data || []).filter(l => l.stage === 'Installation');
      setLeads(installLeads);

      // Fetch Installation data (schedule dates) for each lead
      const installEntries = await Promise.all(
        installLeads.map(l => getInstallation(l._id).then(r => [l._id, r.data]).catch(() => [l._id, null]))
      );
      setInstallMap(Object.fromEntries(installEntries));
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchLeads(); }, []);

  useEffect(() => {
    if (!socket) return;
    socket.on('lead_updated', fetchLeads);
    socket.on('bulk_lead_updated', fetchLeads);
    return () => {
      socket.off('lead_updated', fetchLeads);
      socket.off('bulk_lead_updated', fetchLeads);
    };
  }, [socket]);

  const handleReschedule = async (leadId) => {
    if (!rescheduleDate) return;
    setSaving(true);
    try {
      await scheduleInstallation({ leadId, scheduleDate: rescheduleDate });
      showAlert('Success', 'Installation rescheduled successfully!');
      setExpandedId(null);
      setRescheduleDate('');
      fetchLeads();
    } catch (e) {
      showAlert('Error', e.response?.data?.message || 'Failed to reschedule');
    } finally {
      setSaving(false);
    }
  };

  const handleMarkInstalled = async (leadId) => {
    setSaving(true);
    try {
      await updateInstallation({ leadId, status: 'Installed' });
      fetchLeads();
    } catch (e) {
      showAlert('Error', 'Failed to mark as installed');
    } finally {
      setSaving(false);
    }
  };

  const filtered = leads.filter(l =>
    l.name?.toLowerCase().includes(search.toLowerCase()) ||
    l.phone?.includes(search) ||
    l.status?.toLowerCase().includes(search.toLowerCase())
  );

  const stats = {
    total: leads.length,
    scheduled: leads.filter(l => l.status === 'Installation Scheduled').length,
    installed: leads.filter(l => l.status === 'Installed').length,
  };

  return (
    <div className="page-container">
      <div className="page-header" style={{ marginBottom: 24 }}>
        <h1 style={{ fontSize: 24, fontWeight: 700 }}>Installation Queue</h1>
        <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>Manage all leads in the installation phase</p>
      </div>

      <div className="stats-grid" style={{ marginBottom: 24 }}>
        <div className="stat-card">
          <div style={{ color: 'var(--accent)' }}><Wrench size={20} /></div>
          <div className="stat-value">{stats.total}</div>
          <div className="stat-label">Total In Queue</div>
        </div>
        <div className="stat-card">
          <div style={{ color: '#f59e0b' }}><Clock size={20} /></div>
          <div className="stat-value">{stats.scheduled}</div>
          <div className="stat-label">Scheduled</div>
        </div>
        <div className="stat-card">
          <div style={{ color: '#10b981' }}><CheckCircle size={20} /></div>
          <div className="stat-value">{stats.installed}</div>
          <div className="stat-label">Completed</div>
        </div>
      </div>

      <div style={{ marginBottom: 20, position: 'relative' }}>
        <Search size={14} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
        <input className="input-field" placeholder="Search by lead name, phone, or status..." value={search}
          onChange={e => setSearch(e.target.value)} style={{ paddingLeft: 34 }} />
      </div>

      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        {loading ? (
          <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>Loading installations...</div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>Customer</th>
                <th>Phone</th>
                <th>Status</th>
                <th>Assigned To</th>
                <th>Scheduled Date</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr><td colSpan={6} style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>No installations found</td></tr>
              ) : filtered.map(lead => {
                const installRecord = installMap[lead._id];
                const schedDate = installRecord?.scheduleDate;
                const isExpanded = expandedId === lead._id;
                const isPast = schedDate && new Date(schedDate) < new Date();

                return (
                  <>
                    <tr key={lead._id} style={{ background: isExpanded ? 'var(--bg-hover)' : undefined }}>
                      <td style={{ fontWeight: 600, cursor: 'pointer', color: 'var(--accent)' }}
                        onClick={() => navigate(`/leads/${lead._id}`)}>{lead.name}</td>
                      <td>{lead.phone}</td>
                      <td>
                        <span className={`badge ${lead.status === 'Installed' ? 'badge-approved' : 'badge-installation'}`}>
                          {lead.status}
                        </span>
                      </td>
                      <td style={{ color: 'var(--text-secondary)' }}>{lead.assignedTo?.name || '—'}</td>
                      <td>
                        {schedDate ? (
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <Calendar size={14} color={isPast ? '#ef4444' : '#10b981'} />
                            <span style={{ fontSize: 13, fontWeight: 600, color: isPast ? '#ef4444' : 'var(--text-primary)' }}>
                              {format(new Date(schedDate), 'MMM d, yyyy · HH:mm')}
                            </span>
                            {isPast && <span className="badge badge-rejected" style={{ fontSize: 10 }}>Overdue</span>}
                          </div>
                        ) : (
                          <span style={{ color: 'var(--text-muted)', fontSize: 13 }}>— Not scheduled</span>
                        )}
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                          {lead.status !== 'Installed' && (
                            <>
                              <button
                                className="btn btn-sm btn-secondary"
                                style={{ display: 'flex', alignItems: 'center', gap: 4 }}
                                onClick={() => {
                                  setExpandedId(isExpanded ? null : lead._id);
                                  setRescheduleDate('');
                                }}
                              >
                                <RefreshCw size={12} />
                                {schedDate ? 'Reschedule' : 'Schedule'}
                                {isExpanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                              </button>
                              <button
                                className="btn btn-sm btn-success"
                                style={{ background: '#10b981', color: '#fff' }}
                                onClick={() => handleMarkInstalled(lead._id)}
                                disabled={saving}
                              >
                                <CheckCircle size={12} /> Installed
                              </button>
                            </>
                          )}
                          {lead.status === 'Installed' && (
                            <span style={{ fontSize: 12, color: '#10b981', fontWeight: 600 }}>✓ Completed</span>
                          )}
                        </div>
                      </td>
                    </tr>

                    {/* Inline reschedule row */}
                    {isExpanded && (
                      <tr key={`${lead._id}-reschedule`}>
                        <td colSpan={6} style={{ background: '#f8fafc', padding: '12px 20px', borderTop: '1px dashed var(--border)' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                            <Calendar size={16} color="var(--accent)" />
                            <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>
                              {schedDate ? 'Update Schedule:' : 'Set Schedule Date:'}
                            </span>
                            <input
                              type="datetime-local"
                              className="input-field"
                              style={{ maxWidth: 240, fontSize: 13 }}
                              value={rescheduleDate}
                              onChange={e => setRescheduleDate(e.target.value)}
                            />
                            <button
                              className="btn btn-primary btn-sm"
                              onClick={() => handleReschedule(lead._id)}
                              disabled={!rescheduleDate || saving}
                            >
                              {saving ? 'Saving...' : 'Confirm'}
                            </button>
                            <button className="btn btn-secondary btn-sm" onClick={() => setExpandedId(null)}>
                              Cancel
                            </button>
                          </div>
                        </td>
                      </tr>
                    )}
                  </>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

export default ManageInstallations;
