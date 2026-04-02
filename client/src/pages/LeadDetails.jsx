import { useEffect, useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useParams, useNavigate } from 'react-router-dom';
import { getLeads, getLead, getFollowUps, createFollowUp, transferLead, getQC, updateQC, scheduleInstallation, updateInstallation, getInstallation, transferToTeammate, getUsers, lockLead, unlockLead, getActivityLogs, updateLead, uploadRecording, deleteRecording, analyzeRecording, analyzeCombined, getAnalysisReport, uploadDocument, deleteDocument, createReminder, getLeadReminders, cancelReminder, getEmailTemplates, getEmailConfig } from '../services/api';

const API_BASE_URL = import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:5000';
import { io } from 'socket.io-client';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';
import {
  ArrowLeft, Send, Calendar, CheckCircle, XCircle, AlertCircle, Users, Plus,
  RotateCcw, Sparkles, User, MessageSquare, AlertTriangle, ListChecks,
  CheckSquare, FileText, Share2, Headphones, Activity, Trash2,
  LayoutDashboard, UserCircle, ShieldAlert, BarChart3, Crosshair,
  CheckCircle2, ScrollText, Copy, RefreshCw, Search, Clock, Save, Info, TrendingUp, ShieldCheck, Eye, Phone
} from 'lucide-react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

const cn = (...inputs) => twMerge(clsx(inputs));

const ScoreRing = ({ value, label, colorClass }) => {
  const radius = 18;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (value / 100) * circumference;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
      <svg width="48" height="48" viewBox="0 0 45 45" style={{ transform: 'rotate(-90deg)' }}>
        <circle cx="22.5" cy="22.5" r={radius} fill="transparent" stroke="var(--bg-hover)" strokeWidth="2.5" />
        <motion.circle
          cx="22.5" cy="22.5" r={radius} fill="transparent"
          stroke={colorClass.includes('#') ? colorClass : 'var(--accent)'}
          strokeWidth="2.5"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 1.5, ease: [0.16, 1, 0.3, 1] }}
          strokeLinecap="round"
        />
      </svg>
      <div style={{ textAlign: 'center' }}>
        <div style={{ fontSize: 13, fontWeight: 800, color: 'var(--text-primary)', fontFamily: 'Inter, sans-serif' }}>{value}%</div>
        <div style={{ fontSize: 9, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 600, marginTop: 2 }}>{label}</div>
      </div>
    </div>
  );
};

const Badge = ({ text, type = 'neutral', className }) => {
  const colors = {
    success: { bg: 'rgba(16, 185, 129, 0.1)', text: '#10b981', border: 'rgba(16, 185, 129, 0.2)' },
    danger: { bg: 'rgba(239, 68, 68, 0.1)', text: '#ef4444', border: 'rgba(239, 68, 68, 0.2)' },
    warning: { bg: 'rgba(245, 158, 11, 0.1)', text: '#f59e0b', border: 'rgba(245, 158, 11, 0.2)' },
    info: { bg: 'rgba(59, 130, 246, 0.1)', text: '#3b82f6', border: 'rgba(59, 130, 246, 0.2)' },
    neutral: { bg: 'var(--bg-hover)', text: 'var(--text-secondary)', border: 'var(--border)' }
  };
  const theme = colors[type] || colors.neutral;
  return (
    <div className={cn("px-2.5 py-1 rounded-md border text-[10px] font-bold uppercase tracking-wider", className)}
      style={{ background: theme.bg, color: theme.text, borderColor: theme.border }}>
      {text}
    </div>
  );
};

const Section = ({ title, icon: Icon, children, className }) => (
  <div className={cn("py-8 border-b border-border last:border-0", className)} style={{ borderBottom: '1px solid var(--border)', padding: '24px 0' }}>
    <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
      {Icon && <Icon size={14} style={{ color: 'var(--accent)' }} />}
      <h3 style={{ fontSize: 11, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.15em', color: 'var(--text-muted)', margin: 0 }}>{title}</h3>
    </div>
    <div style={{ paddingLeft: 24 }}>
      {children}
    </div>
  </div>
);

const List = ({ items, type = 'neutral' }) => {
  if (!items || items.length === 0) return <span className="text-xs text-muted-foreground italic" style={{ color: 'var(--text-muted)' }}>None identified</span>;
  const colors = { neutral: "var(--accent)", success: "#10B981", warning: "#F59E0B", danger: "#EF4444", info: "#3B82F6" };
  return (
    <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 10 }}>
      {items.map((item, i) => (
        <li key={i} style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
          <span style={{ fontSize: 8, marginTop: 4, color: colors[type] }}>▶</span>
          <span style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.5 }}>{item}</span>
        </li>
      ))}
    </ul>
  );
};

const KV = ({ label, value }) => (
  <div style={{ display: 'flex', gap: 16, alignItems: 'baseline', marginBottom: 12 }}>
    <span style={{ fontSize: 10, color: 'var(--text-muted)', letterSpacing: '0.05em', textTransform: 'uppercase', width: 140, flexShrink: 0, fontWeight: 700, paddingTop: 2 }}>{label}</span>
    <span style={{ fontSize: 14, color: 'var(--text-primary)', fontWeight: 600, lineHeight: 1.5 }}>{value || "—"}</span>
  </div>
);

const ComplianceCheck = ({ label, value }) => (
  <div style={{
    display: 'flex', alignItems: 'center', gap: 12, padding: '10px 16px', borderRadius: 10, border: '1px solid transparent', marginBottom: 8,
    background: value ? 'rgba(22, 101, 52, 0.15)' : 'rgba(127, 29, 29, 0.15)',
    borderColor: value ? 'rgba(22, 101, 52, 0.4)' : 'rgba(127, 29, 29, 0.4)'
  }}>
    <span style={{ fontSize: 14 }}>{value ? "✅" : "❌"}</span>
    <span style={{ fontSize: 13, fontWeight: 600, color: value ? '#4ade80' : '#f87171' }}>{label}</span>
  </div>
);

