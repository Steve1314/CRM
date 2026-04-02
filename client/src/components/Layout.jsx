import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  LayoutDashboard, Users, Phone, Settings, LogOut,
  ShieldCheck, Cpu, Wrench, Bell, Menu, X, ChevronRight, ChevronDown, ChevronUp, XCircle, FileText, FileCheck, TrendingUp, PhoneOff, Palette, Check
} from 'lucide-react';
import { useState, useEffect } from 'react';

const roleNavItems = {
  Admin: [
    { label: 'Overview', icon: <LayoutDashboard size={18} />, to: '/admin' },
    { label: 'Notifications', icon: <Bell size={18} />, to: '/notifications' },
    {
      label: 'Managements',
      icon: <Settings size={18} />,
      children: [
        { label: 'Manage Employees', to: '/admin/employees' },
        { label: 'Manage All Leads', to: '/admin/leads' },
        { label: 'Proposals', to: '/proposals' },
        { label: 'Confirmations', to: '/confirmations' },
        { label: 'Installation Queue', to: '/admin/installations' },
      ]
    },
    {
      label: 'Operations',
      icon: <Cpu size={18} />,
      children: [
        { label: 'Sales Feed', to: '/sales' },
        { label: 'Support Queue', to: '/support' },
        { label: 'Processing Dept', to: '/processing' },
        { label: 'Delivery Phase', to: '/installation' },
        {
          label: 'Sales Tracking',
          icon: <TrendingUp size={18} />,
          children: [
            { label: 'All Sales Records', to: '/sales-records' },
            { label: 'Installed', to: '/installed-records' },
            { label: 'Cancelled', to: '/cancelled-records' },
            { label: 'Disconnected', to: '/disconnected-records' },
          ]
        },
      ]
    },
    { label: 'Email Settings', icon: <Settings size={18} />, to: '/email-settings' },
  ],
  Sales: [
    { label: 'My Leads', icon: <Phone size={18} />, to: '/sales' },
    { label: 'Notifications', icon: <Bell size={18} />, to: '/notifications' },
    { label: 'Proposals', icon: <FileText size={18} />, to: '/proposals' },
    { label: 'Confirmations', icon: <FileCheck size={18} />, to: '/confirmations' },
    {
      label: 'Sales Tracking',
      icon: <TrendingUp size={18} />,
      children: [
        { label: 'All Sales Records', to: '/sales-records' },
        { label: 'Installed', to: '/installed-records' },
        { label: 'Cancelled', to: '/cancelled-records' },
        { label: 'Disconnected', to: '/disconnected-records' },
        { label: 'Retention', to: '/retention-records' },
      ]
    },
  ],
  Support: [
    { label: 'QC Queue', icon: <ShieldCheck size={18} />, to: '/support' },
    { label: 'Notifications', icon: <Bell size={18} />, to: '/notifications' },
    { label: 'Processing Queue', icon: <Cpu size={18} />, to: '/processing' },
    { label: 'Installation Queue', icon: <Wrench size={18} />, to: '/admin/installations' },
    { label: 'Proposals', icon: <FileText size={18} />, to: '/proposals' },
    { label: 'Confirmations', icon: <FileCheck size={18} />, to: '/confirmations' },




    {
      label: 'Sales Tracking',
      icon: <TrendingUp size={18} />,
      children: [
        { label: 'All Sales Records', to: '/sales-records' },
        { label: 'Installed', to: '/installed-records' },
        { label: 'Cancelled', to: '/cancelled-records' },
        { label: 'Disconnected', to: '/disconnected-records' },
        { label: 'Retention', to: '/retention-records' },
      ]
    },
  ],
  Processing: [
    { label: 'Processing', icon: <Cpu size={18} />, to: '/processing' },
    { label: 'Notifications', icon: <Bell size={18} />, to: '/notifications' },
    {
      label: 'Sales Tracking',
      icon: <TrendingUp size={18} />,
      children: [
        { label: 'All Sales Records', to: '/sales-records' },
        { label: 'Installed', to: '/installed-records' },
        { label: 'Cancelled', to: '/cancelled-records' },
        { label: 'Disconnected', to: '/disconnected-records' },
      ]
    },
  ],
  Installation: [
    { label: 'Installation', icon: <Wrench size={18} />, to: '/installation' },
    { label: 'Notifications', icon: <Bell size={18} />, to: '/notifications' },
    {
      label: 'Sales Tracking',
      icon: <TrendingUp size={18} />,
      children: [
        { label: 'All Sales Records', to: '/sales-records' },
        { label: 'Installed', to: '/installed-records' },
        { label: 'Cancelled', to: '/cancelled-records' },
        { label: 'Disconnected', to: '/disconnected-records' },
      ]
    },
  ],
};

