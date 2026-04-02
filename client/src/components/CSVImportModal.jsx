import { useState } from 'react';
import { X, Upload, FileType, CheckCircle, AlertCircle } from 'lucide-react';
import { createLead } from '../services/api';

const CSVImportModal = ({ onClose, onSave }) => {
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState(null);
  const [error, setError] = useState('');

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile && (selectedFile.name.endsWith('.csv') || selectedFile.name.endsWith('.xlsx'))) {
      setFile(selectedFile);
      setError('');
    } else {
      setError('Please select a valid CSV or Excel file.');
      setFile(null);
    }
  };

  const handleImport = async () => {
    if (!file) return;
    setLoading(true);
    setError('');
    
    // Simulate parsing and importing for demonstration
    // In a real scenario, this would use a library like PapaParse or send to a specialized backend endpoint
    try {
      const reader = new FileReader();
      reader.onload = async (e) => {
        const text = e.target.result;
        const rows = text.split('\n').filter(r => r.trim());
        const headers = rows[0].split(',').map(h => h.trim().toLowerCase());
        
        const nameIdx = headers.indexOf('name');
        const phoneIdx = headers.indexOf('phone');
        const emailIdx = headers.indexOf('email');
        
        if (nameIdx === -1 || phoneIdx === -1) {
          setError('File must contain "name" and "phone" columns.');
          setLoading(false);
          return;
        }

        const leadsToCreate = rows.slice(1).map(row => {
          const cells = row.split(',').map(c => c.trim().replace(/"/g, ''));
          return {
            name: cells[nameIdx],
            phone: cells[phoneIdx],
            email: emailIdx !== -1 ? cells[emailIdx] : '',
            source: 'CSV Import'
          };
        }).filter(l => l.name && l.phone);

        let successCount = 0;
        let failCount = 0;

        for (const leadData of leadsToCreate) {
          try {
            await createLead(leadData);
            successCount++;
          } catch (err) {
            failCount++;
          }
        }

        setResults({ success: successCount, failed: failCount, total: leadsToCreate.length });
        setLoading(false);
        if (successCount > 0) onSave?.();
      };
      reader.readAsText(file);
    } catch (err) {
      setError('Import process failed. Please check the file format.');
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-box" onClick={e => e.stopPropagation()} style={{ maxWidth: 500 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <h3 style={{ fontWeight: 700 }}>Import Leads from CSV</h3>
          <button onClick={onClose} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
            <X size={20} />
          </button>
        </div>

        {!results ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div 
              style={{
                border: '2px dashed var(--border)', borderRadius: 12, padding: 40,
                textAlign: 'center', background: 'rgba(255,255,255,0.02)',
                display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12,
                cursor: 'pointer'
              }}
              onClick={() => document.getElementById('csvInput').click()}
            >
              <div style={{ width: 48, height: 48, borderRadius: '50%', background: 'var(--bg-hover)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--accent)' }}>
                <FileType size={24} />
              </div>
              <div>
                <div style={{ fontWeight: 600 }}>{file ? file.name : 'Click to upload or drag and drop'}</div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>Supported formats: .CSV, .XLSX</div>
              </div>
              <input id="csvInput" type="file" accept=".csv, .xlsx" style={{ display: 'none' }} onChange={handleFileChange} />
            </div>

            {error && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 16px', background: 'rgba(239,68,68,0.1)', borderRadius: 8, color: '#ef4444', fontSize: 13 }}>
                <AlertCircle size={14} /> {error}
              </div>
            )}

            <div style={{ background: 'var(--bg-hover)', borderRadius: 8, padding: 12, fontSize: 12, color: 'var(--text-secondary)' }}>
              <strong>Tip:</strong> Ensure your file has headers like <code>name</code>, <code>phone</code>, and <code>email</code> for successful mapping.
            </div>

            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
              <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
              <button className="btn btn-primary" onClick={handleImport} disabled={!file || loading}>
                {loading ? 'Processing...' : 'Start Import'}
              </button>
            </div>
          </div>
        ) : (
          <div style={{ textAlign: 'center', padding: '20px 0' }}>
            <div style={{ width: 64, height: 64, borderRadius: '50%', background: 'rgba(34,197,94,0.1)', color: '#22c55e', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
              <CheckCircle size={32} />
            </div>
            <h4 style={{ fontWeight: 700, marginBottom: 8 }}>Import Complete!</h4>
            <p style={{ color: 'var(--text-secondary)', fontSize: 14 }}>
              Successfully imported <strong>{results.success}</strong> out of {results.total} leads.
              {results.failed > 0 && <span style={{ color: '#ef4444', display: 'block', marginTop: 4 }}>{results.failed} leads failed to import.</span>}
            </p>
            <button className="btn btn-primary" style={{ marginTop: 24, width: '100%' }} onClick={onClose}>Done</button>
          </div>
        )}
      </div>
    </div>
  );
};

export default CSVImportModal;
