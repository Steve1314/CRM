import { useState } from 'react';
import { createLead } from '../services/api';
import { X } from 'lucide-react';

const LeadModal = ({ onClose, onSave }) => {
  const [form, setForm] = useState({ 
    name: '', phone: '', email: '', source: '',
    companyName: '', company: '', address: '', city: '', state: '', 
    zipCode: '', website: '', title: '', industry: '', service: '', 
    reason: '', type: '', comments: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await createLead(form);
      onSave?.();
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create lead');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose} style={{ overflowY: 'auto', padding: '40px 0' }}>
      <div className="modal-box" onClick={e => e.stopPropagation()} style={{ maxWidth: 700, margin: 'auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <h3 style={{ fontWeight: 700 }}>Create New Lead</h3>
          <button onClick={onClose} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
            <X size={20} />
          </button>
        </div>

        {error && <div style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: 8, padding: '10px 14px', color: '#ef4444', fontSize: 13, marginBottom: 16 }}>{error}</div>}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
            {[{
              title: 'Personal Details',
              fields: [
                { label: 'Full Name *', key: 'name', type: 'text', placeholder: 'John Doe', required: true },
                { label: 'Phone Number *', key: 'phone', type: 'tel', placeholder: '+1 234 567 8900', required: true },
                { label: 'Email Address', key: 'email', type: 'email', placeholder: 'john@example.com' },
                { label: 'Lead Source', key: 'source', type: 'text', placeholder: 'Facebook, Website, Referral...' },
              ]
            }, {
              title: 'Location',
              fields: [
                { label: 'Address', key: 'address', type: 'text', placeholder: '123 Main St', fullWidth: true },
                { label: 'City', key: 'city', type: 'text', placeholder: 'New York' },
                { label: 'State', key: 'state', type: 'text', placeholder: 'NY' },
                { label: 'Zip Code', key: 'zipCode', type: 'text', placeholder: '10001' },
              ]
            }, {
              title: 'Company & Role',
              fields: [
                { label: 'Company Name', key: 'companyName', type: 'text', placeholder: 'Acme Corp' },
                { label: 'Company (Alt)', key: 'company', type: 'text', placeholder: 'Optional fallback' },
                { label: 'Job Title', key: 'title', type: 'text', placeholder: 'Manager' },
                { label: 'Industry', key: 'industry', type: 'text', placeholder: 'Technology' },
                { label: 'Website', key: 'website', type: 'text', placeholder: 'https://example.com' },
              ]
            }, {
              title: 'Other Details',
              fields: [
                { label: 'Service Interested In', key: 'service', type: 'text', placeholder: 'Consulting' },
                { label: 'Lead Type', key: 'type', type: 'text', placeholder: 'B2B, B2C...' },
                { label: 'Reason for Contact', key: 'reason', type: 'text', placeholder: 'Looking for a solution', fullWidth: true },
              ]
            }].map(section => (
              <div key={section.title}>
                <h4 style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 12, borderBottom: '1px solid var(--border)', paddingBottom: 6 }}>{section.title}</h4>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                  {section.fields.map(({ label, key, type, placeholder, required, fullWidth }) => (
                    <div key={key} className="form-group" style={{ gridColumn: fullWidth ? '1 / -1' : 'auto' }}>
                      <label className="form-label">{label}</label>
                      <input type={type} className="input-field" placeholder={placeholder}
                        value={form[key]} onChange={e => setForm({ ...form, [key]: e.target.value })}
                        required={required} />
                    </div>
                  ))}
                  
                  {/* Append global Comments at the end of Other Details */}
                  {section.title === 'Other Details' && (
                    <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                      <label className="form-label">Comments</label>
                      <textarea className="input-field" placeholder="Additional notes..." rows={3}
                        value={form.comments} onChange={e => setForm({ ...form, comments: e.target.value })} />
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div style={{ display: 'flex', gap: 10, marginTop: 4, justifyContent: 'flex-end', borderTop: '1px solid var(--border)', paddingTop: 16 }}>
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? 'Creating...' : 'Create Lead'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default LeadModal;
