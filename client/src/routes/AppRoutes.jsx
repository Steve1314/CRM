import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Login from '../pages/Login';
import AdminDashboard from '../pages/Admin/AdminDashboard';
import SalesDashboard from '../pages/Sales/SalesDashboard';
import SupportDashboard from '../pages/Support/SupportDashboard';
import ProcessingDashboard from '../pages/Processing/ProcessingDashboard';
import InstallationDashboard from '../pages/Installation/InstallationDashboard';
import LeadDetails from '../pages/LeadDetails';
import Layout from '../components/Layout';
import ManageEmployees from '../pages/Admin/ManageEmployees';
import ManageLeads from '../pages/Admin/ManageLeads';
import ManageInstallations from '../pages/Admin/ManageInstallations';
import EmployeeDetails from '../pages/Admin/EmployeeDetails';
import SalesRecords from '../pages/Sales/SalesRecords';
import InstalledLeads from '../pages/Sales/InstalledLeads';
import CancelledLeads from '../pages/Sales/CancelledLeads';
import DisconnectedLeads from '../pages/Sales/DisconnectedLeads';
import EmailSettings from '../pages/Admin/EmailSettings';
import RetentionLeads from '../pages/Sales/RetentionLeads';
import Proposals from '../pages/Proposals';
import Confirmations from '../pages/Confirmations';
import ProposalDetails from '../pages/ProposalDetails';
import ConfirmationDetails from '../pages/ConfirmationDetails';
import Notifications from '../pages/Notifications';

const ProtectedRoute = ({ children, roles }) => {
  const { isAuthenticated, user } = useAuth();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user?.role)) return <Navigate to="/" replace />;
  return children;
};

const RoleDashboard = () => {
  const { user } = useAuth();
  switch (user?.role) {
    case 'Admin': return <Navigate to="/admin" replace />;
    case 'Sales': return <Navigate to="/sales" replace />;
    case 'Support': return <Navigate to="/support" replace />;
    case 'Processing': return <Navigate to="/processing" replace />;
    case 'Installation': return <Navigate to="/installation" replace />;
    default: return <Navigate to="/login" replace />;
  }
};

const AppRoutes = () => {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />

      <Route path="/" element={<ProtectedRoute><Layout /></ProtectedRoute>}>
        <Route index element={<RoleDashboard />} />

        <Route path="admin" element={
          <ProtectedRoute roles={['Admin']}><AdminDashboard /></ProtectedRoute>
        } />
        <Route path="admin/employees" element={
          <ProtectedRoute roles={['Admin']}><ManageEmployees /></ProtectedRoute>
        } />
        <Route path="admin/employee/:id" element={
          <ProtectedRoute roles={['Admin']}><EmployeeDetails /></ProtectedRoute>
        } />
        <Route path="admin/leads" element={
          <ProtectedRoute roles={['Admin']}><ManageLeads /></ProtectedRoute>
        } />
        <Route path="admin/installations" element={
          <ProtectedRoute roles={['Admin', 'Support']}><ManageInstallations /></ProtectedRoute>
        } />
        <Route path="sales" element={
          <ProtectedRoute roles={['Admin', 'Sales']}><SalesDashboard /></ProtectedRoute>
        } />
        <Route path="support" element={
          <ProtectedRoute roles={['Admin', 'Support']}><SupportDashboard /></ProtectedRoute>
        } />
        <Route path="processing" element={
          <ProtectedRoute roles={['Admin', 'Processing', 'Support']}><ProcessingDashboard /></ProtectedRoute>
        } />
        <Route path="installation" element={
          <ProtectedRoute roles={['Admin', 'Installation']}><InstallationDashboard /></ProtectedRoute>
        } />
        <Route path="leads/:id" element={
          <ProtectedRoute><LeadDetails /></ProtectedRoute>
        } />
        <Route path="email-settings" element={
          <ProtectedRoute roles={['Admin', 'Support']}><EmailSettings /></ProtectedRoute>
        } />
        <Route path="proposals" element={
          <ProtectedRoute roles={['Admin', 'Sales', 'Support']}><Proposals /></ProtectedRoute>
        } />
        <Route path="confirmations" element={
          <ProtectedRoute roles={['Admin', 'Sales', 'Support']}><Confirmations /></ProtectedRoute>
        } />
        <Route path="confirmations/:id" element={
          <ProtectedRoute roles={['Admin', 'Sales', 'Support']}><ConfirmationDetails /></ProtectedRoute>
        } />
        <Route path="proposals/:id" element={
          <ProtectedRoute roles={['Admin', 'Sales', 'Support']}><ProposalDetails /></ProtectedRoute>
        } />
        <Route path="sales-records" element={
          <ProtectedRoute roles={['Admin', 'Sales', 'Support']}><SalesRecords /></ProtectedRoute>
        } />
        <Route path="installed-records" element={
          <ProtectedRoute roles={['Admin', 'Sales', 'Support']}><InstalledLeads /></ProtectedRoute>
        } />
        <Route path="cancelled-records" element={
          <ProtectedRoute roles={['Admin', 'Sales', 'Support']}><CancelledLeads /></ProtectedRoute>
        } />
        <Route path="disconnected-records" element={
          <ProtectedRoute roles={['Admin', 'Sales', 'Support']}><DisconnectedLeads /></ProtectedRoute>
        } />
        <Route path="retention-records" element={
          <ProtectedRoute roles={['Admin', 'Sales', 'Support']}><RetentionLeads /></ProtectedRoute>
        } />
        <Route path="notifications" element={
          <ProtectedRoute><Notifications /></ProtectedRoute>
        } />
        <Route path="cancelled" element={
          <ProtectedRoute><CancelledLeads /></ProtectedRoute>
        } />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

export default AppRoutes;
