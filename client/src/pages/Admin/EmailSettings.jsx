import React, { useState, useEffect } from 'react';
import { getEmailTemplates, saveEmailTemplate, getEmailConfig, saveEmailConfig, deleteEmailConfig } from '../../services/api';
import { useConfirmation } from '../../context/ConfirmationContext';
import { Mail, Plus, Save, Settings, Trash2, Edit, CheckCircle } from 'lucide-react';

const EmailSettings = () => {
  const [templates, setTemplates] = useState([]);
  const [configs, setConfigs] = useState([]);
  const [selectedTemplate, setSelectedTemplate] = useState(null);
  const [selectedConfig, setSelectedConfig] = useState(null);
  const [activeTab, setActiveTab] = useState('templates');
  const { showAlert, confirm } = useConfirmation();

  useEffect(() => {
    fetchTemplates();
    fetchConfig();
  }, []);

  const fetchTemplates = async () => {
    try {
      const res = await getEmailTemplates();
      setTemplates(res.data);
    } catch (err) {
      console.error('Failed to fetch templates', err);
    }
  };

  const fetchConfig = async () => {
    try {
      const res = await getEmailConfig();
      setConfigs(res.data);
    } catch (err) {
      console.error('Failed to fetch config', err);
    }
  };

  const handleSaveTemplate = async (e) => {
    e.preventDefault();
    try {
      await saveEmailTemplate(selectedTemplate);
      setSelectedTemplate(null);
      fetchTemplates();
      showAlert('Success', 'Template saved');
    } catch (err) {
      showAlert('Error', 'Failed to save template: ' + (err.response?.data?.message || err.message));
    }
  };

  const handleSaveConfig = async (e) => {
    e.preventDefault();
    try {
      await saveEmailConfig(selectedConfig);
      setSelectedConfig(null);
      fetchConfig();
      showAlert('Success', 'Configuration saved');
    } catch (err) {
      showAlert('Error', 'Failed to save configuration: ' + (err.response?.data?.message || err.message));
    }
  };

  const handleDeleteConfig = async (id) => {
    const ok = await confirm({
      title: 'Delete SMTP Account',
      message: 'Are you sure you want to delete this configuration? You will no longer be able to send emails using this account.',
      type: 'danger'
    });
    if (!ok) return;

    try {
      await deleteEmailConfig(id);
      fetchConfig();
      showAlert('Success', 'Configuration deleted');
    } catch (err) {
      showAlert('Error', 'Failed to delete: ' + (err.response?.data?.message || err.message));
    }
  };

  const openNewConfig = () => {
    setSelectedConfig({
      host: '',
      port: 587,
      secure: false,
      auth: { user: '', pass: '' },
      isDefault: configs.length === 0 // Default true if it's the first one
    });
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <h1>Email Settings</h1>
        <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>Configure email templates and multiple SMTP accounts</p>
      </div>

      <div style={{ display: 'flex', gap: 20, marginTop: 24 }}>
        <div style={{ width: 200, display: 'flex', flexDirection: 'column', gap: 4 }}>
          <button className={`btn ${activeTab === 'templates' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setActiveTab('templates')} style={{ justifyContent: 'flex-start' }}><Mail size={16} /> Templates</button>
          <button className={`btn ${activeTab === 'config' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setActiveTab('config')} style={{ justifyContent: 'flex-start' }}><Settings size={16} /> SMTP Accounts</button>
        </div>

        <div style={{ flex: 1 }}>
          {activeTab === 'templates' && (
            <div className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                <h3>Templates</h3>
                <button className="btn btn-sm btn-primary" onClick={() => setSelectedTemplate({ name: '', subject: '', body: '' })}><Plus size={16} /> New Template</button>
              </div>
              <table className="data-table">
                <thead><tr><th>Name</th><th>Subject</th><th>Action</th></tr></thead>
                <tbody>
                  {templates.map(t => (
                    <tr key={t._id}>
                      <td>{t.name}</td><td>{t.subject}</td>
                      <td>
                        <button className="btn btn-sm btn-secondary" onClick={() => setSelectedTemplate(t)}><Edit size={14} /></button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {selectedTemplate && (
                <div className="modal-overlay">
                  <div
                    className="modal-content"
                    style={{
                      maxWidth: 800,
                      width: '95%',
                      padding: 0,
                      borderRadius: 20,
                      overflow: 'hidden',
                      boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)',
                      background: 'var(--bg-card)',
                    }}
                  >
                    <div style={{
                      padding: '24px 30px',
                      borderBottom: '1px solid var(--border)',
                      display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                      background: 'linear-gradient(to right, var(--bg-card), var(--bg-hover))'
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <div style={{ background: 'var(--accent)', color: '#fff', borderRadius: 10, padding: 8, display: 'flex' }}>
                          <Mail size={20} />
                        </div>
                        <div>
                          <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>{selectedTemplate._id ? 'Edit Template' : 'New Email Template'}</h2>
                          <p style={{ margin: '2px 0 0', fontSize: 12, color: 'var(--text-muted)' }}>Design your automated email correspondence</p>
                        </div>
                      </div>
                      <button onClick={() => setSelectedTemplate(null)} className="btn-close">✕</button>
                    </div>

                    <form onSubmit={handleSaveTemplate} style={{ padding: '30px', display: 'flex', flexDirection: 'column', gap: 24 }}>
                      
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 20 }}>
                        <div className="form-group">
                          <label className="form-label" style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-secondary)' }}>Template Name</label>
                          <input 
                            className="input-field" 
                            placeholder="e.g. Welcome Email" 
                            required 
                            value={selectedTemplate.name} 
                            onChange={e => setSelectedTemplate({ ...selectedTemplate, name: e.target.value })} 
                            style={{ height: 44, fontSize: 14, background: 'var(--bg-hover)', border: '1px solid var(--border)' }} 
                          />
                        </div>
                        <div className="form-group">
                          <label className="form-label" style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-secondary)' }}>Email Subject Line</label>
                          <input 
                            className="input-field" 
                            placeholder="e.g. Action Required: Welcome to Vahlay Consulting" 
                            required 
                            value={selectedTemplate.subject} 
                            onChange={e => setSelectedTemplate({ ...selectedTemplate, subject: e.target.value })} 
                            style={{ height: 44, fontSize: 14, background: 'var(--bg-hover)', border: '1px solid var(--border)' }} 
                          />
                        </div>
                      </div>

                      <div className="form-group" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
                          <label className="form-label" style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-secondary)', margin: 0 }}>Message Body (HTML Supported)</label>
                          <div style={{ 
                            fontSize: 11, color: 'var(--accent)', background: 'var(--accent-light)', 
                            padding: '4px 10px', borderRadius: 6, fontWeight: 600, border: '1px solid var(--accent)' 
                          }}>
                            <strong>Variables:</strong> {'{{clientName}}, {{amount}}, {{currency}}, {{salesPerson}}...'}
                          </div>
                        </div>
                        <textarea 
                          className="input-field" 
                          rows={14} 
                          required 
                          value={selectedTemplate.body} 
                          onChange={e => setSelectedTemplate({ ...selectedTemplate, body: e.target.value })} 
                          placeholder="Write your email HTML content here..." 
                          style={{ 
                            fontFamily: 'JetBrains Mono, SFMono-Regular, Consolas, monospace', 
                            fontSize: 13,
                            lineHeight: 1.6,
                            padding: '16px',
                            background: '#0f172a',
                            color: '#e2e8f0',
                            border: '1px solid rgba(255,255,255,0.1)',
                            borderRadius: 12,
                            boxShadow: 'inset 0 2px 20px rgba(0,0,0,0.4)',
                            resize: 'vertical'
                          }} 
                        />
                      </div>

                      <div className="modal-footer" style={{ borderTop: 'none', marginTop: 10, padding: 0 }}>
                        <button type="button" className="btn btn-secondary" onClick={() => setSelectedTemplate(null)} style={{ padding: '10px 24px', borderRadius: 10 }}>Cancel</button>
                        <button type="submit" className="btn btn-primary" style={{ padding: '10px 32px', borderRadius: 10, fontWeight: 600, boxShadow: '0 4px 12px var(--accent-light)' }}>
                          <Save size={18} /> {selectedTemplate._id ? 'Update Template' : 'Save Template'}
                        </button>
                      </div>
                    </form>
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'config' && (
            <div className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                <h3>SMTP Configurations</h3>
                <button className="btn btn-sm btn-primary" onClick={openNewConfig}><Plus size={16} /> New Account</button>
              </div>

              <div className="table-responsive">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Account Email</th>
                      <th>Host / Port</th>
                      <th>Implicit SSL</th>
                      <th>Default</th>
                      <th style={{ textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {configs.length === 0 ? (
                      <tr><td colSpan={5} style={{ textAlign: 'center', padding: 30, color: 'var(--text-muted)' }}>No accounts configured</td></tr>
                    ) : configs.map(c => (
                      <tr key={c._id}>
                        <td style={{ fontWeight: 600 }}>{c.auth?.user}</td>
                        <td>{c.host}:{c.port}</td>
                        <td>{c.secure ? <span className="badge badge-approved">Yes</span> : <span className="badge badge-pending">No (STARTTLS)</span>}</td>
                        <td>{c.isDefault ? <CheckCircle size={18} color="var(--success)" /> : <span style={{ color: 'var(--text-muted)', fontSize: 20 }}>—</span>}</td>
                        <td style={{ textAlign: 'right' }}>
                          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                            <button className="btn btn-sm btn-secondary" onClick={() => setSelectedConfig(c)}><Edit size={14} /></button>
                            <button className="btn btn-sm btn-danger" onClick={() => handleDeleteConfig(c._id)}><Trash2 size={14} /></button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {selectedConfig && (
                <div className="modal-overlay">
                  <div
                    className="modal-content"
                    style={{
                      maxWidth: 640,
                      width: '95%',
                      padding: 0,
                      borderRadius: 20,
                      overflow: 'hidden',
                      boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)',
                      background: 'var(--bg-card)',
                    }}
                  >
                    <div style={{
                      padding: '24px 30px',
                      borderBottom: '1px solid var(--border)',
                      display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                      background: 'linear-gradient(to right, var(--bg-card), var(--bg-hover))'
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <div style={{ background: 'var(--accent)', color: '#fff', borderRadius: 10, padding: 8, display: 'flex' }}>
                          <Settings size={20} />
                        </div>
                        <div>
                          <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>{selectedConfig._id ? 'Edit SMTP account' : 'New SMTP configuration'}</h2>
                          <p style={{ margin: '2px 0 0', fontSize: 12, color: 'var(--text-muted)' }}>Configure your server details for sending emails</p>
                        </div>
                      </div>
                      <button onClick={() => setSelectedConfig(null)} className="btn-close">✕</button>
                    </div>

                    <form onSubmit={handleSaveConfig} style={{ padding: '30px' }}>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
                        {/* Server Settings Group */}
                        <div style={{ gridColumn: 'span 2' }}>
                          <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
                            <div style={{ width: 4, height: 4, borderRadius: '50%', background: 'var(--accent)' }}></div>
                            Server Information
                          </div>
                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 140px', gap: 16 }}>
                            <div className="form-group">
                              <label className="form-label">SMTP Host</label>
                              <input className="input-field" required placeholder="smtp.gmail.com" value={selectedConfig.host} onChange={e => setSelectedConfig({ ...selectedConfig, host: e.target.value })} style={{ height: 42 }} />
                            </div>
                            <div className="form-group">
                              <label className="form-label">Port</label>
                              <input type="number" className="input-field" required placeholder="587" value={selectedConfig.port} onChange={e => setSelectedConfig({ ...selectedConfig, port: parseInt(e.target.value) })} style={{ height: 42 }} />
                            </div>
                          </div>
                        </div>

                        <div style={{ gridColumn: 'span 2' }}>
                          <div className="form-group">
                            <label className="form-label">Security Protocol</label>
                            <select
                              className="input-field"
                              value={selectedConfig.secure}
                              onChange={e => setSelectedConfig({ ...selectedConfig, secure: e.target.value === 'true' })}
                              style={{ height: 42, background: 'var(--bg-hover)' }}
                            >
                              <option value="true">Implicit SSL/TLS (Standard for Port 465)</option>
                              <option value="false">STARTTLS / Plain (Standard for Port 587/25)</option>
                            </select>
                            <p style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>Note: Gmail and Outlook usually use Port 587 with STARTTLS (Secure: No).</p>
                          </div>
                        </div>

                        {/* Auth Group */}
                        <div style={{ gridColumn: 'span 2', marginTop: 8 }}>
                          <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
                            <div style={{ width: 4, height: 4, borderRadius: '50%', background: 'var(--accent)' }}></div>
                            Authentication Details
                          </div>
                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                            <div className="form-group">
                              <label className="form-label">Username / Email</label>
                              <input className="input-field" required placeholder="prajapati.v@company.com" value={selectedConfig.auth.user} onChange={e => setSelectedConfig({ ...selectedConfig, auth: { ...selectedConfig.auth, user: e.target.value } })} style={{ height: 42 }} />
                            </div>
                            <div className="form-group">
                              <label className="form-label">Password / App Key</label>
                              <input type="password" className="input-field" required placeholder="••••••••••••" value={selectedConfig.auth.pass} onChange={e => setSelectedConfig({ ...selectedConfig, auth: { ...selectedConfig.auth, pass: e.target.value } })} style={{ height: 42 }} />
                            </div>
                          </div>
                        </div>

                        <div style={{ gridColumn: 'span 2', background: 'var(--accent-light)', padding: '12px 16px', borderRadius: 12, border: '1px solid var(--accent)', display: 'flex', alignItems: 'center', gap: 12 }}>
                          <input
                            type="checkbox"
                            className="checkbox-custom"
                            id="is_default_cfg"
                            checked={selectedConfig.isDefault}
                            onChange={e => setSelectedConfig({ ...selectedConfig, isDefault: e.target.checked })}
                            style={{ width: 18, height: 18, cursor: 'pointer' }}
                          />
                          <label htmlFor="is_default_cfg" style={{ fontSize: 14, fontWeight: 500, color: 'var(--accent)', cursor: 'pointer' }}>
                            Make this my primary Sending Account
                          </label>
                        </div>
                      </div>

                      <div className="modal-footer" style={{ borderTop: 'none', marginTop: 20 }}>
                        <button type="button" className="btn btn-secondary" onClick={() => setSelectedConfig(null)} style={{ padding: '10px 24px', borderRadius: 10 }}>Cancel</button>
                        <button type="submit" className="btn btn-primary" style={{ padding: '10px 32px', borderRadius: 10, fontWeight: 600, boxShadow: '0 4px 12px var(--accent-light)' }}>
                          <Save size={18} /> {selectedConfig._id ? 'Update account' : 'Create account'}
                        </button>
                      </div>
                    </form>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default EmailSettings;