const ParsedNotes = ({ text }) => {
  if (!text) return null;
  const lines = text.split('\n').filter(l => l.trim().length > 0);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {lines.map((line, i) => {
        const trimmed = line.trim();
        // Handle Dividers
        if (trimmed.startsWith('---') || trimmed.includes('-----------')) {
          return <div key={i} style={{ height: 1, background: 'var(--border)', margin: '8px 0', opacity: 0.5 }} />;
        }
        // Handle Bullet Points
        if (trimmed.startsWith('-') || trimmed.startsWith('•')) {
          return (
            <div key={i} style={{ display: 'flex', gap: 12, paddingLeft: 8 }}>
              <div style={{ color: 'var(--accent)', fontSize: 14, marginTop: -2 }}>•</div>
              <div style={{ fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.5 }}>{trimmed.substring(1).trim()}</div>
            </div>
          );
        }
        // Handle Key-Value (Label: Value)
        if (trimmed.includes(':') && !trimmed.startsWith('http')) {
          const [label, ...valParts] = trimmed.split(':');
          const value = valParts.join(':').trim();
          return (
            <div key={i} style={{ display: 'flex', gap: 8, alignItems: 'baseline' }}>
              <span style={{ fontSize: 12, fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase', minWidth: 100 }}>{label.trim()}:</span>
              <span style={{ fontSize: 14, color: 'var(--text-primary)', fontWeight: 600 }}>{value}</span>
            </div>
          );
        }
        // Handle Headers (Short, Bold)
        if (trimmed.length < 30 && trimmed === trimmed.toUpperCase()) {
          return (
            <div key={i} style={{ fontSize: 11, fontWeight: 800, color: 'var(--accent)', letterSpacing: '0.1em', marginTop: 8, textTransform: 'uppercase' }}>
              {trimmed}
            </div>
          );
        }
        // Default text line
        return (
          <div key={i} style={{ fontSize: 14, color: 'var(--text-secondary)' }}>
            {trimmed}
          </div>
        );
      })}
    </div>
  );
};
import { format } from 'date-fns';
import { useAuth } from '../context/AuthContext';
import { useConfirmation } from '../context/ConfirmationContext';

const statusColors = {
  'New': 'badge-new', 'Contacted': 'badge-sales', 'Follow-up': 'badge-support',
  'Interested': 'badge-processing', 'Converted': 'badge-approved',
  'Not Interested': 'badge-rejected', 'QC Pending': 'badge-pending',
  'QC Approved': 'badge-approved', 'QC Rejected': 'badge-rejected',
  'Processing': 'badge-processing', 'Installation Scheduled': 'badge-installation',
  'Installed': 'badge-approved', 'Cancelled': 'badge-rejected', 'Processed': 'badge-processing'
};

const LeadDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { confirm, showAlert } = useConfirmation();

  const [lead, setLead] = useState(null);
  const [followUps, setFollowUps] = useState([]);
  const [qcData, setQcData] = useState(null);
  const [installData, setInstallData] = useState(null);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const [showSupportModal, setShowSupportModal] = useState(false);

  // Follow-up form
  const [fuNote, setFuNote] = useState('');
  const [fuDate, setFuDate] = useState('');
  const [fuLoading, setFuLoading] = useState(false);

  // QC form
  const [qcNote, setQcNote] = useState('');
  const [qcStatus, setQcStatus] = useState('');
  const [isEditingNote, setIsEditingNote] = useState(false);

  // Installation form
  const [instDate, setInstDate] = useState('');

  // Teammate transfer
  const [salesTeammates, setSalesTeammates] = useState([]);
  const [selectedTeammate, setSelectedTeammate] = useState('');
  const [teammateLoading, setTeammateLoading] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [selectedRecs, setSelectedRecs] = useState([]);
  const [activeAITab, setActiveAITab] = useState('closing');
  const [docLoading, setDocLoading] = useState(false);
  const [reminders, setReminders] = useState([]);
  const [emailTemplates, setEmailTemplates] = useState([]);
  const [emailConfigs, setEmailConfigs] = useState([]);
  const [reminderForm, setReminderForm] = useState({ templateId: '', scheduledTime: '', fromEmail: '' });

  const fetchAll = async () => {
    try {
      const isAdminOrSupport = ['Admin', 'Support'].includes(user?.role);

      const promises = [
        getLead(id),
        getFollowUps(id),
        getQC(id),
        getInstallation(id).catch(() => null),
        getActivityLogs(id),
        getLeadReminders(id)
      ];

      // Only fetch email config/templates if the user has permission (Admin/Support)
      if (isAdminOrSupport) {
        promises.push(getEmailTemplates());
        promises.push(getEmailConfig());
      }

      const results = await Promise.all(promises);

      setLead(results[0].data);
      setFollowUps(results[1].data);
      setQcData(results[2].data);
      setInstallData(results[3]?.data || null);
      setLogs(results[4].data);
      setReminders(results[5].data);

      if (isAdminOrSupport) {
        setEmailTemplates(results[6]?.data || []);
        setEmailConfigs(results[7]?.data || []);
      }

      if (results[2].data?.note) setQcNote(results[2].data.note);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
    // Load Sales teammates for transfer
    getUsers().then(res => {
      const teammates = (res.data || []).filter(u => u.role === 'Sales');
      setSalesTeammates(teammates);
    }).catch(() => { });

    // Lock the lead
    lockLead(id).catch(console.error);

    // Socket listeners for real-time locking updates
    const socket = io(SOCKET_URL);
    socket.on('lead_locked', (updatedLead) => {
      if (updatedLead._id === id) setLead(prev => ({ ...prev, ...updatedLead }));
    });
    socket.on('lead_unlocked', (updatedLead) => {
      if (updatedLead._id === id) setLead(prev => ({ ...prev, isLocked: false, lockedBy: null }));
    });

    return () => {
      unlockLead(id).catch(console.error);
      socket.disconnect();
    };
  }, [id]);

  const handleRunAnalysis = async () => {
    setAiLoading(true);
    try {
      const res = await analyzeRecording(id);
      setQcData(res.data);
      showAlert('Success', 'CallIQ Analysis complete! Report saved to database.');
    } catch (err) {
      showAlert('AI Error', err.response?.data?.message || 'Analysis failed');
    } finally {
      setAiLoading(false);
    }
  };

  const handleAnalyzeCombined = async () => {
    // If no specific selection, use all recording IDs from the lead
    const targetRecs = selectedRecs.length > 0 ? selectedRecs : lead.recordings.map(r => r._id);
    
    if (targetRecs.length < 2) {
      return showAlert('Selection Error', 'Please ensure at least 2 recordings are available for combined analysis.');
    }
    
    setAiLoading(true);
    try {
      const res = await analyzeCombined(id, [], targetRecs);
      setQcData(res.data);
      showAlert('Success', 'Combined analysis complete! This report now includes insights from all calls.');
      setSelectedRecs([]); // Clear selection after success
    } catch (err) {
      showAlert('AI Error', err.response?.data?.message || 'Combined analysis failed');
    } finally {
      setAiLoading(false);
    }
  };

  const toggleRecSelection = (recId) => {
    setSelectedRecs(prev =>
      prev.includes(recId) ? prev.filter(id => id !== recId) : [...prev, recId]
    );
  };




  const handleAddFollowUp = async (e) => {
    e.preventDefault();
    if (!fuNote.trim()) return;
    setFuLoading(true);
    try {
      await createFollowUp({ leadId: id, note: fuNote, nextFollowUp: fuDate || undefined });
      setFuNote(''); setFuDate('');
      fetchAll();
    } finally {
      setFuLoading(false);
    }
  };

  const handleTransfer = async (stage) => {
    if (stage === 'Support') {
      setShowSupportModal(true);
      return;
    }
    const stageStatus = { Support: 'QC Pending', Processing: 'Processing', Installation: 'Installation Scheduled' };
    await transferLead({ leadId: id, stage, status: stageStatus[stage] });
    fetchAll();
  };

  const confirmTransferSupport = async () => {
    setShowSupportModal(false);
    const stageStatus = { Support: 'QC Pending', Processing: 'Processing', Installation: 'Installation Scheduled' };
    await transferLead({ leadId: id, stage: 'Support', status: stageStatus['Support'] });
    fetchAll();
  };

  const handleQCUpdate = async (status) => {
    if (status === 'Missing Info') {
      const reason = window.prompt('Please enter the reason for missing information (visible to Sales):');
      if (reason === null) return; // User cancelled
      await updateQC({ leadId: id, status, note: reason });
    } else {
      await updateQC({ leadId: id, status });
    }
    fetchAll();
  };

  const handleSaveQCNote = async () => {
    try {
      await updateQC({ leadId: id, note: qcNote });
      setIsEditingNote(false);
      fetchAll();
    } catch (err) {
      showAlert('Error', 'Failed to save note');
    }
  };

  const handleTransferTeammate = async () => {
    if (!selectedTeammate) return;
    setTeammateLoading(true);
    try {
      await transferToTeammate({ leadId: id, targetUserId: selectedTeammate });
      setSelectedTeammate('');
      fetchAll();
    } catch (err) {
      showAlert('Transfer Failed', err.response?.data?.message || 'Transfer failed');
    } finally {
      setTeammateLoading(false);
    }
  };

  const handleRecordingUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('recording', file);

    try {
      await uploadRecording(id, formData);
      showAlert('Success', 'Recording uploaded successfully!');
      fetchAll();
    } catch (err) {
      showAlert('Upload Failed', 'Upload failed: ' + (err.response?.data?.message || err.message));
    }
  };

  const handleDeleteRecording = async (recordingId) => {
    const isConfirmed = await confirm({
      title: 'Delete Recording',
      message: 'Are you sure you want to delete this recording? This cannot be undone.',
      type: 'danger'
    });
    if (!isConfirmed) return;

    try {
      await deleteRecording(id, recordingId);
      showAlert('Success', 'Recording deleted successfully');
      fetchAll();
    } catch (err) {
      showAlert('Error', err.response?.data?.message || 'Failed to delete recording');
    }
  };

  const handleDocumentUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setDocLoading(true);
    const formData = new FormData();
    formData.append('document', file);

    try {
      await uploadDocument(id, formData);
      showAlert('Success', 'Document uploaded successfully!');
      fetchAll();
    } catch (err) {
      showAlert('Upload Failed', 'Document upload failed: ' + (err.response?.data?.message || err.message));
    } finally {
      setDocLoading(false);
    }
  };

  const handleDeleteDocument = async (docId) => {
    const isConfirmed = await confirm({
      title: 'Delete Document',
      message: 'Are you sure you want to delete this document?',
      type: 'danger'
    });
    if (!isConfirmed) return;

    try {
      await deleteDocument(id, docId);
      showAlert('Success', 'Document deleted successfully');
      fetchAll();
    } catch (err) {
      showAlert('Error', err.response?.data?.message || 'Failed to delete document');
    }
  };

  const handleSchedule = async (e) => {
    e.preventDefault();
    if (!instDate) return;
    await scheduleInstallation({ leadId: id, scheduleDate: instDate });
    setInstDate('');
    fetchAll();
  };

  const handleDirectStatusUpdate = async (status) => {
    const isConfirmed = await confirm({
      title: 'Update Status',
      message: `Are you sure you want to mark this lead as ${status}?`,
      type: status === 'Cancelled' || status === 'Disconnected' ? 'danger' : 'confirm'
    });
    if (!isConfirmed) return;
    try {
      await updateLead(id, { status });
      fetchAll();
    } catch (e) {
      showAlert('Error', e.response?.data?.message || 'Failed to update status');
    }
  };

  const handleCreateReminder = async (e) => {
    e.preventDefault();
    if (!reminderForm.templateId || !reminderForm.scheduledTime || !reminderForm.fromEmail) {
      return showAlert('Error', 'Please fill all fields');
    }
    try {
      await createReminder({ ...reminderForm, leadId: id });
      showAlert('Success', 'Reminder scheduled successfully');
      setReminderForm({ templateId: '', scheduledTime: '', fromEmail: '' });
      fetchAll();
    } catch (err) {
      showAlert('Error', err.response?.data?.message || 'Failed to schedule reminder');
    }
  };

  const handleCancelReminder = async (remId) => {
    const isConfirmed = await confirm({
      title: 'Cancel Reminder',
      message: 'Are you sure you want to cancel this scheduled email?',
      type: 'danger'
    });
    if (!isConfirmed) return;
    try {
      await cancelReminder(remId);
      showAlert('Success', 'Reminder cancelled');
      fetchAll();
    } catch (err) {
      showAlert('Error', 'Failed to cancel reminder');
    }
  };

  // Revert stage map: current stage → { stage, status }
  const REVERT_MAP = {
    Support: { stage: 'Sales', status: 'Interested' },
    Processing: { stage: 'Support', status: 'QC Pending' },
    Installation: { stage: 'Processing', status: 'Processing' },
    Retention: { stage: 'Installation', status: 'Installed' },
  };

  const handleRevert = async () => {
    const revert = REVERT_MAP[lead.stage];
    if (!revert) return;
    const isConfirmed = await confirm({
      title: 'Revert Stage',
      message: `Move "${lead.name}" back from ${lead.stage} → ${revert.stage}? The status will be reset to "${revert.status}".`,
      type: 'danger'
    });
    if (!isConfirmed) return;
    try {
      await transferLead({ leadId: id, stage: revert.stage, status: revert.status });
      fetchAll();
    } catch (e) {
      showAlert('Error', e.response?.data?.message || 'Failed to revert stage');
    }
  };

  if (loading) return <div style={{ padding: 60, textAlign: 'center', color: 'var(--text-muted)' }}>Loading lead details...</div>;
  if (!lead) return <div style={{ padding: 60, textAlign: 'center', color: 'var(--danger)' }}>Lead not found.</div>;

  const tabs = ['overview', 'follow-ups', 'timeline'];
  if (['Admin', 'Support'].includes(user?.role)) {
    tabs.push('qc');
    tabs.push('Audit');
    tabs.push('reminders');
  }
  if (user?.role === 'Sales') {
    tabs.push('recordings');
  }
  if (['Admin', 'Support', 'Sales'].includes(user?.role)) {
    tabs.push('documents');
  }
  if (lead.stage === 'Installation' || user?.role === 'Admin') tabs.push('installation');

  const stageColor = { Sales: '#22c55e', Support: '#f59e0b', Processing: '#a855f7', Installation: '#38bdf8', Retention: '#ec4899' };

  return (
    <div className="page-container">
      <div className="page-header" style={{ paddingBottom: 20 }}>
        <button className="btn btn-secondary btn-sm" onClick={() => navigate(-1)} style={{ marginBottom: 14 }}>
          <ArrowLeft size={14} /> Back
        </button>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
          <div>
            <h1 style={{ fontSize: 22 }}>{lead.name}</h1>
            <div style={{ display: 'flex', gap: 8, marginTop: 8, flexWrap: 'wrap', alignItems: 'center' }}>
              <span className="badge" style={{ background: `${stageColor[lead.stage]}22`, color: stageColor[lead.stage] }}>{lead.stage}</span>
              <span className={`badge ${statusColors[lead.status] || 'badge-new'}`}>{lead.status}</span>
              {lead.status !== 'Cancelled' && lead.status !== 'Disconnected' && lead.status !== 'Installed' && lead.stage !== 'Retention' && user?.role !== 'Sales' && (
                <>
                  <button className="btn btn-sm btn-secondary" style={{ padding: '2px 8px', fontSize: 11, marginLeft: 8 }} onClick={() => handleDirectStatusUpdate('Cancelled')}>
                    Cancel Lead
                  </button>
                  <button className="btn btn-sm btn-secondary" style={{ padding: '2px 8px', fontSize: 11 }} onClick={() => handleDirectStatusUpdate('Disconnected')}>
                    Disconnected
                  </button>
                </>
              )}
            </div>
          </div>
          {/* Transfer Actions */}
          {(user?.role === 'Admin' || user?.role === 'Sales') && lead.stage === 'Sales' && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
              <div style={{
                display: 'flex', alignItems: 'center', gap: 8,
                background: 'var(--bg-secondary)', padding: '4px 6px', borderRadius: 8, border: '1px solid var(--border)'
              }}>
                <select
                  className="input-field"
                  style={{ minWidth: 160, padding: '6px 10px', fontSize: 13, border: 'none', background: 'transparent' }}
                  value={selectedTeammate}
                  onChange={e => setSelectedTeammate(e.target.value)}
                >
                  <option value="">Select Sales person...</option>
                  {salesTeammates
                    .filter(u => u._id !== lead.assignedTo?._id)
                    .map(u => (
                      <option key={u._id} value={u._id}>{u.name}</option>
                    ))
                  }
                </select>
                <button
                  className="btn btn-sm btn-secondary"
                  disabled={!selectedTeammate || teammateLoading}
                  onClick={handleTransferTeammate}
                >
                  {teammateLoading ? 'Transferring...' : 'Transfer'}
                </button>
              </div>
              <button className="btn btn-primary" style={{ height: 38 }} onClick={() => handleTransfer('Support')}>
                Transfer to Support
              </button>
              {/* Transfer with specific Sales teammates */}
            </div>
          )}
          {(user?.role === 'Admin' || user?.role === 'Support') && lead.stage === 'Support' && (
            <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
              <button className="btn btn-success" style={{ height: 38 }} onClick={() => handleQCUpdate('Approved')}>
                <CheckCircle size={14} /> Move to Processing
              </button>
              <button className="btn btn-secondary" style={{ height: 38 }} onClick={() => handleQCUpdate('Missing Info')}>
                <AlertCircle size={14} /> Missing Info
              </button>
              <button className="btn btn-danger" style={{ height: 38 }} onClick={() => handleQCUpdate('Rejected')}>
                <XCircle size={14} /> Reject
              </button>
              {REVERT_MAP[lead.stage] && (
                <button
                  className="btn btn-sm"
                  style={{ height: 38, background: '#7c3aed22', color: '#7c3aed', border: '1px solid #7c3aed44', borderRadius: 10, display: 'flex', alignItems: 'center', gap: 6 }}
                  onClick={handleRevert}
                  title={`Revert back to ${REVERT_MAP[lead.stage].stage}`}
                >
                  <RotateCcw size={14} /> Revert to {REVERT_MAP[lead.stage].stage}
                </button>
              )}
            </div>
          )}
          {(['Admin', 'Processing', 'Support'].includes(user?.role)) && lead.stage === 'Processing' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ background: 'var(--bg-secondary)', padding: 12, borderRadius: 12, border: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 12 }}>
                <Calendar size={16} color="var(--accent)" />
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 4 }}>Required: Installation Schedule</div>
                  <input
                    type="datetime-local"
                    className="input-field"
                    style={{ padding: '6px 10px', fontSize: 13, background: 'var(--bg-hover)' }}
                    value={instDate}
                    onChange={e => setInstDate(e.target.value)}
                  />
                </div>
              </div>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                {lead.status !== 'Processed' && (
                  <button className="btn btn-sm btn-secondary" style={{ height: 38 }} onClick={() => handleDirectStatusUpdate('Processed')}>
                    <CheckCircle size={14} /> Mark Processed
                  </button>
                )}
                <button
                  className="btn btn-sm btn-primary"
                  style={{ height: 38 }}
                  disabled={!instDate}
                  onClick={async () => {
                    await scheduleInstallation({ leadId: id, scheduleDate: instDate });
                    handleTransfer('Installation');
                  }}
                >
                  <Send size={14} /> Move to Installation
                </button>
                {(user?.role === 'Admin' || user?.role === 'Support') && REVERT_MAP[lead.stage] && (
                  <button
                    className="btn btn-sm"
                    style={{ height: 38, background: '#7c3aed22', color: '#7c3aed', border: '1px solid #7c3aed44', borderRadius: 10, display: 'flex', alignItems: 'center', gap: 6 }}
                    onClick={handleRevert}
                    title={`Revert back to ${REVERT_MAP[lead.stage].stage}`}
                  >
                    <RotateCcw size={14} /> Revert to {REVERT_MAP[lead.stage].stage}
                  </button>
                )}
              </div>
              {!instDate && <div style={{ fontSize: 11, color: 'var(--danger)', marginTop: -4, marginLeft: 4 }}>* Please set a schedule date first</div>}
            </div>
          )}
          {/* Installation stage: Admin/Support can revert to Processing */}
          {(user?.role === 'Admin' || user?.role === 'Support') && lead.stage === 'Installation' && (
            <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
              <button
                className="btn btn-sm"
                style={{ height: 38, background: '#7c3aed22', color: '#7c3aed', border: '1px solid #7c3aed44', borderRadius: 10, display: 'flex', alignItems: 'center', gap: 6 }}
                onClick={handleRevert}
                title="Revert back to Processing"
              >
                <RotateCcw size={14} /> Revert to Processing
              </button>
            </div>
          )}
          {/* Retention stage: Admin/Support can revert to Installation */}
          {(user?.role === 'Admin' || user?.role === 'Support') && lead.stage === 'Retention' && (
            <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
              <button
                className="btn btn-sm"
                style={{ height: 38, background: '#7c3aed22', color: '#7c3aed', border: '1px solid #7c3aed44', borderRadius: 10, display: 'flex', alignItems: 'center', gap: 6 }}
                onClick={handleRevert}
                title="Revert back to Installation"
              >
                <RotateCcw size={14} /> Revert to Installation
              </button>
            </div>
          )}
        </div>

        {/* Missing Information Alert Banner */}
        {lead.status === 'Missing Info' && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            style={{
              background: 'rgba(239, 68, 68, 0.1)',
              border: '1px solid rgba(239, 68, 68, 0.2)',
              padding: '20px 24px',
              borderRadius: 16,
              marginBottom: 20,
              display: 'flex',
              alignItems: 'flex-start',
              gap: 16
            }}
          >
            <AlertTriangle size={24} style={{ color: '#ef4444', marginTop: 2 }} />
            <div style={{ flex: 1 }}>
              <h4 style={{ margin: 0, color: '#ef4444', fontSize: 15, fontWeight: 700 }}>Action Required: Missing Information</h4>
              <p style={{ margin: '6px 0 12px', fontSize: 14, color: '#b91c1c', fontWeight: 500, lineHeight: 1.5 }}>
                {qcData?.note || "The QC team has flagged this lead for missing information. Please review the notes below and upload a corrective recording."}
              </p>
              <div style={{ display: 'flex', gap: 10 }}>
                <p style={{ margin: 0, fontSize: 13, color: '#b91c1c', fontWeight: 600 }}>Please use the "Upload New Recording" button in the Recordings History section above.</p>
              </div>
            </div>
          </motion.div>
        )}

        {/* Locking Banner */}
        {lead.isLocked && (typeof lead.lockedBy === 'object' ? lead.lockedBy?._id : lead.lockedBy) !== (user?.id || user?._id) && (
          <div style={{
            background: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.2)',
            padding: '10px 16px', borderRadius: 8, display: 'flex', alignItems: 'center', gap: 10,
            marginBottom: 20, color: '#ef4444', marginTop: 20
          }}>
            <AlertCircle size={18} />
            <span style={{ fontSize: 13, fontWeight: 500 }}>
              Caution: <strong>{lead.lockedBy?.name || 'Another user'}</strong> is currently editing this lead. Your changes might be overwritten.
            </span>
          </div>
        )}
      </div>

      <div className="page-body" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        {/* Tabs */}
        <div style={{ display: 'flex', gap: 4, borderBottom: '1px solid var(--border)', paddingBottom: '0', overflowX: 'auto' }}>
          {tabs.map(tab => (
            <button key={tab} onClick={() => setActiveTab(tab)}
              style={{
                padding: '12px 20px', background: 'none', border: 'none', cursor: 'pointer',
                color: activeTab === tab ? 'var(--accent)' : 'var(--text-secondary)',
                borderBottom: `2px solid ${activeTab === tab ? 'var(--accent)' : 'transparent'}`,
                fontWeight: 600, fontSize: 14, textTransform: 'capitalize', marginBottom: '-1px',
                transition: '0.2s', whiteSpace: 'nowrap'
              }}>{tab.replace('-', ' ')}</button>
          ))}
        </div>

        {/* Overview */}
        {activeTab === 'overview' && (
          <>
            <div className="card">
              <h3 style={{ marginBottom: 24, fontWeight: 700, fontSize: 18 }}>Lead Information</h3>


              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 24, paddingBottom: 20 }}>
                {[{
                  title: 'Personal Details',
                  icon: <User size={14} />,
                  fields: [
                    { label: 'Full Name', value: lead.name },
                    { label: 'Phone', value: lead.phone },
                    { label: 'Email', value: lead.email || '—' },
                    { label: 'Source', value: lead.source || '—' },
                  ]
                }, {
                  title: 'Location',
                  icon: <LayoutDashboard size={14} />,
                  fields: [
                    { label: 'Address', value: [lead.address, lead.city, lead.state, lead.zipCode].filter(Boolean).join(', ') || '—' },
                  ]
                }, {
                  title: 'Company & Role',
                  icon: <TrendingUp size={14} />,
                  fields: [
                    { label: 'Company Name', value: lead.companyName || lead.company || '—' },
                    { label: 'Job Title', value: lead.title || '—' },
                    { label: 'Industry', value: lead.industry || '—' },
                    { label: 'Website', value: lead.website || '—' },
                  ]
                }, {
                  title: 'Other Details',
                  icon: <Info size={14} />,
                  fields: [
                    { label: 'Service Interested', value: lead.service || '—' },
                    { label: 'Lead Type', value: lead.type || '—' },
                    { label: 'Reason/Notes', value: lead.reason || lead.comments || '—' },
                    { label: 'Assigned To', value: lead.assignedTo?.name || '—' },
                    { label: 'Created By', value: lead.createdBy?.name || '—' },
                    { label: 'Created At', value: lead.createdAt ? format(new Date(lead.createdAt), 'MMM d, yyyy HH:mm') : '—' },
                    { label: 'Stage', value: lead.stage },
                    { label: 'Status', value: lead.status },
                  ]
                }].map(section => (
                  <div key={section.title} style={{
                    background: 'var(--bg-secondary)',
                    border: '1px solid var(--border)',
                    borderRadius: 12,
                    overflow: 'hidden',
                    display: 'flex',
                    flexDirection: 'column'
                  }}>
                    <div style={{
                      padding: '14px 20px',
                      background: 'var(--bg-hover)',
                      borderBottom: '1px solid var(--border)',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      fontSize: 11,
                      fontWeight: 800,
                      color: 'var(--text-muted)',
                      textTransform: 'uppercase',
                      letterSpacing: '0.1em'
                    }}>
                      <div style={{ color: 'var(--accent)' }}>{section.icon}</div>
                      {section.title}
                    </div>

                    <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: 14 }}>
                      {section.fields.map(({ label, value }) => {
                        const isSensitive = ['Phone', 'Email'].includes(label);
                        const isSalesRoom = user?.role === 'Sales' && lead?.stage !== 'Sales';
                        let displayValue = value || '—';

                        if (isSensitive && isSalesRoom && value && value !== '—') {
                          if (label === 'Phone') {
                            displayValue = value.length > 5 ? value.slice(0, 3) + '****' + value.slice(-2) : '***';
                          } else if (label === 'Email') {
                            const [parts, domain] = value.split('@');
                            displayValue = parts.length > 2 ? parts.slice(0, 2) + '***@' + domain : '***@' + domain;
                          }
                        }

                        return (
                          <div key={label} style={{
                            display: 'flex',
                            flexDirection: label === 'Address' || String(displayValue).length > 30 ? 'column' : 'row',
                            justifyContent: label === 'Address' || String(displayValue).length > 30 ? 'flex-start' : 'space-between',
                            alignItems: label === 'Address' || String(displayValue).length > 30 ? 'flex-start' : 'flex-start',
                            gap: label === 'Address' || String(displayValue).length > 30 ? 8 : 16,
                            paddingBottom: 10,
                            borderBottom: '1px solid color-mix(in srgb, var(--border), transparent 50%)',
                          }}>
                            <span style={{
                              fontSize: 12,
                              color: 'var(--text-muted)',
                              fontWeight: 600,
                              whiteSpace: 'nowrap'
                            }}>{label}</span>
                            <div style={{
                              fontSize: 13,
                              fontWeight: 600,
                              color: 'var(--text-primary)',
                              textAlign: label === 'Address' || String(displayValue).length > 30 ? 'left' : 'right',
                              wordBreak: 'break-word',
                              lineHeight: 1.5
                            }}>
                              {label === 'Address' && displayValue !== '—'
                                ? displayValue.split(',').map((part, i) => <div key={i}>{part.trim()}{(i < displayValue.split(',').length - 1) ? ',' : ''}</div>)
                                : displayValue
                              }
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>

          </>
        )}

        {/* Follow-ups */}
        {activeTab === 'follow-ups' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <form onSubmit={handleAddFollowUp} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <h3 style={{ fontWeight: 600 }}>Add Follow-up</h3>
              <textarea className="input-field" placeholder="Follow-up note..." rows={3}
                value={fuNote} onChange={e => setFuNote(e.target.value)} style={{ resize: 'vertical' }} />
              <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                <input type="date" className="input-field" value={fuDate} onChange={e => setFuDate(e.target.value)}
                  style={{ maxWidth: 200 }} />
                <button type="submit" className="btn btn-primary" disabled={fuLoading}>
                  <Send size={14} /> {fuLoading ? 'Saving...' : 'Add Note'}
                </button>
              </div>
            </form>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 32 }}>
              {/* Sales History - Visible to Admin and Sales */}
              {(user?.role === 'Admin' || user?.role === 'Sales') && (
                <div>
                  <h4 style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--accent)' }}></div>
                    Sales History
                  </h4>
                  <div className="timeline">
                    {followUps.filter(fu => fu.createdBy?.role === 'Sales').length === 0 ? (
                      <p style={{ color: 'var(--text-muted)', fontSize: 13, marginLeft: 28 }}>No sales follow-ups yet.</p>
                    ) : followUps.filter(fu => fu.createdBy?.role === 'Sales').map((fu) => (
                      <div key={fu._id} className="timeline-item">
                        <div className="timeline-dot">💬</div>
                        <div className="timeline-content">
                          <div style={{ fontWeight: 500 }}>{fu.note}</div>
                          {fu.nextFollowUp && (
                            <div style={{ fontSize: 12, color: 'var(--accent)', marginTop: 4 }}>
                              📅 Next: {format(new Date(fu.nextFollowUp), 'MMM d, yyyy')}
                            </div>
                          )}
                          <div className="timeline-meta">
                            By {fu.createdBy?.name} · {format(new Date(fu.createdAt), 'MMM d, yyyy HH:mm')}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Support History - Visible to Admin and Support */}
              {(user?.role === 'Admin' || user?.role === 'Support') && (
                <div>
                  <h4 style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#10b981' }}></div>
                    Support History
                  </h4>
                  <div className="timeline">
                    {followUps.filter(fu => fu.createdBy?.role === 'Support' || fu.createdBy?.role === 'Admin').length === 0 ? (
                      <p style={{ color: 'var(--text-muted)', fontSize: 13, marginLeft: 28 }}>No support follow-ups yet.</p>
                    ) : followUps.filter(fu => fu.createdBy?.role === 'Support' || fu.createdBy?.role === 'Admin').map((fu) => (
                      <div key={fu._id} className="timeline-item">
                        <div className="timeline-dot" style={{ borderColor: '#10b981', color: '#10b981' }}>💬</div>
                        <div className="timeline-content">
                          <div style={{ fontWeight: 500 }}>{fu.note}</div>
                          {fu.nextFollowUp && (
                            <div style={{ fontSize: 12, color: 'var(--accent)', marginTop: 4 }}>
                              📅 Next: {format(new Date(fu.nextFollowUp), 'MMM d, yyyy')}
                            </div>
                          )}
                          <div className="timeline-meta">
                            By {fu.createdBy?.name} ({fu.createdBy?.role}) · {format(new Date(fu.createdAt), 'MMM d, yyyy HH:mm')}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Timeline (activity log) */}
        {activeTab === 'timeline' && (
          <div className="card">
            <h3 style={{ fontWeight: 600, marginBottom: 16 }}>Activity Timeline</h3>
            <div className="timeline">
              {logs.length === 0 ? (
                <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>No activity logged yet.</p>
              ) : logs.map((log) => (
                <div key={log._id} className="timeline-item">
                  <div className="timeline-dot" style={{ background: log.action.includes('Transferred') ? '#a855f7' : '#6366f1' }}>
                    {log.action.includes('Created') ? '✨' : log.action.includes('Transferred') ? '🚀' : log.action.includes('Follow-up') ? '💬' : '📝'}
                  </div>
                  <div className="timeline-content">
                    <div style={{ fontWeight: 600 }}>{log.action}</div>
                    <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 4 }}>
                      {log.action.includes('Transferred') ? `Moved to ${log.details.stage}` :
                        log.action.includes('Follow-up') ? log.details.note :
                          log.action.includes('Assigned') ? `Assigned to user ID ${log.details.assignedTo}` :
                            'Update performed'}
                    </div>
                    <div className="timeline-meta">
                      By {log.performedBy?.name || 'System'} ({log.performedBy?.role}) · {format(new Date(log.createdAt), 'MMM d, yyyy HH:mm')}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* QC */}
        {activeTab === 'qc' && (
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ fontWeight: 600 }}>Quality Control</h3>
              <div style={{ display: 'flex', gap: 10 }}>
                {lead.recordings?.length > 0 && (
                  <button
                    className="btn btn-sm"
                    style={{ height: 32, padding: '0 16px', fontSize: 12, background: 'var(--accent)', color: 'white', border: 'none', borderRadius: 10, display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, boxShadow: '0 4px 12px rgba(79, 70, 229, 0.2)' }}
                    onClick={handleRunAnalysis}
                    disabled={aiLoading}
                  >
                    <Sparkles size={14} /> {aiLoading ? 'Analyzing...' : 'Run AI Analysis'}
                  </button>
                )}
                {lead.recordings?.length > 1 && (
                  <button
                    className="btn btn-sm"
                    style={{ height: 32, padding: '0 16px', fontSize: 12, background: 'rgba(168,85,247,0.1)', color: '#a855f7', border: '1px solid rgba(168,85,247,0.3)', borderRadius: 10, display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700 }}
                    onClick={handleAnalyzeCombined}
                    disabled={aiLoading}
                  >
                    <BarChart3 size={14} /> {selectedRecs.length > 0 ? `Analyze Selected (${selectedRecs.length})` : 'Analyze All Calls'}
                  </button>
                )}
              </div>
            </div>

            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              {qcData && (
                <div style={{ padding: '12px 16px', background: 'var(--bg-hover)', borderRadius: 8, flex: 1, minWidth: 200 }}>
                  <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>Current QC Status</div>
                  <div style={{ fontWeight: 600, marginTop: 4, color: qcData.status === 'Approved' ? 'var(--success)' : qcData.status === 'Rejected' ? 'var(--danger)' : 'var(--warning)' }}>
                    {qcData.status}
                  </div>
                </div>
              )}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, flex: 2, minWidth: 300 }}>
                {(!lead.recordings || lead.recordings.length === 0) ? (
                  <div style={{ padding: '20px', textAlign: 'center', background: 'var(--bg-hover)', borderRadius: 12, border: '1px dashed var(--border)', color: 'var(--text-muted)', fontSize: 13 }}>
                    No recordings available for analysis.
                  </div>
                ) : (
                  lead.recordings.map((rec, i, arr) => (
                    <div key={rec._id || i} style={{ padding: '16px', background: 'var(--bg-hover)', borderRadius: 12, border: '1px solid var(--border)', display: 'flex', flexDirection: 'column', gap: 12 }}>
                      <div style={{ fontSize: 13, color: 'var(--text-muted)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                          <input
                            type="checkbox"
                            checked={selectedRecs.includes(rec._id)}
                            onChange={() => toggleRecSelection(rec._id)}
                            style={{ cursor: 'pointer', width: 14, height: 14 }}
                          />
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>🔊 {rec.filename || (i === 0 ? 'Sale Recording' : `Correction #${i}`)}</span>
                            <span style={{ fontSize: 11, opacity: 0.7 }}>• {rec.uploadedAt ? format(new Date(rec.uploadedAt), 'MMM d, HH:mm') : '—'}</span>
                          </div>
                        </div>
                      </div>
                      <audio controls src={`${API_BASE_URL}${rec.url}`} style={{ width: '100%', height: 32 }} />
                      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                        {(rec.uploadedBy === user.id || ['Admin', 'Support'].includes(user.role)) && (
                          <button onClick={() => handleDeleteRecording(rec._id)} style={{ background: 'none', border: 'none', color: '#ef4444', fontSize: 11, fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4 }}>
                            <Trash2 size={12} /> Remove
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Premium AI Dashboard UI */}
            {qcData?.aiAnalysis && (
              <div className="ai-report-container" style={{ display: 'flex', flexDirection: 'column', gap: 24, paddingBottom: 60 }}>

                {/* Header Hero Card - Professional Version */}
                <div style={{
                  background: 'var(--bg-secondary)',
                  borderRadius: 16, padding: '32px 40px', border: '1px solid var(--border)', position: 'relative',
                  boxShadow: 'var(--shadow-sm)'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 10, letterSpacing: '0.2em', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 800, marginBottom: 12 }}>Audit Summary</div>
                      <h2 style={{ fontSize: 28, fontWeight: 800, color: 'var(--text-primary)', margin: '0 0 16px 0', letterSpacing: '-0.01em' }}>
                        {qcData.aiAnalysis.customerInfo?.name || "Customer Report"}
                      </h2>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
                        <div style={{ fontSize: 20, padding: '6px 12px', borderRadius: 8, background: 'var(--bg-hover)', border: '1px solid var(--border)', marginRight: 4, display: 'flex', alignItems: 'center' }}>
                          {qcData.aiAnalysis.callType?.includes('CLEAR') ? '🟢' :
                            qcData.aiAnalysis.callType?.includes('ONE') || qcData.aiAnalysis.callType?.includes('INTERNET') ? '🟡' :
                              qcData.aiAnalysis.callType?.includes('TWO') ? '🔵' : '🟣'}
                        </div>
                        {qcData.aiAnalysis.finalOutcome && (
                          <Badge text={qcData.aiAnalysis.finalOutcome} type={qcData.aiAnalysis.finalOutcome === 'Sale' ? 'success' : 'danger'} />
                        )}
                        {qcData.aiAnalysis.callType && (
                          <Badge text={qcData.aiAnalysis.callType.replace(/_/g, " ")} type="info" />
                        )}
                        <span style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600, marginLeft: 8 }}>
                          {qcData.aiAnalysis.analyzedAt ? format(new Date(qcData.aiAnalysis.analyzedAt), 'MMM d, yyyy · h:mm a') : ''}
                        </span>
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 40 }}>
                      <div style={{ textAlign: 'right' }}>
                        <div style={{ fontSize: 44, fontWeight: 900, color: 'var(--accent)', lineHeight: 1 }}>
                          {qcData.aiAnalysis.QCScore || 0}<span style={{ fontSize: 16, color: 'var(--text-muted)', fontWeight: 600 }}>/100</span>
                        </div>
                        <div style={{ fontSize: 9, letterSpacing: '0.1em', fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase', marginTop: 8 }}>Quality Rating</div>
                      </div>
                      <div style={{ width: 1, height: 60, background: 'var(--border)' }} />
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
                        <div style={{ fontSize: 9, color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em' }}>Saved to DB</div>
                        <div style={{ fontSize: 11, color: '#10b981', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 4 }}>
                          <CheckCircle size={13} /> MongoDB
                        </div>
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 32, paddingTop: 32, borderTop: '1px solid var(--border)' }}>
                    <div style={{ display: 'flex', gap: 48 }}>
                      <ScoreRing value={qcData.aiAnalysis.scores?.overall || 0} label="Overall" colorClass="var(--accent)" />
                      <ScoreRing value={qcData.aiAnalysis.scores?.compliance || 0} label="Compliance" colorClass="#10b981" />
                      <ScoreRing value={qcData.aiAnalysis.scores?.objectionHandling || 0} label="Objections" colorClass="#f59e0b" />
                      <ScoreRing value={qcData.aiAnalysis.scores?.customerEngagement || 0} label="Engagement" colorClass="#3b82f6" />
                      <ScoreRing value={qcData.aiAnalysis.scores?.closingEffectiveness || 0} label="Closing" colorClass="#ef4444" />
                    </div>
                    {qcData.aiAnalysis.agentName && (
                      <div style={{ alignSelf: 'flex-end', display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
                        <div style={{ fontSize: 10, color: 'var(--text-muted)', fontWeight: 800, textTransform: 'uppercase', marginBottom: 4 }}>Assigned Agent</div>
                        <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: 8 }}>
                          <UserCircle size={16} color="var(--accent)" /> {qcData.aiAnalysis.agentName}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Tab Navigation - Professional Segmented Control */}
                <div style={{
                  display: 'flex', gap: 6, padding: '10px 14px', background: 'var(--bg-secondary)', border: '1px solid var(--border)',
                  borderRadius: 14, position: 'sticky', top: 20, zIndex: 100, overflowX: 'auto',
                  backdropFilter: 'blur(20px)', boxShadow: 'var(--shadow-md)', width: 'fit-content', margin: '0 0'
                }}>
                  {[
                    { id: 'closing', label: 'Closing Notes', icon: FileText },
                    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
                    { id: 'customer', label: 'Customer', icon: UserCircle },
                    { id: 'tone', label: 'Sentiment', icon: Activity },
                    { id: 'objections', label: 'Handling', icon: ShieldAlert },
                    { id: 'agent', label: 'Performance', icon: Crosshair },
                    { id: 'compliance', label: 'Compliance', icon: AlertTriangle },
                    { id: 'metrics', label: 'Analytics', icon: BarChart3 },
                    { id: 'transcript', label: 'Transcript', icon: ScrollText },
                  ].map(t => (
                    <button
                      key={t.id}
                      onClick={() => setActiveAITab(t.id)}
                      style={{
                        position: 'relative', padding: '8px 16px', background: 'none', border: 'none', cursor: 'pointer',
                        fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em',
                        color: activeAITab === t.id ? 'white' : 'var(--text-muted)',
                        display: 'flex', alignItems: 'center', gap: 8, transition: '0.2s', whiteSpace: 'nowrap', borderRadius: 8
                      }}
                    >
                      {activeAITab === t.id && (
                        <motion.div layoutId="ai-tab-pill" style={{ position: 'absolute', inset: 0, background: 'var(--accent)', borderRadius: 8, zIndex: 0 }} transition={{ type: "spring", stiffness: 450, damping: 35 }} />
                      )}
                      <span style={{ position: 'relative', zIndex: 1, display: 'flex', alignItems: 'center', gap: 8 }}>
                        <t.icon size={12} /> {qcData.aiAnalysis.callType?.includes('CLEAR_SALES') && t.id === 'closing' ? 'Order Details' : t.label}
                      </span>
                    </button>
                  ))}
                </div>

                {/* Tab Content with AnimatePresence */}
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeAITab}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.2 }}
                  >

                    {activeAITab === 'closing' && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                        <Section title="Final Closing Manifest" icon={CheckCircle2}>
                          {(qcData.aiAnalysis.callType?.includes('CLEAR_SALES') || !qcData.aiAnalysis.callType) && (
                            <div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 12, background: 'var(--bg-hover)', border: '1px solid var(--border)', borderRadius: 12, padding: '16px 20px', marginBottom: 24 }}>
                                <div style={{ width: 40, height: 40, borderRadius: '50%', background: 'rgba(16, 185, 129, 0.15)', color: '#10b981', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18 }}>🟢</div>
                                <div>
                                  <div style={{ fontSize: 15, fontWeight: 800, color: 'var(--text-primary)' }}>Standard Provider Switch</div>
                                  <div style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600, marginTop: 2 }}>New commercial account creation processed</div>
                                </div>
                              </div>
                              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                                <KV label="Trading Name" value={qcData.aiAnalysis.closingNotes?.clearSales?.businessName} />
                                <KV label="Service Address" value={qcData.aiAnalysis.closingNotes?.clearSales?.address} />
                                <KV label="Contract Manager" value={qcData.aiAnalysis.closingNotes?.clearSales?.name} />
                                <KV label="Primary Contact" value={qcData.aiAnalysis.closingNotes?.clearSales?.cell} />
                                <KV label="Billing Email" value={qcData.aiAnalysis.closingNotes?.clearSales?.email} />
                                <KV label="Scheduled Window" value={qcData.aiAnalysis.closingNotes?.clearSales?.installDateTime} />
                              </div>
                            </div>
                          )}

                          {qcData.aiAnalysis.callType?.includes('INTERNET_ONLY') && (
                            <div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 12, background: 'var(--bg-hover)', border: '1px solid var(--border)', borderRadius: 12, padding: '16px 20px', marginBottom: 24 }}>
                                <div style={{ width: 40, height: 40, borderRadius: '50%', background: 'rgba(59, 130, 246, 0.15)', color: '#3b82f6', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18 }}>🟡</div>
                                <div>
                                  <div style={{ fontSize: 15, fontWeight: 800, color: 'var(--text-primary)' }}>Internet-Only Setup</div>
                                  <div style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600, marginTop: 2 }}>Legacy account hold workflow confirmed</div>
                                </div>
                              </div>
                              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                                <KV label="Legacy Business" value={qcData.aiAnalysis.closingNotes?.internetOnly?.currentBusinessName} />
                                <KV label="Verification POC" value={qcData.aiAnalysis.closingNotes?.internetOnly?.authorizedPerson} />
                                <KV label="New Billing Profile" value={qcData.aiAnalysis.closingNotes?.internetOnly?.newAccountUnder} />
                              </div>
                              <div style={{ display: 'flex', gap: 12, marginTop: 24, padding: '16px 0', borderTop: '1px solid var(--border)' }}>
                                <ComplianceCheck label="Account Hold Applied" value={qcData.aiAnalysis.closingNotes?.internetOnly?.oldAccountOnHold} />
                                <ComplianceCheck label="Billing Split Confirmed" value={qcData.aiAnalysis.closingNotes?.internetOnly?.twoAccountsConfirmed} />
                              </div>
                            </div>
                          )}
                        </Section>

                        {/* Fallback for other ALC types */}
                        {!['CLEAR_SALES', 'INTERNET_ONLY'].some(t => qcData.aiAnalysis.callType?.includes(t)) && qcData.aiAnalysis.closingNotes && (
                          <Section title="Supplementary Order Data" icon={Search}>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
                              {Object.entries(qcData.aiAnalysis.closingNotes).map(([type, notes]) => (
                                <div key={type} style={{ background: 'var(--bg-hover)', padding: 20, borderRadius: 12, border: '1px solid var(--border)' }}>
                                  <div style={{ fontSize: 10, fontWeight: 800, color: 'var(--accent)', marginBottom: 16, textTransform: 'uppercase', letterSpacing: '0.1em' }}>{type.replace(/_/g, " ")}</div>
                                  {Object.entries(notes).map(([k, v]) => (
                                    <KV key={k} label={k} value={String(v)} />
                                  ))}
                                </div>
                              ))}
                            </div>
                          </Section>
                        )}
                      </div>
                    )}

                    {activeAITab === 'overview' && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                        <div style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: 16, overflow: 'hidden', boxShadow: 'var(--shadow-sm)' }}>
                          <div style={{ padding: '12px 20px', borderBottom: '1px solid var(--border)', background: 'var(--bg-hover)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                              <FileText size={14} color="var(--accent)" />
                              <span style={{ fontSize: 10, fontWeight: 800, color: 'var(--text-muted)', letterSpacing: '0.15em', textTransform: 'uppercase' }}>Consolidated Internal Notes</span>
                            </div>
                            <button
                              onClick={() => {
                                navigator.clipboard.writeText(qcData.aiAnalysis.simpleNotes || '');
                                showAlert('Success', 'Notes copied to clipboard!');
                              }}
                              style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '6px 14px', background: 'var(--bg-secondary)', color: 'var(--accent)', border: '1px solid var(--accent)', borderRadius: 8, fontSize: 11, fontWeight: 800, cursor: 'pointer', transition: '0.2s' }}
                            >
                              <Copy size={12} /> Copy to Clipboard
                            </button>
                          </div>
                          <div style={{ padding: '24px 32px', background: 'var(--bg-secondary)', position: 'relative', borderLeft: '4px solid var(--accent)' }}>
                            <ParsedNotes text={qcData.aiAnalysis.simpleNotes} />
                          </div>
                        </div>

                        <Section title="Executive Summary" icon={LayoutDashboard}>
                          <div style={{ fontSize: 15, lineHeight: 1.75, color: 'color-mix(in srgb, var(--text-primary), transparent 10%)', whiteSpace: 'pre-wrap' }}>
                            {qcData.aiAnalysis.summary}
                          </div>
                        </Section>

                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
                          <Section title="Core Observations" icon={Activity} className="mb-0"><List items={qcData.aiAnalysis.keyNotes} /></Section>
                          <Section title="Prioritized Follow-ups" icon={CheckCircle2} className="mb-0"><List items={qcData.aiAnalysis.actionItems} type="success" /></Section>
                        </div>
                        <Section title="Verification Status" icon={ShieldAlert}><List items={qcData.aiAnalysis.verificationPoints} type="info" /></Section>
                      </div>
                    )}

                    {activeAITab === 'customer' && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                        <Section title="Primary Customer Identity" icon={UserCircle}>
                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                            <KV label="Legal Name" value={qcData.aiAnalysis.customerInfo?.name} />
                            <KV label="Commercial Entity" value={qcData.aiAnalysis.customerInfo?.businessName} />
                            <KV label="Direct Line" value={qcData.aiAnalysis.customerInfo?.tn} />
                            <KV label="Mobile Contact" value={qcData.aiAnalysis.customerInfo?.cell} />
                            <KV label="Verified Email" value={qcData.aiAnalysis.customerInfo?.email} />
                            <KV label="Appointment Slot" value={qcData.aiAnalysis.customerInfo?.dateTime} />
                          </div>
                        </Section>
                        <Section title="Account Parameters" icon={FileText}>
                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
                            <div>
                              <div style={{ fontSize: 10, color: 'var(--text-muted)', fontWeight: 800, textTransform: 'uppercase', marginBottom: 8, letterSpacing: '0.05em' }}>NEW SETUP REQUIREMENTS</div>
                              <div style={{ fontSize: 13, color: 'var(--text-primary)', lineHeight: 1.6 }}>{qcData.aiAnalysis.accountDetails?.new || "N/A"}</div>
                            </div>
                            <div>
                              <div style={{ fontSize: 10, color: 'var(--text-muted)', fontWeight: 800, textTransform: 'uppercase', marginBottom: 8, letterSpacing: '0.05em' }}>LEGACY CONTEXT</div>
                              <div style={{ fontSize: 13, color: 'var(--text-primary)', lineHeight: 1.6 }}>{qcData.aiAnalysis.accountDetails?.current || "N/A"}</div>
                            </div>
                          </div>
                        </Section>
                      </div>
                    )}

                    {activeAITab === 'tone' && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                        <Section title="Emotional Analytics" icon={Activity}>
                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 32 }}>
                            <KV label="Engagement High-Water Mark" value={qcData.aiAnalysis.customerTone?.engagementLevel} />
                            <KV label="Baseline Receptiveness" value={qcData.aiAnalysis.customerTone?.receptiveness} />
                          </div>
                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 40, paddingTop: 32, borderTop: '1px solid var(--border)' }}>
                            <div>
                              <div style={{ fontSize: 9, color: 'var(--text-muted)', fontWeight: 800, letterSpacing: '0.1em', marginBottom: 20, textTransform: 'uppercase' }}>Cognitive Mood Shifts</div>
                              <List items={qcData.aiAnalysis.customerTone?.moodShifts} />
                            </div>
                            <div>
                              <div style={{ fontSize: 9, color: 'var(--text-muted)', fontWeight: 800, letterSpacing: '0.1em', marginBottom: 20, textTransform: 'uppercase' }}>Detected Emotional States</div>
                              <List items={qcData.aiAnalysis.customerTone?.emotionalStates} />
                            </div>
                          </div>
                        </Section>
                        <Section title="Behavioral Markers" icon={BarChart3}>
                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 32 }}>
                            <KV label="Prospect Interest Curve" value={qcData.aiAnalysis.customerEngagement?.interestLevel} />
                            <KV label="Interaction Stability" value={qcData.aiAnalysis.customerEngagement?.engagementConsistency} />
                          </div>
                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 40, paddingTop: 32, borderTop: '1px solid var(--border)' }}>
                            <div>
                              <div style={{ fontSize: 9, color: '#10B981', fontWeight: 800, letterSpacing: '0.1em', marginBottom: 20, textTransform: 'uppercase' }}>Advanced Buying Signals</div>
                              <List items={qcData.aiAnalysis.customerEngagement?.buyingSignals} type="success" />
                            </div>
                            <div>
                              <div style={{ fontSize: 9, color: '#ef4444', fontWeight: 800, letterSpacing: '0.1em', marginBottom: 20, textTransform: 'uppercase' }}>Friction Identifiers</div>
                              <List items={qcData.aiAnalysis.customerEngagement?.frustrationMarkers} type="danger" />
                            </div>
                          </div>
                        </Section>
                      </div>
                    )}

                    {activeAITab === 'objections' && (
                      <div className="space-y-4">
                        <Section title="Handling Objections" icon={ShieldAlert}>
                          <List items={qcData.aiAnalysis.customerObjections} type="warning" />
                        </Section>
                        <Section title="Missed Opportunities" icon={AlertTriangle}>
                          <List items={qcData.aiAnalysis.missedOpportunities} type="danger" />
                        </Section>
                        {qcData.aiAnalysis.redFlags?.length > 0 && (
                          <Section title="Critical Red Flags" icon={XCircle} className="bg-[rgba(239, 68, 68, 0.05)] border-[#ef444444]">
                            <List items={qcData.aiAnalysis.redFlags} type="danger" />
                          </Section>
                        )}
                      </div>
                    )}

                    {activeAITab === 'agent' && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
                          <Section title="Core Competencies" icon={Crosshair} className="mb-0">
                            <List items={qcData.aiAnalysis.strengths} type="success" />
                          </Section>
                          <Section title="Growth Opportunities" icon={Activity} className="mb-0">
                            <List items={qcData.aiAnalysis.areasOfImprovement} type="warning" />
                          </Section>
                        </div>
                        <Section title="Agent Impact Summary" icon={BarChart3}>
                          <div style={{ fontSize: 14, lineHeight: 1.7, color: 'var(--text-secondary)' }}>
                            Based on the current audit, the agent demonstrated exceptional {qcData.aiAnalysis.strengths?.[0]?.toLowerCase() || 'performance'} while maintaining a professional discourse. Key focus for the next session should be {qcData.aiAnalysis.areasOfImprovement?.[0]?.toLowerCase() || 'further development'}.
                          </div>
                        </Section>
                      </div>
                    )}

                    {activeAITab === 'compliance' && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                        <Section title="Regulatory Disclosure Ledger" icon={ShieldAlert}>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                            <ComplianceCheck label="Data Privacy & GDPR Policy Explanation" value={qcData.aiAnalysis.complianceChecks?.dataPrivacyExplained} />
                            <ComplianceCheck label="Verbal Customer Authorization Capture" value={qcData.aiAnalysis.complianceChecks?.authorizationCaptured} />
                            <ComplianceCheck label="Federal/State Disclosure Delivery" value={qcData.aiAnalysis.complianceChecks?.requiredDisclosuresGiven} />
                          </div>
                          <div style={{ marginTop: 24, padding: '20px 24px', background: 'var(--bg-hover)', borderRadius: 12, border: '1px solid var(--border)' }}>
                            <div style={{ fontSize: 10, color: 'var(--text-muted)', fontWeight: 800, marginBottom: 12, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Legal Counsel Remarks</div>
                            <List items={qcData.aiAnalysis.complianceChecks?.regulatoryNotes} type="neutral" />
                          </div>
                        </Section>
                        <Section title="Audit Risk Matrix" icon={AlertTriangle}>
                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 40 }}>
                            <div>
                              <div style={{ fontSize: 9, color: '#f59e0b', fontWeight: 800, letterSpacing: '0.08em', marginBottom: 20, textTransform: 'uppercase' }}>Moderate Risk Incidents</div>
                              <List items={qcData.aiAnalysis.riskAssessment?.lowRiskIssues} type="warning" />
                            </div>
                            <div>
                              <div style={{ fontSize: 9, color: '#ef4444', fontWeight: 800, letterSpacing: '0.08em', marginBottom: 20, textTransform: 'uppercase' }}>Critical Mitigation Required</div>
                              <List items={qcData.aiAnalysis.riskAssessment?.highRiskIssues} type="danger" />
                            </div>
                          </div>
                        </Section>
                      </div>
                    )}

                    {activeAITab === 'metrics' && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                        <Section title="Quantitative Call Performance" icon={BarChart3}>
                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 20 }}>
                            <div style={{ padding: '24px 16px', textAlign: 'center', background: 'var(--bg-hover)', borderRadius: 14, border: '1px solid var(--border)' }}>
                              <div style={{ fontSize: 9, color: 'var(--text-muted)', fontWeight: 800, letterSpacing: '0.1em', marginBottom: 12, textTransform: 'uppercase' }}>Talk/Listen Index</div>
                              <div style={{ fontSize: 28, fontWeight: 900, color: 'var(--accent)' }}>{qcData.aiAnalysis.callMetrics?.talkListenRatio}</div>
                            </div>
                            <div style={{ padding: '24px 16px', textAlign: 'center', background: 'var(--bg-hover)', borderRadius: 14, border: '1px solid var(--border)' }}>
                              <div style={{ fontSize: 9, color: 'var(--text-muted)', fontWeight: 800, letterSpacing: '0.1em', marginBottom: 12, textTransform: 'uppercase' }}>Total Duration</div>
                              <div style={{ fontSize: 28, fontWeight: 900 }}>{Math.floor((qcData.aiAnalysis.callMetrics?.callLengthSeconds || 0) / 60)}m {qcData.aiAnalysis.callMetrics?.callLengthSeconds % 60}s</div>
                            </div>
                            <div style={{ padding: '24px 16px', textAlign: 'center', background: 'var(--bg-hover)', borderRadius: 14, border: '1px solid var(--border)' }}>
                              <div style={{ fontSize: 9, color: 'var(--text-muted)', fontWeight: 800, letterSpacing: '0.1em', marginBottom: 12, textTransform: 'uppercase' }}>Friction Count</div>
                              <div style={{ fontSize: 28, fontWeight: 900, color: '#f59e0b' }}>{qcData.aiAnalysis.callMetrics?.numberOfObjections}</div>
                            </div>
                          </div>
                        </Section>
                      </div>
                    )}

                    {activeAITab === 'transcript' && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0 4px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <div style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--accent)' }}></div>
                            <span style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em' }}>Raw Speech-to-Text Data</span>
                          </div>
                          <button
                            className="btn btn-sm"
                            onClick={handleRunAnalysis}
                            disabled={aiLoading}
                            style={{ background: 'var(--bg-secondary)', color: 'var(--text-primary)', border: '1px solid var(--border)', borderRadius: 8, padding: '8px 16px', fontSize: 11, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 8, boxShadow: 'var(--shadow-sm)' }}
                          >
                            <RefreshCw size={13} className={aiLoading ? 'animate-spin' : ''} /> {aiLoading ? 'Processing...' : 'Force Re-audit'}
                          </button>
                        </div>
                        <Section title="Audited Transcript" icon={ScrollText}>
                          <div style={{
                            fontSize: 14, lineHeight: 1.85, color: 'var(--text-secondary)',
                            background: 'rgba(15, 23, 42, 0.95)', padding: '32px 40px', borderRadius: 12, whiteSpace: 'pre-wrap',
                            maxHeight: 600, overflowY: 'auto', border: '1px solid rgba(255,255,255,0.1)',
                            fontFamily: 'JetBrains Mono, SFMono-Regular, Consolas, monospace',
                            boxShadow: 'inset 0 2px 20px rgba(0,0,0,0.4)',
                            color: '#e2e8f0'
                          }}>
                            {qcData.aiAnalysis.transcript}
                          </div>
                        </Section>
                      </div>
                    )}

                  </motion.div>
                </AnimatePresence>
              </div>
            )}
          </div>
        )}

        {/* Audit Tab (Grid: Notes Left, Recordings Right) */}
        {activeTab === 'Audit' && (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 380px', gap: 24, alignItems: 'start' }}>
            {/* Left Column: Manual QC Notes */}
            <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 24, height: 'fit-content' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <h3 style={{ fontWeight: 800, fontSize: 18, marginBottom: 4 }}>Manual QC Notes</h3>
                  <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>Enter your audit findings below while listening to the session audio.</p>
                </div>
                {!isEditingNote && (
                  <button className="btn btn-sm btn-primary" onClick={() => setIsEditingNote(true)} style={{ gap: 8 }}>
                    <Plus size={14} /> {qcNote ? 'Edit Notes' : 'Add QC Note'}
                  </button>
                )}
              </div>

              {isEditingNote ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  <textarea
                    className="input-field"
                    placeholder="Record your manual audit observations here..."
                    rows={12}
                    value={qcNote}
                    onChange={e => setQcNote(e.target.value)}
                    style={{
                      resize: 'vertical',
                      fontSize: 14,
                      lineHeight: 1.6,
                      padding: 20,
                      fontFamily: 'inherit',
                      background: 'var(--bg-hover)'
                    }}
                  />
                  <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
                    <button className="btn btn-secondary" onClick={() => {
                      setIsEditingNote(false);
                      setQcNote(qcData?.note || '');
                    }}>Discard Changes</button>
                    <button className="btn btn-primary" onClick={handleSaveQCNote} style={{ padding: '0 24px' }}>
                      <Save size={14} /> Finalize Note
                    </button>
                  </div>
                </div>
              ) : (
                <div style={{
                  background: 'var(--bg-secondary)',
                  border: '1px solid var(--border)',
                  borderRadius: 12,
                  overflow: 'hidden'
                }}>
                  <div style={{ padding: '12px 20px', background: 'var(--bg-hover)', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 10 }}>
                    <ScrollText size={14} color="var(--accent)" />
                    <span style={{ fontSize: 10, fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>QC Notes History</span>
                  </div>
                  <div style={{
                    padding: '24px 32px',
                    fontSize: 15,
                    color: 'var(--text-primary)',
                    whiteSpace: 'pre-wrap',
                    lineHeight: 1.8,
                    minHeight: 120
                  }}>
                    {qcNote ? qcNote : (
                      <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-muted)' }}>
                        <FileText size={40} style={{ opacity: 0.1, marginBottom: 12 }} />
                        <div style={{ fontStyle: 'italic' }}>No manual audit entries recorded for this lead.</div>
                        <button className="btn btn-sm btn-secondary" onClick={() => setIsEditingNote(true)} style={{ marginTop: 16 }}>
                          Start Writing
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Right Column: Audio Playback + Transcript Reference */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
              <div className="card" style={{ padding: '24px' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <Headphones size={20} color="var(--accent)" />
                    <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>Recordings</h3>
                  </div>
                  <label className="btn btn-sm btn-secondary" style={{ cursor: 'pointer', padding: '0 12px', height: 32 }}>
                    <Plus size={14} /> Upload
                    <input type="file" accept="audio/*" onChange={handleRecordingUpload} onClick={e => e.target.value = null} style={{ display: 'none' }} />
                  </label>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {(!lead.recordings || lead.recordings.length === 0) ? (
                    <div style={{ textAlign: 'center', padding: '40px 20px', border: '1px dashed var(--border)', borderRadius: 12, color: 'var(--text-muted)' }}>
                      No recordings available.
                    </div>
                  ) : (
                    lead.recordings.map((rec, i) => (
                      <div key={rec._id || i} style={{ padding: '16px', background: 'var(--bg-hover)', borderRadius: 12, border: '1px solid var(--border)' }}>
                        <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 10, display: 'flex', justifyContent: 'space-between' }}>
                          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '80%' }} title={rec.filename}>🔊 {rec.filename || (i === 0 ? 'Sale Recording' : `Correction #${i}`)}</span>
                          <span style={{ fontSize: 10, opacity: 0.6, flexShrink: 0 }}>{format(new Date(rec.uploadedAt), 'MMM d')}</span>
                        </div>
                        <audio controls src={`${API_BASE_URL}${rec.url}`} style={{ width: '100%', height: 30 }} />
                      </div>
                    ))
                  )}
                </div>
              </div>

              {qcData?.aiAnalysis?.transcript && (
                <div className="card" style={{ padding: '24px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
                    <FileText size={20} color="var(--accent)" />
                    <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>AI Transcript</h3>
                  </div>
                  <div style={{ 
                    padding: '16px', background: 'rgba(15, 23, 42, 0.95)', borderRadius: 12, fontSize: 12, lineHeight: 1.6, color: '#e2e8f0',
                    maxHeight: 400, overflowY: 'auto', fontFamily: 'monospace', whiteSpace: 'pre-wrap'
                  }}>
                    {qcData.aiAnalysis.transcript}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Installation */}
        {activeTab === 'installation' && (
          <div className="card">
            <h3 style={{ fontWeight: 600, marginBottom: 16 }}>Installation Management</h3>
            {installData?.scheduleDate && (
              <div style={{ marginBottom: 20, padding: 16, background: 'var(--bg-hover)', borderRadius: 12, border: '1px solid var(--border)' }}>
                <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>Scheduled Date</div>
                <div style={{ fontSize: 16, fontWeight: 700, marginTop: 4, color: 'var(--accent)' }}>
                  {format(new Date(installData.scheduleDate), 'MMMM d, yyyy - HH:mm')}
                </div>
              </div>
            )}
            <form onSubmit={handleSchedule} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="form-group">
                <label className="form-label">{lead.status === 'Installation Scheduled' ? 'Reschedule Date' : 'Schedule Date'}</label>
                <input type="datetime-local" className="input-field" value={instDate}
                  onChange={e => setInstDate(e.target.value)} style={{ maxWidth: 280 }} />
              </div>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <button type="submit" className="btn btn-primary">
                  <Calendar size={14} /> {lead.status === 'Installation Scheduled' ? 'Update Schedule / Reschedule' : 'Schedule'}
                </button>
                <button type="button" className="btn btn-success" onClick={() => updateInstallation({ leadId: id, status: 'Installed' })}>
                  <CheckCircle size={14} /> Mark Installed
                </button>
                <button type="button" className="btn btn-danger" onClick={() => updateInstallation({ leadId: id, status: 'Cancelled' })}>
                  <XCircle size={14} /> Cancel
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Recordings Tab */}
        {activeTab === 'recordings' && (
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{ width: 42, height: 42, borderRadius: 12, background: 'rgba(99, 102, 241, 0.1)', color: '#6366f1', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Headphones size={24} />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>Recordings History</h3>
                  <p style={{ margin: 0, fontSize: 13, color: 'var(--text-muted)' }}>{lead.recordings?.length || 0} audio file(s) attached to this lead</p>
                </div>
              </div>
              <label className="btn btn-primary" style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8, height: 42, padding: '0 20px' }}>
                <Plus size={18} /> Upload New Recording
                <input type="file" accept="audio/*" onChange={handleRecordingUpload} onClick={e => e.target.value = null} style={{ display: 'none' }} />
              </label>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 20 }}>
              {(!lead.recordings || lead.recordings.length === 0) ? (
                <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '60px 20px', border: '2px dashed var(--border)', borderRadius: 20, color: 'var(--text-muted)' }}>
                  <div style={{ marginBottom: 16, opacity: 0.3 }}><Headphones size={48} /></div>
                  <p style={{ margin: 0, fontSize: 15, fontWeight: 500 }}>No recordings found for this lead.</p>
                  <p style={{ margin: '4px 0 0', fontSize: 13, opacity: 0.7 }}>Upload the sale call or any corrective recordings here.</p>
                </div>
              ) : (
                lead.recordings.map((rec, idx) => (
                  <motion.div
                    key={rec._id || idx}
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: idx * 0.05 }}
                    style={{
                      display: 'flex', flexDirection: 'column', gap: 16,
                      padding: '20px', background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 20,
                      boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.05), 0 2px 4px -1px rgba(0, 0, 0, 0.06)'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
                        <div style={{ width: 36, height: 36, borderRadius: 10, background: 'var(--bg-hover)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
                          <FileText size={18} />
                        </div>
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }} title={rec.filename}>{rec.filename}</div>
                          <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>
                            {format(new Date(rec.uploadedAt), 'MMM d, yyyy HH:mm')}
                          </div>
                        </div>
                      </div>
                      {(rec.uploadedBy === user.id || ['Admin', 'Support'].includes(user.role)) && (
                        <button onClick={() => handleDeleteRecording(rec._id)} className="btn-icon-sm" style={{ color: '#ef4444', background: 'rgba(239, 68, 68, 0.05)', borderRadius: 10 }} title="Delete Recording">
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>

                    <audio controls src={`${API_BASE_URL}${rec.url}`} style={{ width: '100%', height: 36, borderRadius: 8 }} />

                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, color: 'var(--text-muted)', background: 'var(--bg-secondary)', padding: '6px 12px', borderRadius: 10 }}>
                      <User size={12} /> Uploaded by: <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{typeof rec.uploadedBy === 'object' ? rec.uploadedBy.name : 'System User'}</span>
                    </div>
                  </motion.div>
                ))
              )}
            </div>
          </div>
        )}

        {/* Documents Tab */}
        {activeTab === 'documents' && (
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
              <h3 style={{ margin: 0, fontWeight: 700, fontSize: 18 }}>Lead Documents</h3>
              <div style={{ display: 'flex', gap: 12 }}>
                <label className="btn btn-primary" style={{ height: 38, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8 }}>
                  {docLoading ? 'Uploading...' : <><Plus size={16} /> Upload New Document</>}
                  <input type="file" onChange={handleDocumentUpload} style={{ display: 'none' }} disabled={docLoading} />
                </label>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 20 }}>
              {!lead.documents || lead.documents.length === 0 ? (
                <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '60px 20px', color: 'var(--text-muted)', background: 'var(--bg-secondary)', borderRadius: 16, border: '1px dashed var(--border)' }}>
                  <div style={{ marginBottom: 12, opacity: 0.5 }}><FileText size={48} /></div>
                  <p style={{ margin: 0, fontSize: 14 }}>No documents uploaded yet.</p>
                </div>
              ) : (
                lead.documents.map((doc, idx) => {
                  const isUploader = doc.uploadedBy && (typeof doc.uploadedBy === 'object' ? doc.uploadedBy._id === user?.id : doc.uploadedBy === user?.id);
                  const canDelete = ['Admin', 'Support'].includes(user?.role) || isUploader;

                  return (
                    <motion.div
                      key={doc._id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: idx * 0.05 }}
                      style={{
                        background: 'var(--bg-card)',
                        border: '1px solid var(--border)',
                        borderRadius: 16,
                        padding: '16px 20px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 16,
                        boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)'
                      }}
                    >
                      <div style={{ background: 'var(--accent-light)', color: 'var(--accent)', borderRadius: 12, padding: 10, display: 'flex' }}>
                        <FileText size={20} />
                      </div>

                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }} title={doc.filename}>{doc.filename}</div>
                        <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4, display: 'flex', flexWrap: 'wrap', gap: '4px 12px' }}>
                          <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><User size={10} /> {typeof doc.uploadedBy === 'object' ? doc.uploadedBy.name : (doc.uploadedBy ? 'Staff' : 'System')}</span>
                          <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><Calendar size={10} /> {format(new Date(doc.uploadedAt), 'MMM d, yyyy')}</span>
                        </div>
                      </div>

                      <div style={{ display: 'flex', gap: 8 }}>
                        <a
                          href={`${API_BASE_URL}${doc.url}`}
                          target="_blank"
                          rel="noreferrer"
                          className="btn-icon-sm"
                          style={{ background: 'var(--bg-hover)', color: 'var(--text-primary)' }}
                          title="View Document"
                        >
                          <Eye size={16} />
                        </a>
                        {canDelete && (
                          <button
                            className="btn-icon-sm"
                            onClick={() => handleDeleteDocument(doc._id)}
                            style={{ background: 'rgba(239, 68, 68, 0.1)', color: '#ef4444' }}
                            title="Delete Document"
                          >
                            <Trash2 size={16} />
                          </button>
                        )}
                      </div>
                    </motion.div>
                  );
                })
              )}
            </div>
          </div>
        )}
        {/* Reminders Tab */}
        {activeTab === 'reminders' && (
          <div className="card">
            <div style={{ marginBottom: 24, borderBottom: '1px solid var(--border)', paddingBottom: 16 }}>
              <h3 style={{ margin: 0, fontWeight: 700, fontSize: 18, display: 'flex', alignItems: 'center', gap: 10 }}>
                <Clock size={20} color="var(--accent)" /> Automated Reminders
              </h3>
              <p style={{ margin: '8px 0 0 0', fontSize: 13, color: 'var(--text-muted)' }}>
                Schedule automated email follow-ups for this customer.
              </p>
            </div>

            <form onSubmit={handleCreateReminder} style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
              gap: 20,
              background: 'var(--bg-secondary)',
              padding: 20,
              borderRadius: 16,
              marginBottom: 32,
              border: '1px solid var(--border)'
            }}>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label" style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Email Template</label>
                <select
                  className="input-field"
                  value={reminderForm.templateId}
                  onChange={e => setReminderForm({ ...reminderForm, templateId: e.target.value })}
                >
                  <option value="">Select Template...</option>
                  {emailTemplates.map(t => <option key={t._id} value={t._id}>{t.name}</option>)}
                </select>
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label" style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.05em' }}>From Email</label>
                <select
                  className="input-field"
                  value={reminderForm.fromEmail}
                  onChange={e => setReminderForm({ ...reminderForm, fromEmail: e.target.value })}
                >
                  <option value="">Select From...</option>
                  {emailConfigs.map(c => <option key={c._id} value={c.auth.user}>{c.auth.user} {c.isDefault ? '(Default)' : ''}</option>)}
                </select>
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label" style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Scheduled Time</label>
                <input
                  type="datetime-local"
                  className="input-field"
                  value={reminderForm.scheduledTime}
                  onChange={e => setReminderForm({ ...reminderForm, scheduledTime: e.target.value })}
                />
              </div>

              <div style={{ display: 'flex', alignItems: 'flex-end' }}>
                <button type="submit" className="btn btn-primary" style={{ width: '100%', height: 42 }}>
                  <Plus size={16} /> Schedule Reminder
                </button>
              </div>
            </form>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <h4 style={{ margin: '0 0 4px 0', fontSize: 14, fontWeight: 700 }}>Active & History</h4>
              {!reminders.length ? (
                <div style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--text-muted)', background: 'var(--bg-secondary)', borderRadius: 12, border: '1px dashed var(--border)' }}>
                  No reminders scheduled yet.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {reminders.map((rem, idx) => (
                    <motion.div
                      key={rem._id}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: idx * 0.05 }}
                      style={{
                        padding: '12px 20px',
                        background: 'var(--bg-card)',
                        border: '1px solid var(--border)',
                        borderRadius: 12,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 16
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 14, flex: 1 }}>
                        <div style={{
                          width: 32, height: 32, borderRadius: 8,
                          background: rem.status === 'Sent' ? 'rgba(34, 197, 94, 0.1)' : rem.status === 'Failed' ? 'rgba(239, 68, 68, 0.1)' : 'rgba(59, 130, 246, 0.1)',
                          color: rem.status === 'Sent' ? '#22c55e' : rem.status === 'Failed' ? '#ef4444' : '#3b82f6',
                          display: 'flex', alignItems: 'center', justifyContent: 'center'
                        }}>
                          {rem.status === 'Sent' ? <CheckCircle size={16} /> : rem.status === 'Failed' ? <AlertCircle size={16} /> : <Clock size={16} />}
                        </div>
                        <div>
                          <div style={{ fontSize: 14, fontWeight: 700 }}>{rem.templateId?.name || 'Deleted Template'}</div>
                          <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                            Scheduled for: {format(new Date(rem.scheduledTime), 'MMM d, yyyy HH:mm')} by {rem.supportId?.name}
                          </div>
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <span style={{
                          fontSize: 10, fontWeight: 700, padding: '4px 8px', borderRadius: 20,
                          background: rem.status === 'Sent' ? 'rgba(34, 197, 94, 0.1)' : rem.status === 'Failed' ? 'rgba(239, 68, 68, 0.1)' : 'rgba(59, 130, 246, 0.1)',
                          color: rem.status === 'Sent' ? '#22c55e' : rem.status === 'Failed' ? '#ef4444' : '#3b82f6',
                          textTransform: 'uppercase'
                        }} title={rem.errorMessage}>
                          {rem.status}
                        </span>
                        {rem.status === 'Pending' && (
                          <button onClick={() => handleCancelReminder(rem._id)} className="btn-icon-sm" style={{ color: '#ef4444', background: 'rgba(239, 68, 68, 0.05)' }}>
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Support Transfer Modal */}
      {showSupportModal && (
        <div className="modal-overlay" onClick={() => setShowSupportModal(false)}>
          <div className="modal-box" onClick={e => e.stopPropagation()}>
            <h3 style={{ fontWeight: 700, marginBottom: 12 }}>Transfer to Support?</h3>
            <p style={{ color: 'var(--text-muted)', fontSize: 14, marginBottom: 24, lineHeight: 1.5 }}>
              Are you sure you want to transfer <strong>{lead.name}</strong> to the Support queue for QC and Verification? This action will remove the lead from your active pipeline.
            </p>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
              <button className="btn btn-secondary" onClick={() => setShowSupportModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={confirmTransferSupport}>Confirm Transfer</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default LeadDetails;
