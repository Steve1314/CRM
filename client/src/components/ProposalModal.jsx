import React, { useState, useEffect } from 'react';
import { createProposal, updateProposal } from '../services/api';
import { useConfirmation } from '../context/ConfirmationContext';
import { format } from 'date-fns';
import { X, Plus, Trash2, FileText, User, DollarSign, ArrowRight, ArrowLeft, CheckCircle, TrendingUp, ShieldCheck } from 'lucide-react';

const ProposalModal = ({ isOpen, onClose, onSave, proposal = null, lead = null }) => {
  const [step, setStep] = useState(1);
  const { showAlert } = useConfirmation();
  const [formData, setFormData] = useState({
    firstName: '', lastName: '', clientEmail: '', clientPhone: '',
    customerCellNumber: '', additionalNumbers: '', currentLEC: '',
    companyName: '', address: '', city: '', state: '', zipCode: '',
    website: '', contactTitle: '', industry: '', source: '',
    title: '', description: '', details: '',
    priority: 'Medium', currency: 'INR',
    subtotal: 0, discountType: 'flat', discountValue: 0,
    taxPercent: 0, taxAmount: 0, totalAmount: 0,
    validUntil: '', terms: '', paymentTerms: '', deliveryTerms: '',
    leadId: '',
    // New Fields
    startTime: '', completionTime: '', pseudoName: '',
    saleClosedBy: '', extensionNumber: ''
  });

  useEffect(() => {
    if (isOpen && !proposal && !formData.startTime) {
      setFormData(prev => ({ ...prev, startTime: new Date().toISOString() }));
    }
  }, [isOpen, proposal]);

  useEffect(() => {
    if (proposal) {
      setFormData({
        ...proposal,
        validUntil: proposal.validUntil ? new Date(proposal.validUntil).toISOString().split('T')[0] : '',
        leadId: proposal.leadId?._id || proposal.leadId || '',
        startTime: proposal.startTime || '',
        completionTime: proposal.completionTime || ''
      });
    } else if (lead) {
      const names = (lead.name || '').split(' ');
      setFormData(prev => ({
        ...prev,
        firstName: names[0] || '',
        lastName: names.slice(1).join(' ') || '',
        clientEmail: lead.email || '',
        clientPhone: lead.phone || '',
        leadId: lead._id || '',
        companyName: lead.companyName || lead.company || '',
        address: lead.address || '',
        city: lead.city || '',
        state: lead.state || '',
        zipCode: lead.zipCode || '',
        industry: lead.industry || '',
        source: lead.source || ''
      }));
    }
  }, [proposal, lead]);

  const calculateTotals = () => {
    const sub = parseFloat(formData.subtotal) || 0;
    const discVal = parseFloat(formData.discountValue) || 0;
    const taxPer = parseFloat(formData.taxPercent) || 0;

    let discountedSub = sub;
    if (formData.discountType === 'flat') {
      discountedSub = sub - discVal;
    } else {
      discountedSub = sub - (sub * (discVal / 100));
    }

    const taxAmt = discountedSub * (taxPer / 100);
    const total = discountedSub + taxAmt;

    return {
      taxAmount: taxAmt.toFixed(2),
      totalAmount: total.toFixed(2)
    };
  };

  const totals = calculateTotals();

  const handleSubmit = async (e) => {
    if (e) e.preventDefault();
    
    const finalizedTime = new Date().toISOString();
    const submitData = {
      ...formData,
      clientName: `${formData.firstName} ${formData.lastName}`.trim(),
      taxAmount: totals.taxAmount,
      totalAmount: totals.totalAmount,
      completionTime: finalizedTime
    };
    if (!submitData.leadId || submitData.leadId === '') {
      delete submitData.leadId;
    }

    try {
      if (proposal?._id) {
        await updateProposal(proposal._id, submitData);
      } else {
        await createProposal(submitData);
      }
      onSave();
      onClose();
    } catch (err) {
      showAlert('Error', 'Failed to save proposal: ' + (err.response?.data?.message || err.message));
    }
  };

  if (!isOpen) return null;

  const steps = [
    { id: 1, title: 'Sale Details', icon: <TrendingUp size={18} /> },
    { id: 2, title: 'Customer', icon: <User size={18} /> },
    { id: 3, title: 'Items & Terms', icon: <FileText size={18} /> },
    { id: 4, title: 'Financials', icon: <DollarSign size={18} /> }
  ];

  const renderStepIndicator = () => (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 35, position: 'relative' }}>
      <div style={{ position: 'absolute', top: 22, left: '10%', right: '10%', height: 3, background: 'var(--border)', zIndex: 0, borderRadius: 2 }}></div>
      <div style={{ position: 'absolute', top: 22, left: '10%', width: `${(step - 1) * 26.66}%`, height: 3, background: 'var(--accent)', zIndex: 0, transition: 'width 0.4s ease', borderRadius: 2 }}></div>
      {steps.map((s) => (
        <div key={s.id} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', zIndex: 1, gap: 10 }}>
          <div style={{
            width: 46, height: 46, borderRadius: '50%',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            background: step >= s.id ? 'var(--accent)' : 'var(--bg-card)',
            color: step >= s.id ? '#fff' : 'var(--text-muted)',
            border: `2px solid ${step >= s.id ? 'var(--accent)' : 'var(--border)'}`,
            transition: 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
            boxShadow: step === s.id ? '0 0 0 4px var(--accent-light)' : 'none'
          }}>
            {step > s.id ? <CheckCircle size={22} /> : s.icon}
          </div>
          <div style={{
            fontSize: 12, fontWeight: step >= s.id ? 700 : 500,
            color: step >= s.id ? 'var(--text-primary)' : 'var(--text-muted)',
            textTransform: 'uppercase', letterSpacing: '0.05em'
          }}>
            {s.title}
          </div>
        </div>
      ))}
    </div>
  );

  return (
    <div className="modal-overlay">
      <div className="modal-content" style={{ maxWidth: 900, width: '95%', maxHeight: '94vh', overflowY: 'auto', borderRadius: '24px', display: 'flex', flexDirection: 'column', background: 'var(--bg-primary)', boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)' }}>
        <div style={{ padding: '24px 34px', background: 'var(--bg-card)', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', position: 'sticky', top: 0, zIndex: 10, borderRadius: '24px 24px 0 0' }}>
          <div>
            <h2 style={{ fontSize: 22, fontWeight: 800, margin: 0, color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>{proposal ? `Edit Proposal` : 'Create New Proposal'}</h2>
            <p style={{ margin: '4px 0 0', color: 'var(--text-muted)', fontSize: 13 }}>Follow the steps to generate a professional quotation.</p>
          </div>
          <button onClick={onClose} className="btn-icon" style={{ background: 'var(--bg-hover)', border: 'none', padding: 10, borderRadius: '50%', cursor: 'pointer', color: 'var(--text-secondary)', transition: 'all 0.2s' }}><X size={22} /></button>
        </div>

        <div style={{ padding: '34px', flex: 1 }}>
          {renderStepIndicator()}

          {step === 1 && (
            <div className="form-step-content animate-fade-in card" style={{ padding: '34px', border: 'none', background: 'var(--bg-card)', borderRadius: 20 }}>
              <h4 style={{ marginBottom: 28, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: 10, fontSize: 18, fontWeight: 700 }}>
                <TrendingUp size={22} style={{ color: 'var(--accent)' }} /> Step 1: Sale & Agent Details
              </h4>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 28 }}>
                <div className="form-group"><label className="form-label" style={{ fontWeight: 600 }}>Pseudo Name</label><input className="input-field" value={formData.pseudoName} onChange={e => setFormData({ ...formData, pseudoName: e.target.value })} placeholder="Enter your pseudo name" /></div>
                <div className="form-group"><label className="form-label" style={{ fontWeight: 600 }}>Extension Number</label><input className="input-field" value={formData.extensionNumber} onChange={e => setFormData({ ...formData, extensionNumber: e.target.value })} placeholder="e.g. 101" /></div>
                <div className="form-group"><label className="form-label" style={{ fontWeight: 600 }}>Sale Closed By</label><input className="input-field" value={formData.saleClosedBy} onChange={e => setFormData({ ...formData, saleClosedBy: e.target.value })} placeholder="Enter closer name" /></div>
                <div className="form-group"><label className="form-label" style={{ fontWeight: 600 }}>Start Time</label><input className="input-field" type="text" readOnly value={formData.startTime ? format(new Date(formData.startTime), 'HH:mm:ss') : 'Tracking...'} style={{ background: 'var(--bg-hover)', cursor: 'not-allowed' }} /></div>
              </div>
              <div className="form-group" style={{ marginTop: 28 }}><label className="form-label" style={{ fontWeight: 600 }}>Internal Comments</label><textarea className="input-field" rows={3} value={formData.description} onChange={e => setFormData({ ...formData, description: e.target.value })} placeholder="Internal notes for this proposal..." style={{ padding: '12px 16px' }} /></div>
            </div>
          )}

          {step === 2 && (
            <div className="form-step-content animate-fade-in card" style={{ padding: '34px', border: 'none', background: 'var(--bg-card)', borderRadius: 20 }}>
              <h4 style={{ marginBottom: 28, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: 10, fontSize: 18, fontWeight: 700 }}>
                <User size={22} style={{ color: 'var(--accent)' }} /> Step 2: Customer Identity
              </h4>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 24 }}>
                <div className="form-group"><label className="form-label" style={{ fontWeight: 700 }}>First Name <span style={{ color: 'var(--danger)' }}>*</span></label><input className="input-field" required value={formData.firstName} onChange={e => setFormData({ ...formData, firstName: e.target.value })} /></div>
                <div className="form-group"><label className="form-label" style={{ fontWeight: 700 }}>Last Name <span style={{ color: 'var(--danger)' }}>*</span></label><input className="input-field" required value={formData.lastName} onChange={e => setFormData({ ...formData, lastName: e.target.value })} /></div>
                <div className="form-group"><label className="form-label" style={{ fontWeight: 600 }}>Customer Email <span style={{ color: 'var(--danger)' }}>*</span></label><input type="email" className="input-field" required value={formData.clientEmail} onChange={e => setFormData({ ...formData, clientEmail: e.target.value })} /></div>
                <div className="form-group"><label className="form-label" style={{ fontWeight: 600 }}>Main Phone (Business/Home)</label><input className="input-field" value={formData.clientPhone} onChange={e => setFormData({ ...formData, clientPhone: e.target.value })} /></div>
                <div className="form-group"><label className="form-label" style={{ fontWeight: 600 }}>Customer Cell Number</label><input className="input-field" value={formData.customerCellNumber} onChange={e => setFormData({ ...formData, customerCellNumber: e.target.value })} /></div>
                <div className="form-group"><label className="form-label" style={{ fontWeight: 600 }}>Additional Numbers</label><input className="input-field" value={formData.additionalNumbers} onChange={e => setFormData({ ...formData, additionalNumbers: e.target.value })} placeholder="Rollover, Fax, etc." /></div>
                <div className="form-group"><label className="form-label" style={{ fontWeight: 600 }}>Current LEC (Provider)</label><input className="input-field" value={formData.currentLEC} onChange={e => setFormData({ ...formData, currentLEC: e.target.value })} placeholder="e.g. AT&T, Verizon" /></div>
                <div className="form-group"><label className="form-label" style={{ fontWeight: 600 }}>Business Name</label><input className="input-field" value={formData.companyName} onChange={e => setFormData({ ...formData, companyName: e.target.value })} /></div>
                <div className="form-group"><label className="form-label" style={{ fontWeight: 600 }}>Industry Type</label><input className="input-field" value={formData.industry} onChange={e => setFormData({ ...formData, industry: e.target.value })} /></div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr', gap: 16, marginTop: 24 }}>
                <div className="form-group"><label className="form-label">Full Address</label><input className="input-field" value={formData.address} onChange={e => setFormData({ ...formData, address: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">City</label><input className="input-field" value={formData.city} onChange={e => setFormData({ ...formData, city: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">State</label><input className="input-field" value={formData.state} onChange={e => setFormData({ ...formData, state: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Zip Code</label><input className="input-field" value={formData.zipCode} onChange={e => setFormData({ ...formData, zipCode: e.target.value })} /></div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="form-step-content animate-fade-in card" style={{ padding: '34px', border: 'none', background: 'var(--bg-card)', borderRadius: 20 }}>
              <h4 style={{ marginBottom: 28, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: 10, fontSize: 18, fontWeight: 700 }}>
                <FileText size={22} style={{ color: 'var(--accent)' }} /> Step 3: Deal & Terms
              </h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
                <div className="form-group"><label className="form-label" style={{ fontWeight: 700 }}>Deal Offered (Main Details) <span style={{ color: 'var(--danger)' }}>*</span></label><textarea className="input-field" required rows={4} value={formData.details} onChange={e => setFormData({ ...formData, details: e.target.value })} placeholder="Specify the plan, pricing, and benefits offered..." style={{ padding: '12px 16px' }} /></div>
                <div className="form-group"><label className="form-label" style={{ fontWeight: 600 }}>Proposal Title (Subject Line)</label><input className="input-field" value={formData.title} onChange={e => setFormData({ ...formData, title: e.target.value })} placeholder="e.g. Premium Business Connect Package" /></div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
                    <div className="form-group"><label className="form-label">Payment Terms</label><input className="input-field" value={formData.paymentTerms} onChange={e => setFormData({ ...formData, paymentTerms: e.target.value })} placeholder="e.g. Monthly Autopay" /></div>
                    <div className="form-group"><label className="form-label">Contract Period</label><input className="input-field" value={formData.deliveryTerms} onChange={e => setFormData({ ...formData, deliveryTerms: e.target.value })} placeholder="e.g. 24 Months" /></div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
                  <div className="form-group"><label className="form-label">Priority</label><select className="input-field" value={formData.priority} onChange={e => setFormData({ ...formData, priority: e.target.value })}><option value="Low">Low</option><option value="Medium">Medium</option><option value="High">High</option></select></div>
                  <div className="form-group"><label className="form-label">Valid Until</label><input type="date" className="input-field" value={formData.validUntil} onChange={e => setFormData({ ...formData, validUntil: e.target.value })} /></div>
                </div>
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="form-step-content animate-fade-in card" style={{ padding: '34px', border: 'none', background: 'var(--bg-card)', borderRadius: 20 }}>
               <h4 style={{ marginBottom: 28, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: 10, fontSize: 18, fontWeight: 700 }}>
                <DollarSign size={22} style={{ color: 'var(--accent)' }} /> Step 4: Financial Summary
              </h4>
              <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.8fr', gap: 40 }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.5fr', gap: 16, alignItems: 'center' }}>
                      <label className="form-label" style={{ fontWeight: 700 }}>Monthly Fee (Base)</label>
                      <div style={{ position: 'relative' }}>
                        <span style={{ position: 'absolute', left: 14, top: 12, color: 'var(--text-muted)', fontWeight: 600 }}>$</span>
                        <input type="number" className="input-field" style={{ paddingLeft: 30 }} value={formData.subtotal} onChange={e => setFormData({ ...formData, subtotal: e.target.value })} />
                      </div>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.5fr', gap: 16, alignItems: 'center' }}>
                      <label className="form-label" style={{ fontWeight: 600 }}>Discount Type</label>
                      <select className="input-field" value={formData.discountType} onChange={e => setFormData({ ...formData, discountType: e.target.value })}><option value="flat">Fixed Amount ($)</option><option value="percent">Percentage (%)</option></select>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.5fr', gap: 16, alignItems: 'center' }}>
                      <label className="form-label" style={{ fontWeight: 600 }}>Discount Value</label>
                      <input type="number" className="input-field" value={formData.discountValue} onChange={e => setFormData({ ...formData, discountValue: e.target.value })} />
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.5fr', gap: 16, alignItems: 'center' }}>
                      <label className="form-label" style={{ fontWeight: 600 }}>Tax Rate (%)</label>
                      <input type="number" className="input-field" value={formData.taxPercent} onChange={e => setFormData({ ...formData, taxPercent: e.target.value })} />
                    </div>
                </div>
                
                <div style={{ background: 'var(--bg-hover)', borderRadius: 20, padding: 30, display: 'flex', flexDirection: 'column', justifyContent: 'center', border: '1px dashed var(--border)' }}>
                   <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16, fontSize: 15 }}>
                      <span style={{ color: 'var(--text-secondary)' }}>Calculated Tax:</span>
                      <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>${totals.taxAmount}</span>
                   </div>
                   <div style={{ borderTop: '2px solid var(--border)', paddingTop: 20, marginTop: 10 }}>
                      <div style={{ fontSize: 14, color: 'var(--accent)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 8 }}>Total Monthly Payment</div>
                      <div style={{ fontSize: 42, fontWeight: 900, color: 'var(--text-primary)', letterSpacing: '-0.04em' }}>${totals.totalAmount}</div>
                   </div>
                </div>
              </div>
            </div>
          )}
        </div>

        <div style={{ padding: '24px 34px', borderTop: '1px solid var(--border)', background: 'var(--bg-card)', display: 'flex', justifyContent: 'space-between', borderRadius: '0 0 24px 24px', position: 'sticky', bottom: 0, zIndex: 10 }}>
          <button type="button" className="btn btn-secondary" onClick={step === 1 ? onClose : () => setStep(step - 1)} style={{ padding: '12px 24px', borderRadius: '12px', fontWeight: 600 }}>
             {step === 1 ? 'Cancel' : <><ArrowLeft size={18} /> Back</>}
          </button>
          
          <div style={{ display: 'flex', gap: 16 }}>
            {step < 4 ? (
              <button type="button" className="btn btn-primary" onClick={() => setStep(step + 1)} style={{ padding: '12px 32px', fontWeight: 700, borderRadius: '12px', boxShadow: '0 10px 15px -3px rgba(var(--accent-rgb), 0.3)' }}>
                Continue <ArrowRight size={18} />
              </button>
            ) : (
              <button type="button" className="btn btn-success" onClick={handleSubmit} style={{ padding: '12px 32px', fontWeight: 700, borderRadius: '12px', boxShadow: '0 10px 15px -3px rgba(16, 185, 129, 0.3)' }}>
                <CheckCircle size={18} /> {proposal ? 'Update Proposal' : 'Finalize & Create'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProposalModal;
