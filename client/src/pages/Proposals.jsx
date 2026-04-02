import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getProposals, deleteProposal, submitProposalForReview, sendProposalEmail, getEmailTemplates, previewProposalEmail } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { useConfirmation } from '../context/ConfirmationContext';
import { Plus, Search, Edit, Trash2, Send, CheckCircle, Eye } from 'lucide-react';
import ProposalModal from '../components/ProposalModal';
import { format } from 'date-fns';

const PLACEHOLDER_LABELS = {
  clientName: 'Client Name',
  amount: 'Total Amount',
  currency: 'Currency',
  salesPerson: 'Sales Agent Name',
  details: 'Proposal Details',
  address: 'Service Address',
};

const Proposals = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const socket = useSocket();
  const { confirm, showAlert } = useConfirmation();

  const [proposals, setProposals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [selectedProposal, setSelectedProposal] = useState(null);

  // Send modal state
  const [showSendModal, setShowSendModal] = useState(false);
  const [templates, setTemplates] = useState([]);
  const [selectedTemplate, setSelectedTemplate] = useState('');
  const [fromEmail, setFromEmail] = useState(user?.email || '');
  const [placeholderValues, setPlaceholderValues] = useState({});
  const [customSubject, setCustomSubject] = useState('');
  const [customHtml, setCustomHtml] = useState('');
  const [showPreview, setShowPreview] = useState(false);
  const [previewMode, setPreviewMode] = useState('preview'); // 'preview' | 'code'

  const [emailConfigs, setEmailConfigs] = useState([]);

  // ── Data fetching ──────────────────────────────────────────
  const fetchProposals = async () => {
    try {
      const res = await getProposals();
      setProposals(res.data);
    } catch (err) {
      console.error('Failed to fetch proposals', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProposals();
    getEmailTemplates().then(res => setTemplates(res.data));

    import('../services/api').then(api => {
      api.getEmailConfig().then(res => {
        setEmailConfigs(res.data);
        // Default fromEmail to the primary one if available
        const def = res.data.find(c => c.isDefault) || res.data[0];
        if (def) setFromEmail(def.auth.user);
      });
    });
  }, []);

  useEffect(() => {
    if (!socket) return;
    socket.on('proposal_updated', fetchProposals);
    socket.on('proposal_created', fetchProposals);
    socket.on('proposal_deleted', fetchProposals);
    return () => {
      socket.off('proposal_updated', fetchProposals);
      socket.off('proposal_created', fetchProposals);
      socket.off('proposal_deleted', fetchProposals);
    };
  }, [socket]);

  // ── When template changes, extract & pre-fill placeholders ─
  useEffect(() => {
    if (!selectedTemplate || !selectedProposal) return;
    const tmpl = templates.find(t => t._id === selectedTemplate);
    if (!tmpl) return;

    const matches = [...tmpl.body.matchAll(/{{(\w+)}}/g)];
    const keys = [...new Set(matches.map(m => m[1]))];

    const autoFill = {
      clientName: selectedProposal.clientName || '',
      amount: String(selectedProposal.totalAmount || ''),
      currency: selectedProposal.currency || 'INR',
      salesPerson: selectedProposal.salesPerson?.name || '',
      details: selectedProposal.details || '',
      address: [
        selectedProposal.address,
        selectedProposal.city,
        selectedProposal.state,
        selectedProposal.zipCode,
      ].filter(Boolean).join(', '),
    };

    const filled = {};
    keys.forEach(k => { filled[k] = autoFill[k] !== undefined ? autoFill[k] : ''; });
    setPlaceholderValues(filled);
    setShowPreview(false);
  }, [selectedTemplate, selectedProposal]);

  // ── Build live preview whenever placeholder values change ──
  useEffect(() => {
    if (!selectedTemplate || !selectedProposal) { 
      setCustomSubject('');
      setCustomHtml('');
      return; 
    }
    const fetchPreview = async () => {
      try {
        const res = await previewProposalEmail(selectedProposal._id, selectedTemplate, placeholderValues);
        setCustomSubject(res.data.subject);
        setCustomHtml(res.data.html);
      } catch (err) {
        console.error('Failed to preview email', err);
      }
    };
    const timer = setTimeout(fetchPreview, 400); // debounce API call
    return () => clearTimeout(timer);
  }, [placeholderValues, selectedTemplate, selectedProposal]);

  // ── Handlers ───────────────────────────────────────────────
  const openSendModal = (p) => {
    setSelectedProposal(p);
    setSelectedTemplate('');
    setPlaceholderValues({});
    setCustomSubject('');
    setCustomHtml('');
    setShowPreview(false);
    setPreviewMode('preview');
    setShowSendModal(true);
  };

  const handleSubmitReview = async (id) => {
    try {
      await submitProposalForReview(id);
      showAlert('Success', 'Proposal submitted for review');
      fetchProposals();
    } catch (err) {
      showAlert('Error', 'Failed to submit: ' + (err.response?.data?.message || err.message));
    }
  };

  const handleSendEmail = async () => {
    if (!selectedTemplate || !fromEmail)
      return showAlert('Missing Info', 'Template and From Email are required');
    try {
      await sendProposalEmail(selectedProposal._id, selectedTemplate, fromEmail, placeholderValues, customSubject, customHtml);
      showAlert('Success', 'Proposal sent successfully');
      setShowSendModal(false);
      fetchProposals();
    } catch (err) {
      showAlert('Error', 'Failed to send: ' + (err.response?.data?.message || err.message));
    }
  };

  const handleDelete = async (id) => {
    const ok = await confirm({
      title: 'Delete Proposal',
      message: 'Are you sure you want to delete this proposal?',
      type: 'danger',
    });
    if (!ok) return;
    try {
      await deleteProposal(id);
      fetchProposals();
    } catch (err) {
      showAlert('Error', 'Failed to delete: ' + (err.response?.data?.message || err.message));
    }
  };

  // ── Helpers ────────────────────────────────────────────────
  const filtered = proposals.filter(p =>
    (p.clientName || '').toLowerCase().includes(search.toLowerCase()) ||
    (p.clientEmail || '').toLowerCase().includes(search.toLowerCase()) ||
    (p.companyName || '').toLowerCase().includes(search.toLowerCase()) ||
    (p.pseudoName || '').toLowerCase().includes(search.toLowerCase())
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

  // ── Render ─────────────────────────────────────────────────
  return (
    <div className="page-container detail-page">
      <div className="page-header">
        <div>
          <h1 style={{ fontSize: 28, fontWeight: 800, letterSpacing: '-0.03em' }}>Proposals</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: 14, marginTop: 4 }}>Manage and track customer proposals</p>
        </div>
        {user.role !== 'Support' && (
          <button className="btn btn-primary" onClick={() => { setSelectedProposal(null); setShowModal(true); }} style={{ borderRadius: 12, padding: '10px 24px', fontWeight: 600 }}>
            <Plus size={18} /> New Proposal
          </button>
        )}
      </div>

      <div className="page-body" style={{ display: 'flex', flexDirection: 'column', gap: 24, marginTop: 30 }}>
        {/* Search */}
        <div style={{ position: 'relative', maxWidth: 500 }}>
          <Search size={18} style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', opacity: 0.7 }} />
          <input className="input-field" placeholder="Search by name, email, business or pseudo..." value={search}
            onChange={e => setSearch(e.target.value)} style={{ paddingLeft: 44, height: 48, borderRadius: 14, fontSize: 15 }} />
        </div>

        {/* Table */}
        <div className="card" style={{ padding: 0, overflow: 'hidden', border: '1px solid var(--border)', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)', borderRadius: 16 }}>
          {loading ? (
            <div style={{ padding: 60, textAlign: 'center', color: 'var(--text-muted)' }}>
              <div className="spinner" style={{ marginBottom: 16 }}></div>
              Loading proposals...
            </div>
          ) : (
            <table className="data-table">
              <thead>
                <tr style={{ background: 'var(--bg-hover)' }}>
                  <th style={{ padding: '16px 24px' }}>Proposal #</th>
                  <th>Business Name</th>
                  <th>Client</th>
                  <th>Pseudo Name</th>
                  <th>Monthly Chg</th>
                  <th>Status</th>
                  <th>Date</th>
                  <th style={{ textAlign: 'right', paddingRight: 24 }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr><td colSpan={8} style={{ textAlign: 'center', padding: 60, color: 'var(--text-muted)', fontSize: 15 }}>No proposals found matching your criteria</td></tr>
                ) : filtered.map(p => (
                  <tr key={p._id} className="table-row-hover">
                    <td style={{ padding: '16px 24px' }}>
                      <div style={{ fontWeight: 700, color: 'var(--accent)', fontSize: 14 }}>{p.proposalNumber || '—'}</div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{p.companyName || '—'}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{p.industry || 'General Business'}</div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{p.clientName}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{p.clientEmail}</div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 500 }}>{p.pseudoName || '—'}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Ext: {p.extensionNumber || 'N/A'}</div>
                    </td>
                    <td style={{ fontWeight: 700, color: 'var(--text-primary)' }}>${p.totalAmount?.toFixed(2) || '0.00'}</td>
                    <td>{getStatusBadge(p.status)}</td>
                    <td style={{ fontSize: 12, color: 'var(--text-muted)' }}>{format(new Date(p.createdAt), 'MMM d, yyyy')}</td>
                    <td style={{ textAlign: 'right', paddingRight: 24 }}>
                      <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                        <button className="btn-icon-sm" onClick={() => navigate(`/proposals/${p._id}`)} title="View Details" style={{ color: 'var(--accent)', background: 'var(--accent-light)' }}><Eye size={16} /></button>
                        {(p.status === 'Draft' || p.status === 'Rejected') && user.role === 'Sales' && (
                          <>
                            <button className="btn-icon-sm" onClick={() => { setSelectedProposal(p); setShowModal(true); }} style={{ color: 'var(--text-primary)', background: 'var(--bg-hover)' }}><Edit size={16} /></button>
                            <button className="btn-icon-sm" onClick={() => handleSubmitReview(p._id)} title="Submit for Review" style={{ color: '#fff', background: 'var(--accent)' }}><Send size={16} /></button>
                            <button className="btn-icon-sm" onClick={() => handleDelete(p._id)} style={{ color: 'var(--danger)', background: 'rgba(239, 68, 68, 0.1)' }}><Trash2 size={16} /></button>
                          </>
                        )}
                        {p.status === 'Pending Review' && (user.role === 'Support' || user.role === 'Admin') && (
                          <>
                            <button className="btn btn-sm btn-secondary" onClick={() => { setSelectedProposal(p); setShowModal(true); }} style={{ height: 32 }}><Edit size={14} /> Review</button>
                            <button className="btn btn-sm btn-primary" onClick={() => openSendModal(p)} style={{ height: 32 }}><Send size={14} /> Send</button>
                          </>
                        )}
                        {p.status === 'Sent' && <CheckCircle size={20} style={{ color: '#10b981' }} title="Sent to Customer" />}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Proposal Create/Edit Modal */}
      {showModal && (
        <ProposalModal
          isOpen={showModal}
          onClose={() => setShowModal(false)}
          onSave={fetchProposals}
          proposal={selectedProposal}
        />
      )}

      {/* ── Send Proposal Modal ── */}
      {showSendModal && selectedProposal && (
        <div className="modal-overlay">
          <div
            className="modal-content"
            style={{
              maxWidth: showPreview ? 1000 : 540,
              width: '95%',
              maxHeight: '94vh',
              overflow: 'hidden',
              borderRadius: 20,
              padding: 0,
              display: 'flex',
              flexDirection: 'column',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
              transition: 'max-width 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
              background: 'var(--bg-card)',
            }}
          >
            {/* Header: Email Composer Style */}
            <div style={{
              padding: '20px 28px',
              borderBottom: '1px solid var(--border)',
              display: 'flex', justifyContent: 'space-between', alignItems: 'center',
              background: 'linear-gradient(to right, var(--bg-card), var(--bg-hover))',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{ background: 'var(--accent)', color: '#fff', borderRadius: 10, padding: 8, display: 'flex' }}>
                  <Send size={20} />
                </div>
                <div>
                  <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700, letterSpacing: '-0.02em' }}>Send Proposal</h2>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2, display: 'flex', alignItems: 'center', gap: 4 }}>
                    Drafting message for <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{selectedProposal.proposalNumber}</span>
                  </div>
                </div>
              </div>
              <button
                onClick={() => setShowSendModal(false)}
                style={{ background: 'transparent', border: 'none', borderRadius: '50%', width: 36, height: 36, cursor: 'pointer', color: 'var(--text-secondary)', fontSize: 18, display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'background 0.2s' }}
                onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-hover)'}
                onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
              >✕</button>
            </div>

            {/* Content Area */}
            <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>

              {/* Left Column: Form / Editor */}
              <div style={{
                flex: showPreview ? '0 0 380px' : '1',
                padding: '28px',
                borderRight: showPreview ? '1px solid var(--border)' : 'none',
                display: 'flex', flexDirection: 'column', gap: 24,
                overflowY: 'auto',
                background: 'var(--bg-card)',
              }}>

                {/* Recipients Section */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div style={{ display: 'flex', borderBottom: '1px solid var(--border)', paddingBottom: 10, alignItems: 'center' }}>
                    <span style={{ width: 60, fontSize: 13, color: 'var(--text-muted)', fontWeight: 500 }}>From:</span>
                    <select
                      value={fromEmail}
                      onChange={e => setFromEmail(e.target.value)}
                      style={{ flex: 1, border: 'none', background: 'transparent', outline: 'none', fontSize: 14, color: 'var(--text-primary)', fontWeight: 600, cursor: 'pointer' }}
                    >
                      {emailConfigs.length === 0 && <option value="">No configured emails found</option>}
                      {emailConfigs.map(cfg => (
                        <option key={cfg._id} value={cfg.auth.user}>{cfg.auth.user} {cfg.isDefault ? '(Default)' : ''}</option>
                      ))}
                    </select>
                  </div>
                  <div style={{ display: 'flex', borderBottom: '1px solid var(--border)', paddingBottom: 10, alignItems: 'center' }}>
                    <span style={{ width: 60, fontSize: 13, color: 'var(--text-muted)', fontWeight: 500 }}>To:</span>
                    <span style={{ fontSize: 14, color: 'var(--text-primary)', fontWeight: 600 }}>{selectedProposal.clientEmail}</span>
                  </div>
                  <div style={{ display: 'flex', borderBottom: '1px solid var(--border)', paddingBottom: 10, alignItems: 'center' }}>
                    <span style={{ width: 60, fontSize: 13, color: 'var(--text-muted)', fontWeight: 500 }}>Subject:</span>
                    <span style={{ fontSize: 14, color: 'var(--text-secondary)', fontStyle: 'italic' }}>
                      {templates.find(t => t._id === selectedTemplate)?.subject.replace(/{{clientName}}/g, selectedProposal.clientName) || '(Select a template)'}
                    </span>
                  </div>
                </div>

                {/* Template & Placeholders */}
                <div style={{ background: 'var(--bg-hover)', borderRadius: 16, padding: 20, display: 'flex', flexDirection: 'column', gap: 20 }}>
                  <div className="form-group">
                    <label className="form-label" style={{ fontWeight: 600, fontSize: 13, color: 'var(--text-primary)', marginBottom: 8, display: 'block' }}>Choose Template</label>
                    <select
                      className="input-field"
                      value={selectedTemplate}
                      onChange={e => setSelectedTemplate(e.target.value)}
                      style={{ fontSize: 14, height: 42, borderRadius: 10 }}
                    >
                      <option value="">Select an email template...</option>
                      {templates.map(t => <option key={t._id} value={t._id}>{t.name} (ID: {t._id.slice(-4)})</option>)}
                    </select>
                  </div>

                  {selectedTemplate && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 4 }}>
                        <div style={{ flex: 1, height: 1, background: 'var(--border)' }}></div>
                        <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>Personalize Content</span>
                        <div style={{ flex: 1, height: 1, background: 'var(--border)' }}></div>
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                        {Object.entries(placeholderValues).map(([key, val]) => (
                          <div key={key} className="form-group">
                            <label className="form-label" style={{ fontWeight: 600, fontSize: 12, marginBottom: 6, display: 'flex', justifyContent: 'space-between', color: 'var(--text-secondary)' }}>
                              <span>{PLACEHOLDER_LABELS[key] || key}</span>
                              <span style={{ color: 'var(--accent)', fontSize: 10, fontFamily: 'monospace', opacity: 0.6 }}>{`{${key}}`}</span>
                            </label>
                            {key === 'details' ? (
                              <textarea
                                className="input-field" rows={4} value={val}
                                onChange={e => setPlaceholderValues(prev => ({ ...prev, [key]: e.target.value }))}
                                style={{ fontSize: 13, borderRadius: 10, padding: '10px 12px' }}
                              />
                            ) : (
                              <input
                                className="input-field" value={val}
                                onChange={e => setPlaceholderValues(prev => ({ ...prev, [key]: e.target.value }))}
                                style={{ fontSize: 13, borderRadius: 10, height: 40, padding: '0 12px' }}
                              />
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {selectedTemplate && (
                  <button
                    type="button"
                    className="btn"
                    onClick={() => { setShowPreview(v => !v); setPreviewMode('preview'); }}
                    style={{
                      marginTop: 'auto',
                      background: showPreview ? 'var(--accent)' : 'transparent',
                      color: showPreview ? '#fff' : 'var(--accent)',
                      border: '1px solid var(--accent)',
                      borderRadius: 12,
                      padding: '12px',
                      display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                      fontWeight: 600,
                      transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)'
                    }}
                  >
                    <Eye size={18} /> {showPreview ? 'Hide Live Preview' : 'Show Live Preview'}
                  </button>
                )}
              </div>

              {/* Right Column: Live Preview Area */}
              {showPreview && (
                <div style={{
                  flex: 1,
                  background: '#f8fafc',
                  padding: '32px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 16,
                  overflowY: 'auto',
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ display: 'flex', gap: 10 }}>
                      <button 
                        className="btn btn-sm"
                        style={{ background: previewMode === 'preview' ? 'var(--accent)' : 'var(--bg-hover)', color: previewMode === 'preview' ? '#fff' : 'var(--text-secondary)' }}
                        onClick={() => setPreviewMode('preview')}
                      >
                        Visual Preview
                      </button>
                      <button 
                        className="btn btn-sm"
                        style={{ background: previewMode === 'code' ? 'var(--accent)' : 'var(--bg-hover)', color: previewMode === 'code' ? '#fff' : 'var(--text-secondary)' }}
                        onClick={() => setPreviewMode('code')}
                      >
                        Edit HTML Base
                      </button>
                    </div>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#ff5f57' }}></div>
                      <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#ffbd2e' }}></div>
                      <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#27c93f' }}></div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <label style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-secondary)' }}>Subject Line</label>
                    <input 
                      type="text" 
                      className="input-field" 
                      value={customSubject} 
                      onChange={e => setCustomSubject(e.target.value)}
                      style={{ padding: '10px 14px', fontSize: 14, fontWeight: 600, border: '1px solid #e2e8f0', background: '#fff' }}
                    />
                  </div>

                  {previewMode === 'preview' ? (
                    <div
                      style={{
                        flex: 1,
                        background: '#fff',
                        borderRadius: 12,
                        boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05), 0 2px 4px -1px rgba(0,0,0,0.03)',
                        border: '1px solid #e2e8f0',
                        padding: '40px',
                        overflowY: 'auto',
                        minHeight: 400,
                        color: '#1e293b'
                      }}
                      dangerouslySetInnerHTML={{ __html: customHtml }}
                    />
                  ) : (
                    <textarea
                      value={customHtml}
                      onChange={e => setCustomHtml(e.target.value)}
                      style={{
                        flex: 1,
                        background: '#1e1e1e', // VSCode dark flavor
                        color: '#d4d4d4',
                        borderRadius: 12,
                        border: '1px solid #e2e8f0',
                        padding: '20px',
                        fontFamily: "'Fira Code', 'Courier New', Courier, monospace",
                        fontSize: 13,
                        lineHeight: 1.5,
                        resize: 'none',
                        outline: 'none',
                        minHeight: 400,
                      }}
                    />
                  )}

                  <div style={{ textAlign: 'center', fontSize: 11, color: '#94a3b8', marginTop: 'auto', paddingTop: 20 }}>
                    <ShieldCheck size={12} style={{ verticalDependencies: 'middle', marginRight: 4, display: 'inline' }} />
                    This is a secure transmission. The actual email will be sent via {fromEmail}.
                  </div>
                </div>
              )}
            </div>

            {/* Sticky Footer */}
            <div style={{
              padding: '24px 32px',
              borderTop: '1px solid var(--border)',
              background: 'var(--bg-card)',
              display: 'flex', justifyContent: 'space-between', alignItems: 'center',
              borderRadius: '0 0 20px 20px',
              boxShadow: '0 -4px 6px -1px rgba(0,0,0,0.02)'
            }}>
              <button
                className="btn btn-secondary"
                onClick={() => setShowSendModal(false)}
                style={{ borderRadius: 12, padding: '12px 28px', fontWeight: 600, fontSize: 14 }}
              >
                Close Composer
              </button>

              <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
                <div style={{ height: 30, width: 1, background: 'var(--border)' }}></div>
                <button
                  className="btn btn-primary"
                  onClick={handleSendEmail}
                  disabled={!selectedTemplate || !fromEmail}
                  style={{
                    borderRadius: 14,
                    padding: '12px 36px',
                    fontWeight: 700,
                    fontSize: 15,
                    display: 'flex', alignItems: 'center', gap: 12,
                    boxShadow: !selectedTemplate || !fromEmail ? 'none' : '0 8px 20px -4px rgba(var(--accent-rgb), 0.4)',
                    transform: 'translateY(0)',
                    transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)'
                  }}
                  onMouseEnter={e => !e.currentTarget.disabled && (e.currentTarget.style.transform = 'translateY(-2px)')}
                  onMouseLeave={e => !e.currentTarget.disabled && (e.currentTarget.style.transform = 'translateY(0)')}
                >
                  <Send size={18} /> Send Final Proposal
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default Proposals;
