import axios from 'axios';

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const api = axios.create({ baseURL: BASE_URL });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('crm_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export const uploadRecording = (leadId, formData) => api.post(`/uploads/recording/${leadId}`, formData, {
  headers: { 'Content-Type': 'multipart/form-data' }
});
export const deleteRecording = (leadId, recordingId) => api.delete(`/uploads/recording/${leadId}/${recordingId}`);
export const uploadDocument = (leadId, formData) => api.post(`/uploads/document/${leadId}`, formData, {
  headers: { 'Content-Type': 'multipart/form-data' }
});
export const deleteDocument = (leadId, docId) => api.delete(`/uploads/document/${leadId}/${docId}`);

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('crm_token');
      localStorage.removeItem('crm_user');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

// Auth
export const loginUser = (data) => api.post('/auth/login', data);
export const registerUser = (data) => api.post('/auth/register', data);

// Leads
export const getLeads = (params) => api.get('/leads', { params });
export const getLead = (id) => api.get(`/leads/${id}`);
export const createLead = (data) => api.post('/leads/create', data);
export const updateLead = (id, data) => api.put(`/leads/${id}`, data);
export const assignLead = (data) => api.post('/leads/assign', data);
export const transferLead = (data) => api.post('/leads/transfer', data);
export const transferToTeammate = (data) => api.post('/leads/transfer-teammate', data);
export const bulkTransferLeads = (data) => api.post('/leads/bulk-transfer', data);
export const lockLead = (id) => api.post(`/leads/${id}/lock`);
export const unlockLead = (id) => api.post(`/leads/${id}/unlock`);
export const autoAssignLeads = () => api.post('/leads/auto-assign');

// Follow-ups
export const getFollowUps = (leadId) => api.get(`/followups/${leadId}`);
export const createFollowUp = (data) => api.post('/followups', data);

// QC
export const getQC = (leadId) => api.get(`/qc/${leadId}`);
export const updateQC = (data) => api.post('/qc/update', data);

// Installation
export const getInstallation = (leadId) => api.get(`/install/get/${leadId}`);
export const scheduleInstallation = (data) => api.post('/install/schedule', data);
export const updateInstallation = (data) => api.put('/install/update', data);

// Users (admin)
export const getActivityLogs = (leadId) => api.get(`/users/logs/${leadId}`);
export const getUsers = () => api.get('/users');
export const getUserById = (id) => api.get(`/users/${id}`);
export const getUserLeads = (id) => api.get(`/users/${id}/leads`);
export const createUser = (data) => api.post('/users/create', data);
export const deleteUser = (id) => api.delete(`/users/${id}`);

// Proposals
export const getProposals = () => api.get('/proposals');
export const getProposalById = (id) => api.get(`/proposals/${id}`);
export const createProposal = (data) => api.post('/proposals', data);
export const updateProposal = (id, data) => api.put(`/proposals/${id}`, data);
export const deleteProposal = (id) => api.delete(`/proposals/${id}`);
export const submitProposalForReview = (id) => api.post(`/proposals/${id}/submit`);

// Confirmations
export const getConfirmations = () => api.get('/confirmations');
export const getConfirmationById = (id) => api.get(`/confirmations/${id}`);
export const createConfirmation = (data) => api.post('/confirmations', data);
export const updateConfirmation = (id, data) => api.put(`/confirmations/${id}`, data);
export const deleteConfirmation = (id) => api.delete(`/confirmations/${id}`);
export const submitConfirmationForReview = (id) => api.post(`/confirmations/${id}/submit`);
export const previewConfirmationEmail = (confirmationId, templateId, placeholderValues = {}) =>
  api.post(`/email/preview-confirmation/${confirmationId}`, { templateId, placeholderValues });
export const sendConfirmationEmail = (confirmationId, templateId, fromEmail, placeholderValues = {}, customSubject, customHtml) =>
  api.post(`/email/send-confirmation/${confirmationId}`, { templateId, fromEmail, placeholderValues, customSubject, customHtml });

// Email
export const getEmailTemplates = () => api.get('/email/templates');
export const saveEmailTemplate = (data) => data._id ? api.put(`/email/templates/${data._id}`, data) : api.post('/email/templates', data);
export const getEmailConfig = () => api.get('/email/config');
export const saveEmailConfig = (data) => data._id ? api.put(`/email/config/${data._id}`, data) : api.post('/email/config', data);
export const deleteEmailConfig = (id) => api.delete(`/email/config/${id}`);
export const previewProposalEmail = (proposalId, templateId, placeholderValues = {}) =>
  api.post(`/email/preview-proposal/${proposalId}`, { templateId, placeholderValues });
export const sendProposalEmail = (proposalId, templateId, fromEmail, placeholderValues = {}, customSubject, customHtml) =>
  api.post(`/email/send-proposal/${proposalId}`, { templateId, fromEmail, placeholderValues, customSubject, customHtml });

// Notifications
export const getNotifications = () => api.get('/notifications');
export const markNotificationAsRead = (id) => api.put(`/notifications/read/${id}`);
export const markAllNotificationsAsRead = () => api.put('/notifications/read-all');

// QC Analytics (CallIQ – stored in MongoDB)
export const analyzeRecording = (leadId) => api.post(`/qc-analytics/analyze-recording/${leadId}`);
export const transcribeRecording = (leadId) => api.post(`/qc-analytics/transcribe/${leadId}`);
export const analyzeCombined = (leadId, labels = [], recordingIds = []) => api.post(`/qc-analytics/analyze-combined/${leadId}`, { labels, recordingIds });
export const getAnalysisReport = (leadId) => api.get(`/qc-analytics/report/${leadId}`);

// Reminders
export const createReminder = (data) => api.post('/reminders', data);
export const getLeadReminders = (leadId) => api.get(`/reminders/lead/${leadId}`);
export const cancelReminder = (id) => api.delete(`/reminders/${id}`);

export default api;
