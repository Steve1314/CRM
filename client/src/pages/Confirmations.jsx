import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getConfirmations, deleteConfirmation, submitConfirmationForReview, sendConfirmationEmail, getEmailTemplates } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { useConfirmation } from '../context/ConfirmationContext';
import { Plus, Search, Edit, Trash2, Send, CheckCircle, Eye, FileCheck } from 'lucide-react';
import ConfirmationModal from '../components/ConfirmationModal';
import { format } from 'date-fns';

const PLACEHOLDER_LABELS = {
  clientName: 'Client Name',
  amount: 'Total Amount',
  currency: 'Currency',
  salesPerson: 'Sales Agent Name',
  details: 'Confirmation Details',
  address: 'Service Address',
};

const Confirmations = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const socket = useSocket();
  const { confirm, showAlert } = useConfirmation();

  const [confirmations, setConfirmations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [selectedConfirmation, setSelectedConfirmation] = useState(null);

  // Send modal state
  const [showSendModal, setShowSendModal] = useState(false);
  const [templates, setTemplates] = useState([]);
  const [selectedTemplate, setSelectedTemplate] = useState('');
  const [fromEmail, setFromEmail] = useState(user?.email || '');
  const [placeholderValues, setPlaceholderValues] = useState({});
  const [previewHtml, setPreviewHtml] = useState('');
  const [showPreview, setShowPreview] = useState(false);

  const [emailConfigs, setEmailConfigs] = useState([]);

  // ── Data fetching ──────────────────────────────────────────
  const fetchConfirmations = async () => {
    try {
      const res = await getConfirmations();
      setConfirmations(res.data);
    } catch (err) {
      console.error('Failed to fetch confirmations', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchConfirmations();
    getEmailTemplates().then(res => setTemplates(res.data));
    
    import('../services/api').then(api => {
      api.getEmailConfig().then(res => {
        setEmailConfigs(res.data);
        const def = res.data.find(c => c.isDefault) || res.data[0];
        if (def) setFromEmail(def.auth.user);
      });
    });
  }, []);

  useEffect(() => {
    if (!socket) return;
    socket.on('confirmation_updated', fetchConfirmations);
    socket.on('confirmation_created', fetchConfirmations);
    socket.on('confirmation_deleted', fetchConfirmations);
    return () => {
      socket.off('confirmation_updated', fetchConfirmations);
      socket.off('confirmation_created', fetchConfirmations);
      socket.off('confirmation_deleted', fetchConfirmations);
    };
  }, [socket]);

  // ── Template logic ─────────────────────────────────────────
  useEffect(() => {
    if (!selectedTemplate || !selectedConfirmation) return;
    const tmpl = templates.find(t => t._id === selectedTemplate);
    if (!tmpl) return;

    const matches = [...tmpl.body.matchAll(/{{(\w+)}}/g)];
    const keys = [...new Set(matches.map(m => m[1]))];

    const autoFill = {
      clientName: selectedConfirmation.clientName || '',
      amount: String(selectedConfirmation.totalAmount || ''),
      currency: selectedConfirmation.currency || 'INR',
      salesPerson: selectedConfirmation.salesPerson?.name || '',
      details: selectedConfirmation.details || '',
      address: [
        selectedConfirmation.address,
        selectedConfirmation.city,
        selectedConfirmation.state,
        selectedConfirmation.zipCode,
      ].filter(Boolean).join(', '),
    };

    const filled = {};
    keys.forEach(k => { filled[k] = autoFill[k] !== undefined ? autoFill[k] : ''; });
    setPlaceholderValues(filled);
    setShowPreview(false);
  }, [selectedTemplate, selectedConfirmation]);

  useEffect(() => {
    if (!selectedTemplate) { setPreviewHtml(''); return; }
    const tmpl = templates.find(t => t._id === selectedTemplate);
    if (!tmpl) return;

    let html = tmpl.body;
    Object.entries(placeholderValues).forEach(([k, v]) => {
      const replacement = v ? v : `<span style="background:#fef9c3;color:#b45309;padding:0 2px;">[${k}]</span>`;
      html = html.replace(new RegExp(`{{${k}}}`, 'g'), replacement);
    });
    setPreviewHtml(html);
  }, [placeholderValues, selectedTemplate, templates]);

  // ── Handlers ───────────────────────────────────────────────
  const openSendModal = (c) => {
    setSelectedConfirmation(c);
    setSelectedTemplate('');
    setPlaceholderValues({});
    setPreviewHtml('');
    setShowPreview(false);
    setShowSendModal(true);
  };

  const handleSubmitReview = async (id) => {
    try {
      await submitConfirmationForReview(id);
      showAlert('Success', 'Confirmation submitted for review');
      fetchConfirmations();
    } catch (err) {
      showAlert('Error', 'Failed to submit: ' + (err.response?.data?.message || err.message));
    }
  };

  const handleSendEmail = async () => {
    if (!selectedTemplate || !fromEmail)
      return showAlert('Missing Info', 'Template and From Email are required');
    try {
      await sendConfirmationEmail(selectedConfirmation._id, selectedTemplate, fromEmail, placeholderValues);
      showAlert('Success', 'Confirmation sent successfully');
      setShowSendModal(false);
      fetchConfirmations();
    } catch (err) {
      showAlert('Error', 'Failed to send: ' + (err.response?.data?.message || err.message));
    }
  };

  const handleDelete = async (id) => {
    const ok = await confirm({
      title: 'Delete Confirmation',
      message: 'Are you sure you want to delete this confirmation?',
      type: 'danger',
    });
    if (!ok) return;
    try {
      await deleteConfirmation(id);
      fetchConfirmations();
    } catch (err) {
      showAlert('Error', 'Failed to delete: ' + (err.response?.data?.message || err.message));
    }
  };

  const filtered = confirmations.filter(c =>
    (c.clientName || '').toLowerCase().includes(search.toLowerCase()) ||
    (c.clientEmail || '').toLowerCase().includes(search.toLowerCase()) ||
    (c.companyName || '').toLowerCase().includes(search.toLowerCase()) ||
    (c.pseudoName || '').toLowerCase().includes(search.toLowerCase()) ||
    (c.idProcess || '').toLowerCase().includes(search.toLowerCase())
  );

  const getStatusBadge = (status) => {
    const map = {
      Draft: <span className="badge badge-pending">Draft</span>,
      'Pending Review': <span className="badge" style={{ background: '#f59e0b22', color: '#f59e0b' }}>Pending Review</span>,
      Approved: <span className="badge badge-approved">Approved</span>,
      Sent: <span className="badge badge-approved">Sent</span>,
      Rejected: <span className="badge badge-rejected">Rejected</span>,
    };
    return map[status] || <span className="badge">{status}</span>;
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1 style={{ fontSize: 28, fontWeight: 800, letterSpacing: '-0.03em' }}>Sales Confirmations</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: 14, marginTop: 4 }}>Manage and track order confirmations</p>
        </div>
        {user.role !== 'Support' && (
          <button className="btn btn-primary" onClick={() => { setSelectedConfirmation(null); setShowModal(true); }} style={{ borderRadius: 12, padding: '10px 24px', fontWeight: 600 }}>
            <Plus size={18} /> New Confirmation
          </button>
        )}
      </div>

      <div className="page-body" style={{ display: 'flex', flexDirection: 'column', gap: 24, marginTop: 30 }}>
        <div style={{ position: 'relative', maxWidth: 550 }}>
          <Search size={18} style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', opacity: 0.7 }} />
          <input className="input-field" placeholder="Search by name, email, business, pseudo or ID-Process..." value={search}
            onChange={e => setSearch(e.target.value)} style={{ paddingLeft: 44, height: 48, borderRadius: 14, fontSize: 15 }} />
        </div>

        <div className="card" style={{ padding: 0, overflow: 'hidden', border: '1px solid var(--border)', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)', borderRadius: 16 }}>
          {loading ? (
            <div style={{ padding: 60, textAlign: 'center', color: 'var(--text-muted)' }}>
                <div className="spinner" style={{ marginBottom: 16 }}></div>
                Loading confirmations...
            </div>
          ) : (
            <table className="data-table">
              <thead>
                <tr style={{ background: 'var(--bg-hover)' }}>
                  <th style={{ padding: '16px 24px' }}>Conf #</th>
                  <th>Business Name</th>
                  <th>Client</th>
                  <th>Pseudo / Agent</th>
                  <th>ID-Process</th>
                  <th>Total Chg</th>
                  <th>Status</th>
                  <th>Date</th>
                  <th style={{ textAlign: 'right', paddingRight: 24 }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr><td colSpan={9} style={{ textAlign: 'center', padding: 60, color: 'var(--text-muted)', fontSize: 15 }}>No confirmations found matching your criteria</td></tr>
                ) : filtered.map(c => (
                  <tr key={c._id} className="table-row-hover">
                    <td style={{ padding: '16px 24px' }}>
                        <div style={{ fontWeight: 700, color: 'var(--accent)', fontSize: 14 }}>{c.confirmationNumber || '—'}</div>
                    </td>
                    <td>
                        <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{c.companyName || '—'}</div>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{c.industry || '—'}</div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{c.clientName}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{c.clientEmail}</div>
                    </td>
                    <td>
                        <div style={{ fontWeight: 500 }}>{c.pseudoName || '—'}</div>
                        <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{c.salesPerson?.name || '—'}</div>
                    </td>
                    <td>
                        <div style={{ fontWeight: 600, color: 'var(--accent)' }}>{c.idProcess || '—'}</div>
                    </td>
                    <td style={{ fontWeight: 700 }}>${c.totalAmount?.toFixed(2) || '0.00'}</td>
                    <td>{getStatusBadge(c.status)}</td>
                    <td style={{ fontSize: 12, color: 'var(--text-muted)' }}>{format(new Date(c.createdAt), 'MMM d, yyyy')}</td>
                    <td style={{ textAlign: 'right', paddingRight: 24 }}>
                      <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                        <button className="btn-icon-sm" onClick={() => navigate(`/confirmations/${c._id}`)} title="View Details" style={{ color: 'var(--accent)', background: 'var(--accent-light)' }}><Eye size={16} /></button>
                        {(c.status === 'Draft' || c.status === 'Rejected') && user.role === 'Sales' && (
                          <>
                            <button className="btn-icon-sm" onClick={() => { setSelectedConfirmation(c); setShowModal(true); }} style={{ color: 'var(--text-primary)', background: 'var(--bg-hover)' }}><Edit size={16} /></button>
                            <button className="btn-icon-sm" onClick={() => handleSubmitReview(c._id)} title="Submit for Review" style={{ color: '#fff', background: 'var(--accent)' }}><Send size={16} /></button>
                            <button className="btn-icon-sm" onClick={() => handleDelete(c._id)} style={{ color: 'var(--danger)', background: 'rgba(239, 68, 68, 0.1)' }}><Trash2 size={16} /></button>
                          </>
                        )}
                        {c.status === 'Pending Review' && (user.role === 'Support' || user.role === 'Admin') && (
                          <>
                            <button className="btn btn-sm btn-secondary" onClick={() => { setSelectedConfirmation(c); setShowModal(true); }} style={{ height: 32 }}><Edit size={14} /> Review</button>
                            <button className="btn btn-sm btn-primary" onClick={() => openSendModal(c)} style={{ height: 32 }}><Send size={14} /> Send</button>
                          </>
                        )}
                        {c.status === 'Sent' && <CheckCircle size={20} style={{ color: '#10b981' }} title="Sent to Customer" />}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {showModal && (
        <ConfirmationModal
          isOpen={showModal}
          onClose={() => setShowModal(false)}
          onSave={fetchConfirmations}
          confirmation={selectedConfirmation}
        />
      )}

      {showSendModal && selectedConfirmation && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: showPreview ? 1000 : 540, width: '95%', maxHeight: '94vh', overflow: 'hidden', borderRadius: 20, padding: 0, display: 'flex', flexDirection: 'column', background: 'var(--bg-card)' }}>
            <div style={{ padding: '20px 28px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'linear-gradient(to right, var(--bg-card), var(--bg-hover))' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{ background: 'var(--accent)', color: '#fff', borderRadius: 10, padding: 8, display: 'flex' }}><Send size={20} /></div>
                <div>
                  <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>Send Confirmation</h2>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Drafting for {selectedConfirmation.confirmationNumber}</div>
                </div>
              </div>
              <button onClick={() => setShowSendModal(false)} style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)', fontSize: 18 }}>✕</button>
            </div>

            <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
              <div style={{ flex: showPreview ? '0 0 380px' : '1', padding: '28px', borderRight: showPreview ? '1px solid var(--border)' : 'none', display: 'flex', flexDirection: 'column', gap: 24, overflowY: 'auto' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div style={{ display: 'flex', borderBottom: '1px solid var(--border)', paddingBottom: 10, alignItems: 'center' }}>
                    <span style={{ width: 60, fontSize: 13, color: 'var(--text-muted)' }}>From:</span>
                    <select value={fromEmail} onChange={e => setFromEmail(e.target.value)} style={{ flex: 1, border: 'none', background: 'transparent', outline: 'none', fontSize: 14, fontWeight: 600 }}>
                      {emailConfigs.map(cfg => <option key={cfg._id} value={cfg.auth.user}>{cfg.auth.user}</option>)}
                    </select>
                  </div>
                  <div style={{ display: 'flex', borderBottom: '1px solid var(--border)', paddingBottom: 10, alignItems: 'center' }}>
                    <span style={{ width: 60, fontSize: 13, color: 'var(--text-muted)' }}>To:</span>
                    <span style={{ fontSize: 14, fontWeight: 600 }}>{selectedConfirmation.clientEmail}</span>
                  </div>
                </div>

                <div className="form-group" style={{ background: 'var(--bg-hover)', borderRadius: 12, padding: 16 }}>
                  <label className="form-label" style={{ fontWeight: 600, fontSize: 13 }}>Choose Template</label>
                  <select className="input-field" value={selectedTemplate} onChange={e => setSelectedTemplate(e.target.value)} style={{ marginTop: 8 }}>
                    <option value="">Select a template...</option>
                    {templates.map(t => <option key={t._id} value={t._id}>{t.name}</option>)}
                  </select>
                </div>

                {selectedTemplate && (
                   <button type="button" className="btn btn-secondary" onClick={() => setShowPreview(!showPreview)} style={{ marginTop: 'auto', borderRadius: 12 }}>
                     <Eye size={18} /> {showPreview ? 'Hide Preview' : 'Show Preview'}
                   </button>
                )}
              </div>

              {showPreview && (
                <div style={{ flex: 1, background: '#f8fafc', padding: '32px', overflowY: 'auto' }}>
                  <div style={{ background: '#fff', borderRadius: 12, border: '1px solid #e2e8f0', padding: '40px', minHeight: 400 }} dangerouslySetInnerHTML={{ __html: previewHtml }} />
                </div>
              )}
            </div>

            <div style={{ padding: '20px 28px', borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'flex-end' }}>
              <button className="btn btn-primary" onClick={handleSendEmail} disabled={!selectedTemplate || !fromEmail} style={{ borderRadius: 12, padding: '10px 32px', fontWeight: 700 }}>
                <Send size={18} /> Send Confirmation
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Confirmations;
