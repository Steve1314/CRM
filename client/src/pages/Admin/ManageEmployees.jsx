import { useState, useEffect } from 'react';
import { getUsers, deleteUser } from '../../services/api';
import { useSocket } from '../../context/SocketContext';
import { UserPlus, Trash2, Search } from 'lucide-react';
import { format } from 'date-fns';
import { useNavigate } from 'react-router-dom';
import EmployeeModal from '../../components/EmployeeModal';
import { useConfirmation } from '../../context/ConfirmationContext';

const roleBadge = {
  Admin: { bg: 'rgba(99,102,241,0.15)', color: '#6366f1' },
  Sales: { bg: 'rgba(34,197,94,0.15)', color: '#22c55e' },
  Support: { bg: 'rgba(245,158,11,0.15)', color: '#f59e0b' },
  Processing: { bg: 'rgba(168,85,247,0.15)', color: '#a855f7' },
  Installation: { bg: 'rgba(56,189,248,0.15)', color: '#38bdf8' },
};

const ManageEmployees = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const { confirm, showAlert } = useConfirmation();
  const [showEmpModal, setShowEmpModal] = useState(false);
  const socket = useSocket();

  const navigate = useNavigate();

  const fetchUsers = async () => {
    try {
      const res = await getUsers();
      setUsers(res.data || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchUsers(); }, []);

  const handleDelete = async (userId, userName) => {
    const isConfirmed = await confirm({
      title: 'Delete Employee',
      message: `Are you sure you want to delete employee "${userName}"? This cannot be undone.`,
      type: 'danger'
    });
    if (!isConfirmed) return;
    try {
      await deleteUser(userId);
      fetchUsers();
    } catch (err) {
      showAlert('Error', 'Failed to delete user');
    }
  };

  const filtered = users.filter(u =>
    u.name?.toLowerCase().includes(search.toLowerCase()) ||
    u.email?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="page-container">
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 700 }}>Manage Employees</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>Manage team members and their roles</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowEmpModal(true)}>
          <UserPlus size={16} /> Add Employee
        </button>
      </div>

      <div style={{ marginBottom: 20, position: 'relative' }}>
        <Search size={14} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
        <input className="input-field" placeholder="Search employees name or email..." value={search}
          onChange={e => setSearch(e.target.value)} style={{ paddingLeft: 34 }} />
      </div>

      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        {loading ? (
          <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>Loading employees...</div>
        ) : (
          <table className="data-table">
            <thead>
              <tr><th>Name</th><th>Email</th><th>Role</th><th>Joined At</th><th style={{ textAlign: 'right' }}>Actions</th></tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr><td colSpan={5} style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>No employees found</td></tr>
              ) : filtered.map((u) => {
                const rc = roleBadge[u.role] || roleBadge.Sales;
                return (
                  <tr key={u._id}>
                    <td>
                      <div 
                        style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}
                        onClick={() => navigate(`/admin/employee/${u._id}`)}
                      >
                        <div style={{
                          width: 36, height: 36, borderRadius: '50%', flexShrink: 0,
                          background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          fontSize: 14, fontWeight: 700, color: '#fff'
                        }}>{u.name?.[0]?.toUpperCase()}</div>
                        <span style={{ fontWeight: 600, color: 'var(--accent)' }}>{u.name}</span>
                      </div>
                    </td>
                    <td style={{ color: 'var(--text-secondary)' }}>{u.email}</td>
                    <td>
                      <span className="badge" style={{ background: rc.bg, color: rc.color }}>{u.role}</span>
                    </td>
                    <td style={{ color: 'var(--text-muted)', fontSize: 13 }}>
                      {u.createdAt ? format(new Date(u.createdAt), 'MMM d, yyyy') : '—'}
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <button className="btn btn-sm btn-danger" onClick={() => handleDeleteUser(u._id, u.name)}>
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {showEmpModal && <EmployeeModal onClose={() => setShowEmpModal(false)} onSave={fetchUsers} />}
    </div>
  );
};

export default ManageEmployees;
