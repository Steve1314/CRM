import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getConfirmationById, sendConfirmationEmail, getEmailTemplates, getEmailConfig, previewConfirmationEmail } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useConfirmation } from '../context/ConfirmationContext';
import { 
  FileCheck, Printer, Send, Edit, ArrowLeft, Calendar, User, Building, 
  MapPin, DollarSign, ShieldCheck, Clock, Phone, Hash, Eye, X, Info
} from 'lucide-react';
import { format } from 'date-fns';
import { motion } from 'framer-motion';

const PLACEHOLDER_LABELS = {
  clientName: 'Client Name',
  amount: 'Price (Monthly)',
  currency: 'Currency',
  salesPerson: 'Sales Agent',
  details: 'Plan Description',
  address: 'Service Location',
};

const ConfirmationDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showAlert } = useConfirmation();
  
  const [confirmation, setConfirmation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showSendModal, setShowSendModal] = useState(false);
  const [templates, setTemplates] = useState([]);
  const [emailConfigs, setEmailConfigs] = useState([]);
  const [selectedTemplate, setSelectedTemplate] = useState('');
  const [fromEmail, setFromEmail] = useState('');
  const [sending, setSending] = useState(false);

  // Email Editing State
  const [placeholderValues, setPlaceholderValues] = useState({});
  const [customSubject, setCustomSubject] = useState('');
  const [customHtml, setCustomHtml] = useState('');
  const [showPreview, setShowPreview] = useState(false);
  const [previewMode, setPreviewMode] = useState('preview'); // 'preview' | 'code'

  useEffect(() => {
    fetchConfirmation();
    getEmailTemplates().then(res => setTemplates(res.data));
    getEmailConfig().then(res => {
      setEmailConfigs(res.data);
      const def = res.data.find(c => c.isDefault) || res.data[0];
      if (def) setFromEmail(def.auth.user);
    });
  }, [id]);

  // When template changes, extract & pre-fill placeholders
  useEffect(() => {
    if (!selectedTemplate || !confirmation) return;
    const tmpl = templates.find(t => t._id === selectedTemplate);
    if (!tmpl) return;

    const matches = [...tmpl.body.matchAll(/{{(\w+)}}/g)];
    const keys = [...new Set(matches.map(m => m[1]))];

    const autoFill = {
      clientName: confirmation.clientName || '',
      amount: String(confirmation.totalAmount || ''),
      currency: confirmation.currency || 'USD',
      salesPerson: confirmation.salesPerson?.name || '',
      details: confirmation.details || '',
      address: [
        confirmation.address,
        confirmation.city,
        confirmation.state,
        confirmation.zipCode,
      ].filter(Boolean).join(', '),
    };

    const filled = {};
    keys.forEach(k => { filled[k] = autoFill[k] !== undefined ? autoFill[k] : ''; });
    setPlaceholderValues(filled);
    setShowPreview(false);
  }, [selectedTemplate, confirmation]);

  // Build live preview whenever placeholder values change
  useEffect(() => {
    if (!selectedTemplate || !confirmation) { 
      setCustomSubject('');
      setCustomHtml('');
      return; 
    }
    const fetchPreview = async () => {
      try {
        const res = await previewConfirmationEmail(confirmation._id, selectedTemplate, placeholderValues);
        setCustomSubject(res.data.subject);
        setCustomHtml(res.data.html);
      } catch (err) {
        console.error('Failed to preview confirmation email', err);
      }
    };
    const timer = setTimeout(fetchPreview, 400); // debounce
    return () => clearTimeout(timer);
  }, [placeholderValues, selectedTemplate, confirmation]);

  const fetchConfirmation = async () => {
    try {
      const res = await getConfirmationById(id);
      setConfirmation(res.data);
    } catch (err) {
      console.error('Failed to fetch confirmation', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSendEmail = async () => {
    if (!selectedTemplate || !fromEmail) return showAlert('Missing Info', 'Template and From Email are required');
    try {
      setSending(true);
      await sendConfirmationEmail(confirmation._id, selectedTemplate, fromEmail, placeholderValues, customSubject, customHtml);
      showAlert('Success', 'Confirmation sent successfully');
      setShowSendModal(false);
      fetchConfirmation();
    } catch (err) {
      showAlert('Error', 'Failed to send: ' + (err.response?.data?.message || err.message));
    } finally {
      setSending(false);
    }
  };

  if (loading) return <div className="page-container"><div style={{ padding: 60, textAlign: 'center' }}><div className="spinner"></div><p>Loading confirmation details...</p></div></div>;
  if (!confirmation) return <div className="page-container"><div style={{ padding: 40, textAlign: 'center' }}>Confirmation not found</div></div>;

  const handlePrint = () => window.print();

  return (
    <div className="page-container detail-page">
      <div className="page-header no-print">
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <button className="btn-icon" onClick={() => navigate('/confirmations')} style={{ background: 'var(--bg-card)', padding: 10, borderRadius: 12 }}><ArrowLeft size={22} /></button>
          <div>
            <h1 style={{ fontSize: 24, fontWeight: 800, letterSpacing: '-0.02em' }}>{confirmation.confirmationNumber}</h1>
            <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>{confirmation.title || 'Order Confirmation'}</p>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 12 }}>
          <button className="btn btn-secondary" onClick={handlePrint} style={{ borderRadius: 12 }}><Printer size={18} /> Print / PDF</button>
          {(user.role === 'Support' || user.role === 'Admin') && confirmation.status === 'Pending Review' && (
            <button className="btn btn-primary" onClick={() => setShowSendModal(true)} style={{ borderRadius: 12 }}><Send size={18} /> Send to Client</button>
          )}
        </div>
      </div>

      <div className="confirmation-document" style={{ 
        marginTop: 30, padding: '60px 80px', background: '#fff', borderRadius: 20, 
        boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)', color: '#1e293b',
        maxWidth: 1000, margin: '30px auto'
      }}>
        {/* Header Section */}
        <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '3px solid #f1f5f9', paddingBottom: 40 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 15 }}>
                <div style={{ background: 'var(--accent)', color: '#fff', padding: 10, borderRadius: 12 }}><FileCheck size={32} /></div>
                <h2 style={{ fontSize: 36, fontWeight: 900, color: 'var(--accent)', margin: 0, letterSpacing: '-0.04em' }}>CONFIRMATION</h2>
            </div>
            <div style={{ color: '#64748b', fontSize: 14, fontWeight: 500 }}>
              <p style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}><Hash size={14} /> Ref: {confirmation.confirmationNumber}</p>
              <p style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}><Calendar size={14} /> Date: {format(new Date(confirmation.createdAt), 'MMMM d, yyyy')}</p>
              {confirmation.saleDate && <p style={{ display: 'flex', alignItems: 'center', gap: 8 }}><Clock size={14} /> Sale Date: {format(new Date(confirmation.saleDate), 'MMMM d, yyyy')}</p>}
            </div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <h3 style={{ fontSize: 20, fontWeight: 800, marginBottom: 8 }}>Vahlay Consulting</h3>
            <p style={{ color: '#64748b', marginBottom: 4 }}>Sales Rep: {confirmation.salesPerson?.name}</p>
            {confirmation.pseudoName && <p style={{ color: '#64748b', marginBottom: 4 }}>Pseudo: {confirmation.pseudoName}</p>}
            <p style={{ color: '#64748b' }}>{confirmation.salesPerson?.email}</p>
          </div>
        </div>

        {/* Info Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 60, marginTop: 50 }}>
          <div>
            <h4 style={{ textTransform: 'uppercase', color: '#94a3b8', fontSize: 11, fontWeight: 800, letterSpacing: '0.1em', marginBottom: 15 }}>Account Information</h4>
            <div style={{ fontSize: 15 }}>
              <p style={{ fontWeight: 800, fontSize: 20, marginBottom: 6 }}>{confirmation.clientName}</p>
              {confirmation.companyName && <p style={{ fontWeight: 600, color: '#334155', marginBottom: 10, display: 'flex', alignItems: 'center', gap: 8 }}><Building size={16} /> {confirmation.companyName}</p>}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, color: '#475569' }}>
                <p style={{ display: 'flex', alignItems: 'center', gap: 8 }}><User size={14} /> {confirmation.clientEmail}</p>
                <p style={{ display: 'flex', alignItems: 'center', gap: 8 }}><Phone size={14} /> {confirmation.clientPhone}</p>
                {confirmation.customerCellNumber && <p style={{ display: 'flex', alignItems: 'center', gap: 8 }}><Phone size={14} /> Cell: {confirmation.customerCellNumber}</p>}
              </div>
            </div>
          </div>
          <div>
            <h4 style={{ textTransform: 'uppercase', color: '#94a3b8', fontSize: 11, fontWeight: 800, letterSpacing: '0.1em', marginBottom: 15 }}>Service Location</h4>
            <div style={{ fontSize: 15, color: '#475569' }}>
              <p style={{ display: 'flex', alignItems: 'start', gap: 8, marginBottom: 6 }}><MapPin size={18} style={{ color: 'var(--accent)', marginTop: 2 }} /> 
                <span>{confirmation.address}<br />{confirmation.city}, {confirmation.state} {confirmation.zipCode}</span>
              </p>
              <div style={{ marginTop: 20, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
                 <div>
                    <p style={{ fontSize: 11, color: '#94a3b8', textTransform: 'uppercase', fontWeight: 700 }}>ID Process</p>
                    <p style={{ fontWeight: 700, color: 'var(--accent)' }}>{confirmation.idProcess || 'N/A'}</p>
                 </div>
                 <div>
                    <p style={{ fontSize: 11, color: '#94a3b8', textTransform: 'uppercase', fontWeight: 700 }}>Current LEC</p>
                    <p style={{ fontWeight: 600 }}>{confirmation.currentLEC || 'N/A'}</p>
                 </div>
              </div>
            </div>
          </div>
        </div>

        {/* Content Section */}
        <div style={{ marginTop: 60 }}>
          <h4 style={{ paddingBottom: 12, borderBottom: '2px solid #f1f5f9', marginBottom: 25, fontSize: 18, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 10 }}>
            <ShieldCheck size={20} style={{ color: 'var(--accent)' }} /> Agreement Details
          </h4>
          <div style={{ lineHeight: 1.8, fontSize: 16, color: '#334155', background: '#f8fafc', padding: 30, borderRadius: 16, borderLeft: '5px solid var(--accent)' }}>
            {confirmation.details}
          </div>
        </div>

        {/* Financial Section */}
        <div style={{ marginTop: 60 }}>
           <div style={{ background: '#1e293b', color: '#fff', borderRadius: 24, padding: 40, overflow: 'hidden', position: 'relative' }}>
              <div style={{ position: 'absolute', right: -20, top: -20, opacity: 0.1 }}><DollarSign size={150} /></div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                 <div>
                    <h4 style={{ margin: 0, textTransform: 'uppercase', fontSize: 12, opacity: 0.6, letterSpacing: '0.1em' }}>Billing Summary</h4>
                    <p style={{ margin: '8px 0 0', fontSize: 18, fontWeight: 600 }}>{confirmation.title || 'Service Plan Name'}</p>
                    <p style={{ fontSize: 13, opacity: 0.7, marginTop: 4 }}>{confirmation.paymentTerms || 'Standard Payment Terms'}</p>
                 </div>
                 <div style={{ textAlign: 'right' }}>
                    <h4 style={{ margin: 0, textTransform: 'uppercase', fontSize: 12, opacity: 0.6, letterSpacing: '0.1em' }}>Monthly Recurring Cost</h4>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 8, justifyContent: 'flex-end' }}>
                        <span style={{ fontSize: 20 }}>{confirmation.currency}</span>
                        <span style={{ fontSize: 44, fontWeight: 900 }}>{parseFloat(confirmation.totalAmount || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                    </div>
                    <p style={{ fontSize: 11, opacity: 0.6 }}>Tax Incl. ({confirmation.taxPercent}%)</p>
                 </div>
              </div>
           </div>
        </div>

        {/* Support Section - Only visible to staff internally */}
        <div className="no-print" style={{ marginTop: 50, borderTop: '2px dashed #f1f5f9', paddingTop: 40 }}>
            <h4 style={{ fontSize: 16, fontWeight: 800, marginBottom: 20, color: '#334155' }}>Internal Support Verification</h4>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 30, background: '#f8fafc', padding: 25, borderRadius: 16 }}>
                <div>
                    <p style={{ fontSize: 11, textTransform: 'uppercase', color: '#94a3b8', marginBottom: 6, fontWeight: 700 }}>Call Rec Received</p>
                    <p style={{ fontWeight: 700, color: confirmation.callRecReceived === 'Yes' ? '#10b981' : '#f59e0b' }}>{confirmation.callRecReceived}</p>
                </div>
                <div>
                    <p style={{ fontSize: 11, textTransform: 'uppercase', color: '#94a3b8', marginBottom: 6, fontWeight: 700 }}>Sales Pseudo</p>
                    <p style={{ fontWeight: 600 }}>{confirmation.pseudoName || '—'}</p>
                </div>
                <div>
                    <p style={{ fontSize: 11, textTransform: 'uppercase', color: '#94a3b8', marginBottom: 6, fontWeight: 700 }}>Extension</p>
                    <p style={{ fontWeight: 600 }}>{confirmation.extensionNumber || '—'}</p>
                </div>
            </div>
            {confirmation.supportNotes && (
                <div style={{ marginTop: 20, padding: 20, background: '#fffbeb', border: '1px solid #fef3c7', borderRadius: 12 }}>
                    <p style={{ fontSize: 11, textTransform: 'uppercase', color: '#d97706', marginBottom: 8, fontWeight: 800 }}>Support QC Notes</p>
                    <p style={{ fontSize: 14, color: '#92400e', lineHeight: 1.6 }}>{confirmation.supportNotes}</p>
                </div>
            )}
        </div>

        {/* Footer */}
        <div style={{ marginTop: 80, textAlign: 'center', borderTop: '2px solid #f1f5f9', paddingTop: 30, color: '#94a3b8', fontSize: 12 }}>
          <p style={{ fontWeight: 600 }}>Thank you for your business!</p>
          <p style={{ marginTop: 6 }}>Vahlay Consulting Services • vahlay.com • support@vahlay.com</p>
        </div>
      </div>

      {showSendModal && confirmation && (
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
            {/* Header */}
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
                  <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700, letterSpacing: '-0.02em' }}>Dispatch Confirmation</h2>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
                    Drafting official document for <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{confirmation.confirmationNumber}</span>
                  </div>
                </div>
              </div>
              <button
                onClick={() => setShowSendModal(false)}
                style={{ background: 'transparent', border: 'none', borderRadius: '50%', width: 36, height: 36, cursor: 'pointer', color: 'var(--text-secondary)', fontSize: 18, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
              >
                <X size={20} />
              </button>
            </div>

            {/* Content Area */}
            <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
              {/* Left Column: Form */}
              <div style={{
                flex: showPreview ? '0 0 380px' : '1',
                padding: '28px',
                borderRight: showPreview ? '1px solid var(--border)' : 'none',
                display: 'flex', flexDirection: 'column', gap: 24,
                overflowY: 'auto',
                background: 'var(--bg-card)',
              }}>
                {/* Recipients */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div style={{ display: 'flex', borderBottom: '1px solid var(--border)', paddingBottom: 10, alignItems: 'center' }}>
                    <span style={{ width: 60, fontSize: 13, color: 'var(--text-muted)', fontWeight: 500 }}>From:</span>
                    <select
                      value={fromEmail}
                      onChange={e => setFromEmail(e.target.value)}
                      style={{ flex: 1, border: 'none', background: 'transparent', outline: 'none', fontSize: 14, color: 'var(--text-primary)', fontWeight: 600 }}
                    >
                      {emailConfigs.map(cfg => (
                        <option key={cfg._id} value={cfg.auth.user}>{cfg.auth.user}</option>
                      ))}
                    </select>
                  </div>
                  <div style={{ display: 'flex', borderBottom: '1px solid var(--border)', paddingBottom: 10, alignItems: 'center' }}>
                    <span style={{ width: 60, fontSize: 13, color: 'var(--text-muted)', fontWeight: 500 }}>To:</span>
                    <span style={{ fontSize: 14, color: 'var(--text-primary)', fontWeight: 600 }}>{confirmation.clientEmail}</span>
                  </div>
                </div>

                {/* Template Selection */}
                <div style={{ background: 'var(--bg-hover)', borderRadius: 16, padding: 20, display: 'flex', flexDirection: 'column', gap: 20 }}>
                  <div className="form-group">
                    <label className="form-label" style={{ fontWeight: 600, fontSize: 13 }}>Choose Template</label>
                    <select
                      className="input-field"
                      value={selectedTemplate}
                      onChange={e => setSelectedTemplate(e.target.value)}
                      style={{ fontSize: 14, height: 42, borderRadius: 10 }}
                    >
                      <option value="">Select a template...</option>
                      {templates.map(t => <option key={t._id} value={t._id}>{t.name}</option>)}
                    </select>
                  </div>

                  {selectedTemplate && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <div style={{ flex: 1, height: 1, background: 'var(--border)' }}></div>
                        <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Placeholders</span>
                        <div style={{ flex: 1, height: 1, background: 'var(--border)' }}></div>
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                        {Object.entries(placeholderValues).map(([key, val]) => (
                          <div key={key} className="form-group">
                            <label className="form-label" style={{ fontWeight: 600, fontSize: 12, marginBottom: 6, display: 'block', color: 'var(--text-secondary)' }}>
                              {PLACEHOLDER_LABELS[key] || key}
                            </label>
                            {key === 'details' ? (
                              <textarea
                                className="input-field" rows={3} value={val}
                                onChange={e => setPlaceholderValues(prev => ({ ...prev, [key]: e.target.value }))}
                                style={{ fontSize: 13, borderRadius: 10 }}
                              />
                            ) : (
                              <input
                                className="input-field" value={val}
                                onChange={e => setPlaceholderValues(prev => ({ ...prev, [key]: e.target.value }))}
                                style={{ fontSize: 13, borderRadius: 10, height: 40 }}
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
                      fontWeight: 600
                    }}
                  >
                    <Eye size={18} /> {showPreview ? 'Hide Preview' : 'Show Live Preview'}
                  </button>
                )}
              </div>

              {/* Right Column: Preview Area */}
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
                        Visual
                      </button>
                      <button 
                        className="btn btn-sm"
                        style={{ background: previewMode === 'code' ? 'var(--accent)' : 'var(--bg-hover)', color: previewMode === 'code' ? '#fff' : 'var(--text-secondary)' }}
                        onClick={() => setPreviewMode('code')}
                      >
                        HTML
                      </button>
                    </div>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <label style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-secondary)' }}>Subject Line</label>
                    <input 
                      type="text" 
                      className="input-field" 
                      value={customSubject} 
                      onChange={e => setCustomSubject(e.target.value)}
                      style={{ padding: '10px 14px', fontSize: 14, fontWeight: 600, background: '#fff' }}
                    />
                  </div>

                  {previewMode === 'preview' ? (
                    <div
                      style={{
                        flex: 1,
                        background: '#fff',
                        borderRadius: 12,
                        boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)',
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
                        background: '#1e1e1e',
                        color: '#d4d4d4',
                        borderRadius: 12,
                        padding: '20px',
                        fontFamily: "monospace",
                        fontSize: 13,
                        lineHeight: 1.5,
                        resize: 'none',
                        minHeight: 400,
                      }}
                    />
                  )}

                  <div style={{ textAlign: 'center', fontSize: 11, color: '#94a3b8', marginTop: 'auto' }}>
                    <ShieldCheck size={12} style={{ verticalAlign: 'middle', marginRight: 4, display: 'inline' }} />
                    Secure transition via {fromEmail}
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            <div style={{
              padding: '24px 32px',
              borderTop: '1px solid var(--border)',
              background: 'var(--bg-card)',
              display: 'flex', justifyContent: 'space-between', alignItems: 'center',
              borderRadius: '0 0 20px 20px',
            }}>
              <button
                className="btn btn-secondary"
                onClick={() => setShowSendModal(false)}
                style={{ borderRadius: 12, padding: '12px 28px', fontWeight: 600 }}
              >
                Cancel
              </button>

              <button
                className="btn btn-primary"
                onClick={handleSendEmail}
                disabled={!selectedTemplate || !fromEmail || sending}
                style={{
                  borderRadius: 14,
                  padding: '12px 36px',
                  fontWeight: 700,
                  fontSize: 15,
                  display: 'flex', alignItems: 'center', gap: 12,
                  boxShadow: !selectedTemplate || !fromEmail ? 'none' : '0 8px 20px -4px rgba(var(--accent-rgb), 0.4)',
                }}
              >
                <Send size={18} /> {sending ? 'Sending...' : 'Dispatch Now'}
              </button>
            </div>
          </div>
        </div>
      )}
      
      <style>{`
        @media print {
          .no-print { display: none !important; }
          .page-container { padding: 0 !important; }
          .confirmation-document { 
            box-shadow: none !important; 
            margin: 0 !important; 
            padding: 40px !important;
            border-radius: 0 !important;
            max-width: none !important;
          }
          body { background: white !important; }
          .confirmation-document div[style*="background: #1e293b"] {
             background: #f1f5f9 !important;
             color: #000 !important;
             border: 1px solid #e2e8f0 !important;
          }
          .confirmation-document div[style*="color: #fff"] {
             color: #000 !important;
          }
        }
      `}</style>
    </div>
  );
};

export default ConfirmationDetails;