import { useSocket } from '../context/SocketContext';
import { useTheme } from '../context/ThemeContext';
import { useNotifications } from '../context/NotificationContext';

const roleBadgeColors = {
  Admin: '#6366f1', Sales: '#22c55e', Support: '#f59e0b',
  Processing: '#a855f7', Installation: '#38bdf8'
};

const Layout = () => {
  const { user, logout } = useAuth();
  const socket = useSocket();
  const navigate = useNavigate();
  const { notifications, unreadCount, markAsRead, markAllRead } = useNotifications();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [showNotifications, setShowNotifications] = useState(false);
  const [expandedGroups, setExpandedGroups] = useState(['Managements']);
  const { currentTheme, setCurrentTheme, themes } = useTheme();
  const [showThemePicker, setShowThemePicker] = useState(false);

  const toggleGroup = (label) => {
    setExpandedGroups(prev =>
      prev.includes(label) ? prev.filter(l => l !== label) : [...prev, label]
    );
  };

  const navItems = roleNavItems[user?.role] || [];

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="app-layout">
      {/* Sidebar */}
      <aside style={{
        width: sidebarOpen ? 260 : 72, flexShrink: 0,
        background: 'var(--sidebar-bg)', borderRight: '1px solid var(--border)',
        display: 'flex', flexDirection: 'column', transition: '0.25s ease',
        position: 'relative', zIndex: 10, color: 'var(--sidebar-text)'
      }}>
        {/* Top */}
        <div style={{ padding: '20px 16px', display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            width: 36, height: 36, borderRadius: '50%', flexShrink: 0,
            background: '#fff',
            display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '12px', fontWeight: 800, color: '#0f172a'
          }}>V</div>
          {sidebarOpen && <span style={{ fontWeight: 800, fontSize: '16px', whiteSpace: 'nowrap', letterSpacing: '0.5px' }}>CRM</span>}
          <button onClick={() => setSidebarOpen(!sidebarOpen)}
            style={{ marginLeft: 'auto', background: 'none', border: 'none', color: 'rgba(255,255,255,0.4)', cursor: 'pointer' }}>
            {sidebarOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>

        {/* Nav */}
        <nav style={{ flex: 1, padding: '12px 8px', display: 'flex', flexDirection: 'column', gap: 6 }}>
          {navItems.map((item) => {
            const isExpanded = expandedGroups.includes(item.label);
            if (item.children && sidebarOpen) {
              return (
                <div key={item.label} style={{
                  display: 'flex', flexDirection: 'column', gap: 4, marginBottom: 8,
                  background: isExpanded ? 'rgba(255,255,255,0.02)' : 'transparent',
                  borderRadius: 12, border: isExpanded ? '1px solid rgba(255,255,255,0.05)' : '1px solid transparent',
                  padding: isExpanded ? '4px' : '0'
                }}>
                  <div
                    onClick={() => toggleGroup(item.label)}
                    style={{
                      display: 'flex', alignItems: 'center', gap: 12,
                      padding: '12px 14px', borderRadius: 10,
                      color: isExpanded ? '#fff' : 'rgba(255,255,255,0.85)', cursor: 'pointer',
                      fontSize: 14, fontWeight: 700, transition: '0.2s',
                      background: isExpanded ? 'rgba(255,255,255,0.08)' : 'transparent',
                    }}
                  >
                    <div style={{ color: isExpanded ? 'var(--accent)' : 'inherit' }}>{item.icon}</div>
                    <span>{item.label}</span>
                    <div style={{ marginLeft: 'auto', opacity: 0.8 }}>
                      {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                    </div>
                  </div>
                  {isExpanded && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 2, padding: '4px 0 8px 10px' }}>
                      {item.children.map(child => (
                        <NavLink key={child.label} to={child.to}
                          style={({ isActive }) => ({
                            display: 'flex', alignItems: 'center',
                            padding: '10px 16px', borderRadius: 0,
                            color: isActive ? '#fff' : 'rgba(255,255,255,0.8)',
                            background: isActive ? 'rgba(59,130,246,0.1)' : 'transparent',
                            textDecoration: 'none', fontSize: 13, fontWeight: 600,
                            transition: '0.15s',
                            borderLeft: `3px solid ${isActive ? 'var(--accent)' : 'transparent'}`,
                            paddingLeft: isActive ? 13 : 16
                          })}
                        >
                          {child.label}
                        </NavLink>
                      ))}
                    </div>
                  )}
                </div>
              );
            }
            return (
              <NavLink key={item.label} to={item.to}
                style={({ isActive }) => ({
                  display: 'flex', alignItems: 'center', gap: 12,
                  padding: '12px 14px', borderRadius: 0,
                  color: isActive ? 'var(--accent)' : 'rgba(255,255,255,0.85)',
                  background: isActive ? 'rgba(255,255,255,0.06)' : 'transparent',
                  textDecoration: 'none', fontSize: 14, fontWeight: 700,
                  transition: '0.15s', whiteSpace: 'nowrap', overflow: 'hidden',
                  borderLeft: `3px solid ${isActive ? 'var(--accent)' : 'transparent'}`,
                  paddingLeft: isActive ? 11 : 14
                })}
              >
                <span style={{ display: 'flex', alignItems: 'center' }}>{item.icon}</span>
                {sidebarOpen && <span>{item.label}</span>}
                {sidebarOpen && !item.children && <ChevronRight size={14} style={{ marginLeft: 'auto', opacity: 0.5 }} />}
              </NavLink>
            );
          })}
        </nav>

        {/* User info */}
        <div style={{ padding: '12px 8px', borderTop: '1px solid var(--border)' }}>
          {sidebarOpen && (
            <div style={{ padding: '10px 12px', marginBottom: 8 }}>
              <div style={{ fontWeight: 600, fontSize: 14 }}>{user?.name}</div>
              <div style={{
                display: 'inline-block', marginTop: 4, padding: '2px 8px',
                borderRadius: 99, fontSize: 11, fontWeight: 500,
                background: `${roleBadgeColors[user?.role]}22`, color: roleBadgeColors[user?.role]
              }}>{user?.role}</div>
            </div>
          )}
          <button onClick={handleLogout}
            style={{
              display: 'flex', alignItems: 'center', gap: 10, width: '100%',
              padding: '10px 12px', borderRadius: 8, background: 'none', border: 'none',
              color: 'var(--danger)', cursor: 'pointer', fontSize: 14, fontWeight: 500,
              transition: '0.15s', whiteSpace: 'nowrap', overflow: 'hidden'
            }}>
            <LogOut size={18} />
            {sidebarOpen && 'Sign Out'}
          </button>
        </div>
      </aside>

      {/* Main */}
      <div className="main-content">
        {/* Top bar */}
        <header style={{
          padding: '12px 24px', borderBottom: '1px solid var(--border)',
          display: 'flex', alignItems: 'center', gap: 12,
          background: '#fff', position: 'sticky', top: 0, zIndex: 5,
          boxShadow: '0 1px 2px rgba(0,0,0,0.03)'
        }}>
          <div style={{ flex: 1 }} />
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            {/* Theme Picker */}
            <div style={{ position: 'relative' }}>
              <button
                onClick={() => setShowThemePicker(!showThemePicker)}
                style={{
                  background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  padding: '8px', borderRadius: '50%', transition: '0.2s',
                  background: showThemePicker ? 'rgba(0,0,0,0.05)' : 'none'
                }}
              >
                <Palette size={20} />
              </button>

              {showThemePicker && (
                <>
                  <div
                    style={{ position: 'fixed', inset: 0, zIndex: 90 }}
                    onClick={() => setShowThemePicker(false)}
                  />
                  <div style={{
                    position: 'absolute', top: 'calc(100% + 12px)', right: 0,
                    width: 280, background: '#fff', border: '1px solid var(--border)',
                    borderRadius: 12, padding: 16, boxShadow: '0 10px 40px rgba(0,0,0,0.1)',
                    zIndex: 100, animation: 'slideUp 0.15s ease'
                  }}>
                    <div style={{ fontSize: 11, fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 12 }}>
                      Available Themes
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 }}>
                      {Object.entries(themes).map(([key, theme]) => (
                        <button
                          key={key}
                          onClick={() => {
                            setCurrentTheme(key);
                            setShowThemePicker(false);
                          }}
                          title={key}
                          style={{
                            width: 44, height: 44, borderRadius: '50%',
                            background: theme.primary, border: `2px solid ${currentTheme === key ? theme.primary : 'transparent'}`,
                            cursor: 'pointer', transition: '0.2s', padding: 0,
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            position: 'relative'
                          }}
                          onMouseOver={e => e.currentTarget.style.transform = 'scale(1.1)'}
                          onMouseOut={e => e.currentTarget.style.transform = 'scale(1)'}
                        >
                          {currentTheme === key && <Check size={18} color="#fff" />}
                          {currentTheme === key && (
                            <div style={{ position: 'absolute', inset: -4, border: `2px solid ${theme.primary}`, borderRadius: '50%', opacity: 0.5 }}></div>
                          )}
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Notification Bell */}
            <div style={{ position: 'relative' }}>
              <button 
                onClick={() => setShowNotifications(!showNotifications)}
                style={{ 
                  background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer',
                  position: 'relative', padding: '8px', borderRadius: '50%', transition: '0.2s',
                  background: showNotifications ? 'rgba(0,0,0,0.05)' : 'none'
                }}
              >
                <Bell size={20} />
                {unreadCount > 0 && (
                  <span style={{
                    position: 'absolute', top: 4, right: 4, width: 16, height: 16,
                    background: 'var(--danger)', color: '#fff', borderRadius: '50%',
                    fontSize: 10, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center',
                    border: '2px solid #fff'
                  }}>{unreadCount}</span>
                )}
              </button>

              {showNotifications && (
                <>
                  <div 
                    style={{ position: 'fixed', inset: 0, zIndex: 90 }} 
                    onClick={() => setShowNotifications(false)} 
                  />
                  <div style={{
                    position: 'absolute', top: 'calc(100% + 12px)', right: 0,
                    width: 320, background: '#fff', border: '1px solid var(--border)',
                    borderRadius: 16, boxShadow: '0 10px 40px rgba(0,0,0,0.1)',
                    zIndex: 100, animation: 'slideUp 0.15s ease', overflow: 'hidden'
                  }}>
                    <div style={{ padding: '16px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontWeight: 700, fontSize: 14 }}>Notifications</span>
                      {unreadCount > 0 && (
                        <button 
                          onClick={markAllRead}
                          style={{ background: 'none', border: 'none', color: 'var(--accent)', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}
                        >
                          Mark all as read
                        </button>
                      )}
                    </div>
                    <div style={{ maxHeight: 360, overflowY: 'auto' }}>
                      {notifications.length === 0 ? (
                        <div style={{ padding: '40px 20px', textAlign: 'center', color: 'var(--text-muted)' }}>
                          <Bell size={32} style={{ opacity: 0.2, marginBottom: 12 }} />
                          <div style={{ fontSize: 13 }}>All caught up!</div>
                        </div>
                      ) : (
                        notifications.map(n => (
                          <div 
                            key={n._id} 
                            onClick={() => { markAsRead(n._id); if(n.link) navigate(n.link); setShowNotifications(false); }}
                            style={{ 
                              padding: '12px 16px', borderBottom: '1px solid #f8fafc',
                              cursor: 'pointer', transition: '0.2s',
                              background: n.isRead ? 'transparent' : 'rgba(59,130,246,0.04)',
                              position: 'relative'
                            }}
                            onMouseOver={e => e.currentTarget.style.background = '#f8fafc'}
                            onMouseOut={e => e.currentTarget.style.background = n.isRead ? 'transparent' : 'rgba(59,130,246,0.04)'}
                          >
                            {!n.isRead && <div style={{ position: 'absolute', left: 6, top: '50%', transform: 'translateY(-50%)', width: 6, height: 6, borderRadius: '50%', background: 'var(--accent)' }} />}
                            <div style={{ fontWeight: 600, fontSize: 13, color: 'var(--text-primary)', marginBottom: 2 }}>{n.title}</div>
                            <div style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.4 }}>{n.message}</div>
                            <div style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 6 }}>
                              {new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} • {new Date(n.createdAt).toLocaleDateString()}
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                    {notifications.length > 0 && (
                      <div style={{ padding: '12px', borderTop: '1px solid var(--border)', textAlign: 'center' }}>
                         <button 
                           onClick={() => { navigate('/notifications'); setShowNotifications(false); }}
                           style={{ background: 'none', border: 'none', color: 'var(--text-muted)', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}
                         >
                           View All Activity
                         </button>
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '4px 8px', borderRadius: 8, background: '#f8fafc' }}>
              <div style={{
                width: 32, height: 32, borderRadius: '50%', flexShrink: 0,
                background: 'var(--accent)', color: '#fff',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 13, fontWeight: 700
              }}>{user?.name?.[0]?.toUpperCase()}</div>
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>{user?.name}</span>
                <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{user?.role}</span>
              </div>
            </div>
          </div>
        </header>

        <Outlet />
      </div>
    </div>
  );
};

export default Layout;
