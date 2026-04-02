import React, { useState, useEffect } from 'react';
import { createConfirmation, updateConfirmation } from '../services/api';
import { useConfirmation } from '../context/ConfirmationContext';
import { format } from 'date-fns';
import { X, FileCheck, User, DollarSign, ArrowRight, ArrowLeft, CheckCircle, TrendingUp, ShieldCheck, FileText } from 'lucide-react';

const ConfirmationModal = ({ isOpen, onClose, onSave, confirmation = null, lead = null }) => {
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
    // Common New Fields
    startTime: '', completionTime: '', pseudoName: '',
    saleClosedBy: '', extensionNumber: '',
    // Confirmation Specific
    idProcess: '', supportComments: '', saleDate: '',
    callRecReceived: 'No', supportNotes: ''
  });

  useEffect(() => {
    if (isOpen && !confirmation && !formData.startTime) {
      setFormData(prev => ({ ...prev, startTime: new Date().toISOString() }));
    }
  }, [isOpen, confirmation]);

  useEffect(() => {
    if (confirmation) {
      setFormData({
        ...confirmation,
        validUntil: confirmation.validUntil ? new Date(confirmation.validUntil).toISOString().split('T')[0] : '',
        saleDate: confirmation.saleDate ? new Date(confirmation.saleDate).toISOString().split('T')[0] : '',
        leadId: confirmation.leadId?._id || confirmation.leadId || '',
        startTime: confirmation.startTime || '',
        completionTime: confirmation.completionTime || ''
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
  }, [confirmation, lead]);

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
      if (confirmation?._id) {
        await updateConfirmation(confirmation._id, submitData);
      } else {
        await createConfirmation(submitData);
      }
      onSave();
      onClose();
    } catch (err) {
      showAlert('Error', 'Failed to save confirmation: ' + (err.response?.data?.message || err.message));
    }
  };

  if (!isOpen) return null;

  const steps = [
    { id: 1, title: 'Sale Info', icon: <TrendingUp size={18} /> },
    { id: 2, title: 'Customer', icon: <User size={18} /> },
    { id: 3, title: 'Support/QC', icon: <ShieldCheck size={18} /> },
    { id: 4, title: 'Deal', icon: <FileText size={18} /> },
    { id: 5, title: 'Financials', icon: <DollarSign size={18} /> }
  ];

  const renderStepIndicator = () => (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 35, position: 'relative' }}>
      <div style={{ position: 'absolute', top: 22, left: '8%', right: '8%', height: 3, background: 'var(--border)', zIndex: 0, borderRadius: 2 }}></div>
      <div style={{ position: 'absolute', top: 22, left: '8%', width: `${(step - 1) * 21}%`, height: 3, background: 'var(--accent)', zIndex: 0, transition: 'width 0.4s ease', borderRadius: 2 }}></div>
      {steps.map((s) => (
        <div key={s.id} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', zIndex: 1, gap: 10 }}>
          <div style={{
            width: 44, height: 44, borderRadius: '50%',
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
            fontSize: 11, fontWeight: step >= s.id ? 700 : 500,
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
      <div className="modal-content" style={{ maxWidth: 950, width: '95%', maxHeight: '94vh', overflowY: 'auto', borderRadius: '24px', display: 'flex', flexDirection: 'column', background: 'var(--bg-primary)', boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)' }}>
        <div style={{ padding: '24px 34px', background: 'var(--bg-card)', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', position: 'sticky', top: 0, zIndex: 10, borderRadius: '24px 24px 0 0' }}>
          <div>
            <h2 style={{ fontSize: 22, fontWeight: 800, margin: 0, color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>{confirmation ? `Edit Confirmation` : 'New Sales Confirmation'}</h2>
            <p style={{ margin: '4px 0 0', color: 'var(--text-muted)', fontSize: 13 }}>Final verification and order entry step.</p>
          </div>
          <button onClick={onClose} className="btn-icon" style={{ background: 'var(--bg-hover)', border: 'none', padding: 10, borderRadius: '50%', cursor: 'pointer', color: 'var(--text-secondary)' }}><X size={22} /></button>
        </div>

        <div style={{ padding: '34px', flex: 1 }}>
          {renderStepIndicator()}

          {step === 1 && (
            <div className="form-step-content animate-fade-in card" style={{ padding: '34px', border: 'none', background: 'var(--bg-card)', borderRadius: 20 }}>
              <h4 style={{ marginBottom: 28, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: 10, fontSize: 18, fontWeight: 700 }}>
                <TrendingUp size={22} style={{ color: 'var(--accent)' }} /> Step 1: Agent & Sales Info
              </h4>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 28 }}>
                <div className="form-group"><label className="form-label">Pseudo Name</label><input className="input-field" value={formData.pseudoName} onChange={e => setFormData({ ...formData, pseudoName: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Extension Number</label><input className="input-field" value={formData.extensionNumber} onChange={e => setFormData({ ...formData, extensionNumber: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Sale Closed By</label><input className="input-field" value={formData.saleClosedBy} onChange={e => setFormData({ ...formData, saleClosedBy: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Start Time</label><input className="input-field" value={formData.startTime ? format(new Date(formData.startTime), 'HH:mm:ss') : ''} readOnly style={{ background: 'var(--bg-hover)' }} /></div>
              </div>
              <div className="form-group" style={{ marginTop: 24 }}><label className="form-label">Internal Comments</label><textarea className="input-field" rows={3} value={formData.description} onChange={e => setFormData({ ...formData, description: e.target.value })} /></div>
            </div>
          )}

          {step === 2 && (
            <div className="form-step-content animate-fade-in card" style={{ padding: '34px', border: 'none', background: 'var(--bg-card)', borderRadius: 20 }}>
              <h4 style={{ marginBottom: 28, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: 10, fontSize: 18, fontWeight: 700 }}>
                <User size={22} style={{ color: 'var(--accent)' }} /> Step 2: Customer Identity
              </h4>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 24 }}>
                <div className="form-group"><label className="form-label">First Name <span style={{ color: 'var(--danger)' }}>*</span></label><input className="input-field" required value={formData.firstName} onChange={e => setFormData({ ...formData, firstName: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Last Name <span style={{ color: 'var(--danger)' }}>*</span></label><input className="input-field" required value={formData.lastName} onChange={e => setFormData({ ...formData, lastName: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Email <span style={{ color: 'var(--danger)' }}>*</span></label><input className="input-field" required value={formData.clientEmail} onChange={e => setFormData({ ...formData, clientEmail: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Main Number</label><input className="input-field" value={formData.clientPhone} onChange={e => setFormData({ ...formData, clientPhone: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Cell Number</label><input className="input-field" value={formData.customerCellNumber} onChange={e => setFormData({ ...formData, customerCellNumber: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Additional Numbers</label><input className="input-field" value={formData.additionalNumbers} onChange={e => setFormData({ ...formData, additionalNumbers: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Current LEC</label><input className="input-field" value={formData.currentLEC} onChange={e => setFormData({ ...formData, currentLEC: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Business Name</label><input className="input-field" value={formData.companyName} onChange={e => setFormData({ ...formData, companyName: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Industry</label><input className="input-field" value={formData.industry} onChange={e => setFormData({ ...formData, industry: e.target.value })} /></div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr', gap: 16, marginTop: 24 }}>
                <div className="form-group"><label className="form-label">Address</label><input className="input-field" value={formData.address} onChange={e => setFormData({ ...formData, address: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">City</label><input className="input-field" value={formData.city} onChange={e => setFormData({ ...formData, city: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">State</label><input className="input-field" value={formData.state} onChange={e => setFormData({ ...formData, state: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Zip</label><input className="input-field" value={formData.zipCode} onChange={e => setFormData({ ...formData, zipCode: e.target.value })} /></div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="form-step-content animate-fade-in card" style={{ padding: '34px', border: 'none', background: 'var(--bg-card)', borderRadius: 20 }}>
              <h4 style={{ marginBottom: 28, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: 10, fontSize: 18, fontWeight: 700 }}>
                <ShieldCheck size={22} style={{ color: 'var(--accent)' }} /> Step 3: Support & Verification
              </h4>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 28 }}>
                <div className="form-group"><label className="form-label">ID-Process</label><input className="input-field" value={formData.idProcess} onChange={e => setFormData({ ...formData, idProcess: e.target.value })} placeholder="Process ID number" /></div>
                <div className="form-group"><label className="form-label">Sale Date</label><input className="input-field" type="date" value={formData.saleDate} onChange={e => setFormData({ ...formData, saleDate: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Call Rec Received?</label>
                  <select className="input-field" value={formData.callRecReceived} onChange={e => setFormData({ ...formData, callRecReceived: e.target.value })}>
                    <option value="Yes">Yes</option><option value="No">No</option><option value="Pending">Pending</option>
                  </select>
                </div>
                <div className="form-group"><label className="form-label">Support Comments</label><input className="input-field" value={formData.supportComments} onChange={e => setFormData({ ...formData, supportComments: e.target.value })} /></div>
              </div>
              <div className="form-group" style={{ marginTop: 24 }}><label className="form-label">Support Notes</label><textarea className="input-field" rows={4} value={formData.supportNotes} onChange={e => setFormData({ ...formData, supportNotes: e.target.value })} placeholder="Detailed support/QC notes..." /></div>
            </div>
          )}

          {step === 4 && (
            <div className="form-step-content animate-fade-in card" style={{ padding: '34px', border: 'none', background: 'var(--bg-card)', borderRadius: 20 }}>
              <h4 style={{ marginBottom: 28, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: 10, fontSize: 18, fontWeight: 700 }}>
                <FileText size={22} style={{ color: 'var(--accent)' }} /> Step 4: Deal Details
              </h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
                <div className="form-group"><label className="form-label">Deal Offered <span style={{ color: 'var(--danger)' }}>*</span></label><textarea className="input-field" required rows={5} value={formData.details} onChange={e => setFormData({ ...formData, details: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Confirmation Subject</label><input className="input-field" value={formData.title} onChange={e => setFormData({ ...formData, title: e.target.value })} /></div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
                  <div className="form-group"><label className="form-label">Payment Terms</label><input className="input-field" value={formData.paymentTerms} onChange={e => setFormData({ ...formData, paymentTerms: e.target.value })} /></div>
                  <div className="form-group"><label className="form-label">Contract End Date</label><input type="date" className="input-field" value={formData.validUntil} onChange={e => setFormData({ ...formData, validUntil: e.target.value })} /></div>
                </div>
              </div>
            </div>
          )}

          {step === 5 && (
            <div className="form-step-content animate-fade-in card" style={{ padding: '34px', border: 'none', background: 'var(--bg-card)', borderRadius: 20 }}>
               <h4 style={{ marginBottom: 28, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: 10, fontSize: 18, fontWeight: 700 }}>
                <DollarSign size={22} style={{ color: 'var(--accent)' }} /> Step 5: Financial Summary
              </h4>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 40, alignItems: 'center' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                  <div className="form-group"><label className="form-label">Base Monthly Fee ($)</label><input type="number" className="input-field" value={formData.subtotal} onChange={e => setFormData({ ...formData, subtotal: e.target.value })} /></div>
                  <div className="form-group"><label className="form-label">Discount Value</label><input type="number" className="input-field" value={formData.discountValue} onChange={e => setFormData({ ...formData, discountValue: e.target.value })} /></div>
                  <div className="form-group"><label className="form-label">Tax Rate (%)</label><input type="number" className="input-field" value={formData.taxPercent} onChange={e => setFormData({ ...formData, taxPercent: e.target.value })} /></div>
                </div>
                <div style={{ background: 'var(--bg-hover)', borderRadius: 20, padding: 40, textAlign: 'center' }}>
                   <div style={{ fontSize: 13, textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--text-muted)' }}>Confirmed Monthly Bill</div>
                   <div style={{ fontSize: 48, fontWeight: 900, margin: '14px 0' }}>${totals.totalAmount}</div>
                   <div style={{ fontSize: 12, color: 'var(--accent)' }}>Tax Incl. (${totals.taxAmount})</div>
                </div>
              </div>
            </div>
          )}
        </div>

        <div style={{ padding: '24px 34px', borderTop: '1px solid var(--border)', background: 'var(--bg-card)', display: 'flex', justifyContent: 'space-between', borderRadius: '0 0 24px 24px' }}>
          <button type="button" className="btn btn-secondary" onClick={step === 1 ? onClose : () => setStep(step - 1)}>
             {step === 1 ? 'Cancel' : 'Back'}
          </button>
          <div style={{ display: 'flex', gap: 16 }}>
            {step < 5 ? (
              <button type="button" className="btn btn-primary" onClick={() => setStep(step + 1)}>
                Next Step <ArrowRight size={18} />
              </button>
            ) : (
              <button type="button" className="btn btn-success" onClick={handleSubmit}>
                <CheckCircle size={18} /> {confirmation ? 'Save Changes' : 'Finalize Confirmation'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ConfirmationModal;
