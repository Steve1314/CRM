import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getProposalById, sendProposalEmail, getEmailTemplates, getEmailConfig, previewProposalEmail } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useConfirmation } from '../context/ConfirmationContext';
import {
  FileText, Printer, Send, ArrowLeft, Calendar, User, Building,
  MapPin, DollarSign, ShieldCheck, Hash, Clock, Globe, Tag, Percent
} from 'lucide-react';
import { format } from 'date-fns';

const ProposalDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showAlert } = useConfirmation();

  const [proposal, setProposal] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showSendModal, setShowSendModal] = useState(false);
  const [templates, setTemplates] = useState([]);
  const [emailConfigs, setEmailConfigs] = useState([]);
  const [selectedTemplate, setSelectedTemplate] = useState('');
  const [fromEmail, setFromEmail] = useState('');
  const [sending, setSending] = useState(false);

  const [placeholderValues, setPlaceholderValues] = useState({});
  const [customSubject, setCustomSubject] = useState('');
  const [customHtml, setCustomHtml] = useState('');
  const [showPreview, setShowPreview] = useState(false);
  const [previewMode, setPreviewMode] = useState('preview');

  useEffect(() => {
    fetchProposal();
    getEmailTemplates().then(res => setTemplates(res.data));
    getEmailConfig().then(res => {
      setEmailConfigs(res.data);
      const def = res.data.find(c => c.isDefault) || res.data[0];
      if (def) setFromEmail(def.auth.user);
    });
  }, [id]);

  const fetchProposal = async () => {
    try {
      const res = await getProposalById(id);
      setProposal(res.data);
    } catch (err) {
      console.error('Failed to fetch proposal', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!selectedTemplate || !proposal) return;
    const tmpl = templates.find(t => t._id === selectedTemplate);
    if (!tmpl) return;

    const matches = [...tmpl.body.matchAll(/{{(\w+)}}/g)];
    const keys = [...new Set(matches.map(m => m[1]))];

    const autoFill = {
      clientName: proposal.clientName || '',
      amount: String(proposal.totalAmount || ''),
      currency: proposal.currency || 'INR',
      salesPerson: proposal.salesPerson?.name || '',
      details: proposal.details || '',
      address: [proposal.address, proposal.city, proposal.state, proposal.zipCode].filter(Boolean).join(', '),
    };

    const filled = {};
    keys.forEach(k => { filled[k] = autoFill[k] !== undefined ? autoFill[k] : ''; });
    setPlaceholderValues(filled);
  }, [selectedTemplate, proposal]);

  useEffect(() => {
    if (!selectedTemplate || !proposal) {
      setCustomSubject('');
      setCustomHtml('');
      return;
    }
    const fetchPreview = async () => {
      try {
        const res = await previewProposalEmail(proposal._id, selectedTemplate, placeholderValues);
        setCustomSubject(res.data.subject);
        setCustomHtml(res.data.html);
      } catch (err) {
        console.error('Failed to preview email', err);
      }
    };
    const timer = setTimeout(fetchPreview, 400); 
    return () => clearTimeout(timer);
  }, [placeholderValues, selectedTemplate, proposal]);

  const handleSendEmail = async () => {
    if (!selectedTemplate || !fromEmail) return showAlert('Missing Info', 'Template and From Email are required');
    try {
      setSending(true);
      await sendProposalEmail(proposal._id, selectedTemplate, fromEmail, placeholderValues, customSubject, customHtml);
      showAlert('Success', 'Proposal sent successfully');
      setShowSendModal(false);
      fetchProposal();
    } catch (err) {
      showAlert('Error', 'Failed to send: ' + (err.response?.data?.message || err.message));
    } finally {
      setSending(false);
    }
  };

  const openSendModal = () => {
    setSelectedTemplate('');
    setPlaceholderValues({});
    setCustomSubject('');
    setCustomHtml('');
    setShowPreview(false);
    setPreviewMode('preview');
    setShowSendModal(true);
  };

  const handlePrint = () => window.print();

  if (loading) return (
    <div className="page-container">
      <div style={{ padding: 60, textAlign: 'center', color: 'var(--text-muted)' }}>
        <div className="spinner" style={{ marginBottom: 16 }}></div>
        <p>Loading proposal details...</p>
      </div>
    </div>
  );
  if (!proposal) return (
    <div className="page-container">
      <div style={{ padding: 40, textAlign: 'center' }}>Proposal not found</div>
    </div>
  );

  const subtotal = parseFloat(proposal.subtotal || 0);
  const discountValue = parseFloat(proposal.discountValue || 0);
  const discountAmount = proposal.discountType === 'percent'
    ? subtotal * (discountValue / 100)
    : discountValue;
  const taxAmount = parseFloat(proposal.taxAmount || 0);
  const totalAmount = parseFloat(proposal.totalAmount || 0);

  const priorityColor = proposal.priority === 'High' ? '#dc2626'
    : proposal.priority === 'Medium' ? '#f59e0b' : '#22c55e';

  return (
    <div className="page-container detail-page">
      {/* ── Page Header ── */}
      <div className="page-header no-print">
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <button
            className="btn-icon"
            onClick={() => navigate('/proposals')}
            style={{ background: 'var(--bg-card)', padding: 10, borderRadius: 12 }}
          >
            <ArrowLeft size={22} />
          </button>
          <div>
            <h1 style={{ fontSize: 24, fontWeight: 800, letterSpacing: '-0.02em' }}>
              {proposal.proposalNumber}
            </h1>
            <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>
              {proposal.title || 'Proposal Details'}
            </p>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 12 }}>
          <button className="btn btn-secondary" onClick={handlePrint} style={{ borderRadius: 12 }}>
            <Printer size={18} /> Print / PDF
          </button>
          {(user.role === 'Support' || user.role === 'Admin') && proposal.status === 'Pending Review' && (
            <button className="btn btn-primary" onClick={openSendModal} style={{ borderRadius: 12 }}>
              <Send size={18} /> Send to Client
            </button>
          )}
        </div>
      </div>

      {/* ── Document Card ── */}
      <div className="proposal-document" style={{
        marginTop: 30, padding: '60px 80px', background: '#fff', borderRadius: 20,
        boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)', color: '#1e293b',
        maxWidth: 1000, margin: '30px auto'
      }}>

        {/* Document Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '3px solid #f1f5f9', paddingBottom: 40 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 15 }}>
              <div style={{ background: 'var(--accent)', color: '#fff', padding: 10, borderRadius: 12 }}>
                <FileText size={32} />
              </div>
              <h2 style={{ fontSize: 36, fontWeight: 900, color: 'var(--accent)', margin: 0, letterSpacing: '-0.04em' }}>
                PROPOSAL
              </h2>
            </div>
            <div style={{ color: '#64748b', fontSize: 14, fontWeight: 500 }}>
              <p style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                <Hash size={14} /> Ref: {proposal.proposalNumber}
              </p>
              <p style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                <Calendar size={14} /> Date: {format(new Date(proposal.createdAt), 'MMMM d, yyyy')}
              </p>
              {proposal.validUntil && (
                <p style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Clock size={14} /> Valid Until: {format(new Date(proposal.validUntil), 'MMMM d, yyyy')}
                </p>
              )}
            </div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <h3 style={{ fontSize: 20, fontWeight: 800, marginBottom: 8 }}>Vahlay Consulting</h3>
            <p style={{ color: '#64748b', marginBottom: 4 }}>Sales Agent: {proposal.salesPerson?.name}</p>
            {proposal.pseudoName && (
              <p style={{ color: '#64748b', marginBottom: 4 }}>Pseudo: {proposal.pseudoName}</p>
            )}
            <p style={{ color: '#64748b' }}>{proposal.salesPerson?.email}</p>
          </div>
        </div>

        {/* Info Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 60, marginTop: 50 }}>
          {/* Client Details */}
          <div>
            <h4 style={{ textTransform: 'uppercase', color: '#94a3b8', fontSize: 11, fontWeight: 800, letterSpacing: '0.1em', marginBottom: 15 }}>
              Client Details
            </h4>
            <div style={{ fontSize: 15 }}>
              <p style={{ fontWeight: 800, fontSize: 20, marginBottom: 6 }}>{proposal.clientName}</p>
              {proposal.contactTitle && (
                <p style={{ color: '#64748b', fontSize: 13, marginBottom: 4 }}>{proposal.contactTitle}</p>
              )}
              {proposal.companyName && (
                <p style={{ fontWeight: 600, color: '#334155', marginBottom: 10, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Building size={16} /> {proposal.companyName}
                </p>
              )}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, color: '#475569' }}>
                <p style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <User size={14} /> {proposal.clientEmail}
                </p>
                {proposal.clientPhone && (
                  <p style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Hash size={14} /> {proposal.clientPhone}
                  </p>
                )}
                {proposal.website && (
                  <p style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Globe size={14} />
                    <a
                      href={proposal.website.startsWith('http') ? proposal.website : `https://${proposal.website}`}
                      target="_blank" rel="noreferrer"
                      style={{ color: 'var(--accent)' }}
                    >
                      {proposal.website}
                    </a>
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Address & Origin */}
          <div>
            <h4 style={{ textTransform: 'uppercase', color: '#94a3b8', fontSize: 11, fontWeight: 800, letterSpacing: '0.1em', marginBottom: 15 }}>
              Address &amp; Origin
            </h4>
            <div style={{ fontSize: 15, color: '#475569' }}>
              {(proposal.address || proposal.city) && (
                <p style={{ display: 'flex', alignItems: 'start', gap: 8, marginBottom: 12 }}>
                  <MapPin size={18} style={{ color: 'var(--accent)', marginTop: 2 }} />
                  <span>
                    {proposal.address}<br />
                    {proposal.city}{proposal.state ? `, ${proposal.state}` : ''} {proposal.zipCode}
                  </span>
                </p>
              )}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginTop: 16 }}>
                {proposal.industry && (
                  <div>
                    <p style={{ fontSize: 11, color: '#94a3b8', textTransform: 'uppercase', fontWeight: 700 }}>Industry</p>
                    <p style={{ fontWeight: 600, color: 'var(--accent)' }}>{proposal.industry}</p>
                  </div>
                )}
                {proposal.source && (
                  <div>
                    <p style={{ fontSize: 11, color: '#94a3b8', textTransform: 'uppercase', fontWeight: 700 }}>Source</p>
                    <p style={{ fontWeight: 600 }}>{proposal.source}</p>
                  </div>
                )}
                {proposal.priority && (
                  <div>
                    <p style={{ fontSize: 11, color: '#94a3b8', textTransform: 'uppercase', fontWeight: 700 }}>Priority</p>
                    <p style={{ fontWeight: 700, color: priorityColor }}>{proposal.priority}</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Proposal Details */}
        <div style={{ marginTop: 60 }}>
          <h4 style={{
            paddingBottom: 12, borderBottom: '2px solid #f1f5f9', marginBottom: 25,
            fontSize: 18, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 10
          }}>
            <ShieldCheck size={20} style={{ color: 'var(--accent)' }} /> Proposal Details
          </h4>
          <div style={{
            lineHeight: 1.8, fontSize: 16, color: '#334155', background: '#f8fafc',
            padding: 30, borderRadius: 16, borderLeft: '5px solid var(--accent)', whiteSpace: 'pre-wrap'
          }}>
            {proposal.details}
          </div>
        </div>

        {/* Financial Summary */}
        <div style={{ marginTop: 60 }}>
          {/* Line Items Table */}
          <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: 24 }}>
            <thead>
              <tr style={{ background: '#f8fafc' }}>
                <th style={{ textAlign: 'left', padding: '14px 20px', borderBottom: '2px solid #e2e8f0', fontWeight: 700, color: '#64748b', fontSize: 12, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Item / Description
                </th>
                <th style={{ textAlign: 'right', padding: '14px 20px', borderBottom: '2px solid #e2e8f0', fontWeight: 700, color: '#64748b', fontSize: 12, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Amount
                </th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td style={{ padding: '18px 20px', borderBottom: '1px solid #f1f5f9' }}>
                  <div style={{ fontWeight: 700, fontSize: 15, color: '#1e293b' }}>
                    {proposal.title || 'Professional Services'}
                  </div>
                  {proposal.description && (
                    <div style={{ fontSize: 13, color: '#64748b', marginTop: 4, lineHeight: 1.5 }}>
                      {proposal.description}
                    </div>
                  )}
                </td>
                <td style={{ textAlign: 'right', padding: '18px 20px', borderBottom: '1px solid #f1f5f9', fontWeight: 600, fontSize: 15 }}>
                  {proposal.currency} {subtotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </td>
              </tr>
            </tbody>
          </table>

          {/* Totals */}
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <div style={{ width: 320, borderTop: '1px solid #e2e8f0', paddingTop: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', fontSize: 14, color: '#64748b' }}>
                <span>Subtotal</span>
                <span>{proposal.currency} {subtotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
              </div>
              {discountValue > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', fontSize: 14, color: '#dc2626' }}>
                  <span>Discount ({proposal.discountType === 'percent' ? `${discountValue}%` : 'Flat'})</span>
                  <span>− {proposal.currency} {discountAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                </div>
              )}
              {taxAmount > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', fontSize: 14, color: '#64748b' }}>
                  <span>Tax ({proposal.taxPercent}%)</span>
                  <span>{proposal.currency} {taxAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                </div>
              )}
              <div style={{
                display: 'flex', justifyContent: 'space-between',
                padding: '14px 0', marginTop: 10, borderTop: '2px solid #e2e8f0',
                fontWeight: 800, fontSize: 20
              }}>
                <span>Total Amount</span>
                <span style={{ color: 'var(--accent)' }}>
                  {proposal.currency} {totalAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </span>
              </div>
            </div>
          </div>

          {/* Dark Billing Card */}
          <div style={{ background: '#1e293b', color: '#fff', borderRadius: 24, padding: 40, overflow: 'hidden', position: 'relative', marginTop: 30 }}>
            <div style={{ position: 'absolute', right: -20, top: -20, opacity: 0.1 }}>
              <DollarSign size={150} />
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h4 style={{ margin: 0, textTransform: 'uppercase', fontSize: 12, opacity: 0.6, letterSpacing: '0.1em' }}>
                  Billing Summary
                </h4>
                <p style={{ margin: '8px 0 0', fontSize: 18, fontWeight: 600 }}>
                  {proposal.title || 'Professional Services'}
                </p>
                <p style={{ fontSize: 13, opacity: 0.7, marginTop: 4 }}>
                  {proposal.paymentTerms || 'Standard Payment Terms'}
                </p>
              </div>
              <div style={{ textAlign: 'right' }}>
                <h4 style={{ margin: 0, textTransform: 'uppercase', fontSize: 12, opacity: 0.6, letterSpacing: '0.1em' }}>
                  Total Value
                </h4>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 8, justifyContent: 'flex-end' }}>
                  <span style={{ fontSize: 20 }}>{proposal.currency}</span>
                  <span style={{ fontSize: 44, fontWeight: 900 }}>
                    {totalAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </span>
                </div>
                {proposal.taxPercent > 0 && (
                  <p style={{ fontSize: 11, opacity: 0.6 }}>Tax Incl. ({proposal.taxPercent}%)</p>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Logistics & Terms */}
        <div style={{ marginTop: 60 }}>
          <h4 style={{
            paddingBottom: 12, borderBottom: '2px solid #f1f5f9', marginBottom: 25,
            fontSize: 18, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 10
          }}>
            <Tag size={20} style={{ color: 'var(--accent)' }} /> Logistics &amp; Terms
          </h4>
          <div style={{ background: '#f8fafc', padding: 30, borderRadius: 16 }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 30, marginBottom: 20 }}>
              <div>
                <p style={{ fontSize: 11, textTransform: 'uppercase', color: '#94a3b8', marginBottom: 8, fontWeight: 700 }}>
                  Payment Terms
                </p>
                <p style={{ fontWeight: 600, color: '#334155' }}>{proposal.paymentTerms || 'As per agreement'}</p>
              </div>
              <div>
                <p style={{ fontSize: 11, textTransform: 'uppercase', color: '#94a3b8', marginBottom: 8, fontWeight: 700 }}>
                  Delivery Terms
                </p>
                <p style={{ fontWeight: 600, color: '#334155' }}>{proposal.deliveryTerms || 'Standard delivery'}</p>
              </div>
            </div>
            {proposal.terms && (
              <div>
                <p style={{ fontSize: 11, textTransform: 'uppercase', color: '#94a3b8', marginBottom: 8, fontWeight: 700 }}>
                  General Terms &amp; Conditions
                </p>
                <p style={{ fontSize: 14, color: '#475569', lineHeight: 1.7 }}>{proposal.terms}</p>
              </div>
            )}
          </div>
        </div>

        {/* Internal Workflow Metadata – no print */}
        <div className="no-print" style={{ marginTop: 50, borderTop: '2px dashed #f1f5f9', paddingTop: 40 }}>
          <h4 style={{ fontSize: 16, fontWeight: 800, marginBottom: 20, color: '#334155' }}>
            Internal Workflow Info
          </h4>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 20, background: '#f8fafc', padding: 25, borderRadius: 16 }}>
            <div>
              <p style={{ fontSize: 11, textTransform: 'uppercase', color: '#94a3b8', marginBottom: 6, fontWeight: 700 }}>Status</p>
              <p style={{ fontWeight: 700, color: 'var(--accent)' }}>{proposal.status}</p>
            </div>
            <div>
              <p style={{ fontSize: 11, textTransform: 'uppercase', color: '#94a3b8', marginBottom: 6, fontWeight: 700 }}>Created On</p>
              <p style={{ fontWeight: 600, color: '#334155' }}>{format(new Date(proposal.createdAt), 'MMM d, yyyy')}</p>
            </div>
            <div>
              <p style={{ fontSize: 11, textTransform: 'uppercase', color: '#94a3b8', marginBottom: 6, fontWeight: 700 }}>Last Updated</p>
              <p style={{ fontWeight: 600, color: '#334155' }}>{format(new Date(proposal.updatedAt), 'MMM d, yyyy')}</p>
            </div>
            <div>
              <p style={{ fontSize: 11, textTransform: 'uppercase', color: '#94a3b8', marginBottom: 6, fontWeight: 700 }}>Support Agent</p>
              <p style={{ fontWeight: 600, color: '#334155' }}>{proposal.supportPerson?.name || 'Unassigned'}</p>
            </div>
          </div>

          {proposal.notes && (
            <div style={{ marginTop: 20, padding: 20, background: '#fffbeb', border: '1px solid #fef3c7', borderRadius: 12 }}>
              <p style={{ fontSize: 11, textTransform: 'uppercase', color: '#d97706', marginBottom: 8, fontWeight: 800 }}>
                Internal Notes
              </p>
              <p style={{ fontSize: 14, color: '#92400e', lineHeight: 1.6 }}>{proposal.notes}</p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div style={{ marginTop: 80, textAlign: 'center', borderTop: '2px solid #f1f5f9', paddingTop: 30, color: '#94a3b8', fontSize: 12 }}>
          <p style={{ fontWeight: 600 }}>Thank you for choosing Vahlay Consulting!</p>
          <p style={{ marginTop: 6 }}>Vahlay Consulting Services • vahlay.com • contact@vahlay.com</p>
        </div>
      </div>

      {/* ── Send Modal ── */}
      {showSendModal && (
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
                    Drafting message for <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{proposal.proposalNumber}</span>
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
                    <span style={{ fontSize: 14, color: 'var(--text-primary)', fontWeight: 600 }}>{proposal.clientEmail}</span>
                  </div>
                  <div style={{ display: 'flex', borderBottom: '1px solid var(--border)', paddingBottom: 10, alignItems: 'center' }}>
                    <span style={{ width: 60, fontSize: 13, color: 'var(--text-muted)', fontWeight: 500 }}>Subject:</span>
                    <span style={{ fontSize: 14, color: 'var(--text-secondary)', fontStyle: 'italic' }}>
                      {templates.find(t => t._id === selectedTemplate)?.subject.replace(/{{clientName}}/g, proposal.clientName) || '(Select a template)'}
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
                      {templates.map(t => <option key={t._id} value={t._id}>{t.name}</option>)}
                    </select>
                  </div>

                  {selectedTemplate && Object.keys(placeholderValues).length > 0 && (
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
                              <span style={{ textTransform: 'capitalize' }}>{key.replace(/([A-Z])/g, ' $1').trim()}</span>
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
                    {showPreview ? 'Hide Preview' : 'Show Live Preview'}
                  </button>
                )}
              </div>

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
                        flex: 1, background: '#fff', borderRadius: 12,
                        boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05), 0 2px 4px -1px rgba(0,0,0,0.03)',
                        border: '1px solid #e2e8f0', padding: '40px', overflowY: 'auto', minHeight: 400, color: '#1e293b'
                      }}
                      dangerouslySetInnerHTML={{ __html: customHtml }}
                    />
                  ) : (
                    <textarea
                      value={customHtml}
                      onChange={e => setCustomHtml(e.target.value)}
                      style={{
                        flex: 1, background: '#1e1e1e', color: '#d4d4d4', borderRadius: 12,
                        border: '1px solid #e2e8f0', padding: '20px', fontFamily: "'Fira Code', monospace",
                        fontSize: 13, lineHeight: 1.5, resize: 'none', outline: 'none', minHeight: 400,
                      }}
                    />
                  )}
                  <div style={{ textAlign: 'center', fontSize: 12, color: '#94a3b8' }}>
                    The actual email will be sent using the configured SMTP server.
                  </div>
                </div>
              )}
            </div>

            <div style={{
              padding: '20px 28px', borderTop: '1px solid var(--border)', background: 'var(--bg-card)',
              display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderRadius: '0 0 20px 20px'
            }}>
              <button className="btn btn-secondary" onClick={() => setShowSendModal(false)} style={{ borderRadius: 12, padding: '10px 24px', fontWeight: 600 }}>Save for later</button>
              <button
                className="btn btn-primary" onClick={handleSendEmail} disabled={!selectedTemplate || !fromEmail || sending}
                style={{ borderRadius: 12, padding: '10px 32px', fontWeight: 700, fontSize: 15, display: 'flex', alignItems: 'center', gap: 10, boxShadow: !selectedTemplate || !fromEmail ? 'none' : '0 10px 15px -3px rgba(var(--accent-rgb), 0.3)' }}
              >
                {sending ? 'Sending...' : <><Send size={18} /> Send Proposal</>}
              </button>
            </div>
          </div>
        </div>
      )}

      <style>{`
        @media print {
          .no-print { display: none !important; }
          .page-container { padding: 0 !important; }
          .proposal-document {
            box-shadow: none !important;
            margin: 0 !important;
            padding: 40px !important;
            border-radius: 0 !important;
            max-width: none !important;
          }
          body { background: white !important; }
          .proposal-document div[style*="background: #1e293b"] {
            background: #f1f5f9 !important;
            color: #000 !important;
            border: 1px solid #e2e8f0 !important;
          }
          .proposal-document div[style*="color: #fff"] {
            color: #000 !important;
          }
        }
      `}</style>
    </div>
  );
};

export default ProposalDetails;
