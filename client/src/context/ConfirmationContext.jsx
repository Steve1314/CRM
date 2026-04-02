import React, { createContext, useContext, useState, useCallback } from 'react';

const ConfirmationContext = createContext();

export const useConfirmation = () => {
  const context = useContext(ConfirmationContext);
  if (!context) {
    throw new Error('useConfirmation must be used within a ConfirmationProvider');
  }
  return context;
};

export const ConfirmationProvider = ({ children }) => {
  const [modalConfig, setModalConfig] = useState({
    isOpen: false,
    title: '',
    message: '',
    type: 'confirm', // 'confirm' or 'alert'
    resolve: null,
  });

  const confirm = useCallback((options) => {
    return new Promise((resolve) => {
      setModalConfig({
        isOpen: true,
        title: options.title || 'Are you sure?',
        message: options.message || '',
        type: options.type || 'confirm',
        resolve,
      });
    });
  }, []);

  const showAlert = useCallback((title, message) => {
    return confirm({ title, message, type: 'alert' });
  }, [confirm]);

  const close = useCallback((result) => {
    setModalConfig((prev) => ({ ...prev, isOpen: false }));
    if (modalConfig.resolve) {
      modalConfig.resolve(result);
    }
  }, [modalConfig]);

  return (
    <ConfirmationContext.Provider value={{ confirm, showAlert }}>
      {children}
      {modalConfig.isOpen && (
        <ConfirmationModal 
          config={modalConfig} 
          onConfirm={() => close(true)} 
          onCancel={() => close(false)} 
        />
      )}
    </ConfirmationContext.Provider>
  );
};

// Internal Modal Component to avoid circular dependency or separate file issues in provider
import { AlertCircle, HelpCircle, Info, X } from 'lucide-react';

const ConfirmationModal = ({ config, onConfirm, onCancel }) => {
  return (
    <div className="modal-overlay" style={{ zIndex: 9999 }}>
      <div className="modal-content" style={{ maxWidth: 400, padding: 0, overflow: 'hidden', animation: 'modalSlideUp 0.3s ease-out' }}>
        <div style={{ padding: '24px 24px 16px', display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
          <div style={{ 
            width: 56, height: 56, borderRadius: '50%', 
            background: config.type === 'danger' ? 'rgba(239, 68, 68, 0.1)' : 'rgba(99, 102, 241, 0.1)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 16,
            color: config.type === 'danger' ? '#ef4444' : '#6366f1'
          }}>
            {config.type === 'danger' ? <AlertCircle size={32} /> : config.type === 'confirm' ? <HelpCircle size={32} /> : <Info size={32} />}
          </div>
          <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 8, color: '#fff' }}>{config.title}</h2>
          <p style={{ fontSize: 14, color: 'rgba(255,255,255,0.6)', lineHeight: 1.5 }}>{config.message}</p>
        </div>
        
        <div style={{ padding: '16px 24px 24px', display: 'flex', gap: 12 }}>
          {config.type !== 'alert' && (
            <button className="btn btn-secondary" onClick={onCancel} style={{ flex: 1 }}>
              Cancel
            </button>
          )}
          <button className={`btn ${config.type === 'danger' ? 'btn-danger' : 'btn-primary'}`} onClick={onConfirm} style={{ flex: 1 }}>
            {config.type === 'alert' ? 'OK' : 'Confirm'}
          </button>
        </div>
        
        <button onClick={onCancel} style={{ position: 'absolute', top: 12, right: 12, background: 'none', border: 'none', color: 'rgba(255,255,255,0.4)', cursor: 'pointer' }}>
          <X size={18} />
        </button>
      </div>
    </div>
  );
};
