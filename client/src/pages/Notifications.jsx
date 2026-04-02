import { motion, AnimatePresence } from 'framer-motion';
import { useNotifications } from '../context/NotificationContext';
import { useNavigate } from 'react-router-dom';
import { 
  Bell, CheckCircle, Clock, Trash2, ChevronRight, 
  Search, Filter, Info, AlertCircle, Mail, FileText 
} from 'lucide-react';
import { useState, useMemo } from 'react';
import { formatDistanceToNow } from 'date-fns';

const Notifications = () => {
  const { notifications, unreadCount, markAsRead, markAllRead } = useNotifications();
  const navigate = useNavigate();
  const [filter, setFilter] = useState('all'); // all, unread
  const [search, setSearch] = useState('');

  const filteredNotifications = useMemo(() => {
    let list = [...notifications];
    if (filter === 'unread') list = list.filter(n => !n.isRead);
    if (search) {
      const q = search.toLowerCase();
      list = list.filter(n => 
        n.title.toLowerCase().includes(q) || 
        n.message.toLowerCase().includes(q)
      );
    }
    return list;
  }, [notifications, filter, search]);

  const handleNotificationClick = (n) => {
    if (!n.isRead) markAsRead(n._id);
    if (n.link) navigate(n.link);
  };

  const getIcon = (type) => {
    switch (type) {
      case 'Lead': return <Info size={18} color="#3b82f6" />;
      case 'Proposal': return <FileText size={18} color="#22c55e" />;
      case 'Reminder': return <Clock size={18} color="#f59e0b" />;
      case 'QC': return <AlertCircle size={18} color="#ef4444" />;
      default: return <Bell size={18} color="var(--accent)" />;
    }
  };

  return (
    <div className="page-container" style={{ maxWidth: 1000, margin: '0 auto', padding: '24px' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 32, gap: 20 }}>
        <div>
          <h1 style={{ fontSize: 28, fontWeight: 800, margin: 0, color: 'var(--text-primary)' }}>Notifications</h1>
          <p style={{ color: 'var(--text-muted)', margin: '8px 0 0 0', fontSize: 14 }}>
            Stay updated with lead activities and system alerts.
          </p>
        </div>
        
        {unreadCount > 0 && (
          <button 
            onClick={markAllRead}
            className="btn btn-secondary"
            style={{ borderRadius: 12, padding: '10px 20px', fontWeight: 600 }}
          >
            <CheckCircle size={18} /> Mark all as read
          </button>
        )}
      </header>

      <div style={{ 
        background: 'var(--bg-card)', 
        borderRadius: 20, 
        border: '1px solid var(--border)',
        overflow: 'hidden',
        boxShadow: '0 4px 20px rgba(0,0,0,0.02)'
      }}>
        {/* Filters */}
        <div style={{ 
          padding: '16px 24px', 
          borderBottom: '1px solid var(--border)', 
          display: 'flex', 
          gap: 24,
          alignItems: 'center',
          flexWrap: 'wrap'
        }}>
          <div style={{ display: 'flex', gap: 8, background: 'var(--bg-secondary)', padding: 4, borderRadius: 12 }}>
            <button 
              onClick={() => setFilter('all')}
              style={{
                padding: '8px 16px', borderRadius: 10, border: 'none', fontSize: 13, fontWeight: 700, cursor: 'pointer',
                background: filter === 'all' ? '#fff' : 'transparent',
                color: filter === 'all' ? 'var(--accent)' : 'var(--text-muted)',
                boxShadow: filter === 'all' ? '0 2px 8px rgba(0,0,0,0.05)' : 'none',
                transition: '0.2s'
              }}
            >
              All Notifications
            </button>
            <button 
              onClick={() => setFilter('unread')}
              style={{
                padding: '8px 16px', borderRadius: 10, border: 'none', fontSize: 13, fontWeight: 700, cursor: 'pointer',
                background: filter === 'unread' ? '#fff' : 'transparent',
                color: filter === 'unread' ? 'var(--accent)' : 'var(--text-muted)',
                boxShadow: filter === 'unread' ? '0 2px 8px rgba(0,0,0,0.05)' : 'none',
                transition: '0.2s'
              }}
            >
              Unread {unreadCount > 0 && <span style={{ marginLeft: 4, padding: '1px 6px', background: 'var(--accent)', color: '#fff', borderRadius: 10, fontSize: 10 }}>{unreadCount}</span>}
            </button>
          </div>

          <div style={{ position: 'relative', flex: 1, minWidth: 200 }}>
            <Search size={16} style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', opacity: 0.4 }} />
            <input 
              type="text" 
              placeholder="Search notifications..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              style={{
                width: '100%', padding: '10px 16px 10px 40px', borderRadius: 12, border: '1px solid var(--border)',
                background: 'var(--bg-secondary)', fontSize: 14, color: 'var(--text-primary)', outline: 'none'
              }}
            />
          </div>
        </div>

        {/* List */}
        <div style={{ minHeight: 400 }}>
          <AnimatePresence mode="popLayout">
            {!filteredNotifications.length ? (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                style={{ padding: '80px 20px', textAlign: 'center', color: 'var(--text-muted)' }}
              >
                <div style={{ marginBottom: 16 }}>
                  <Bell size={48} style={{ opacity: 0.1 }} />
                </div>
                <h3 style={{ margin: 0, fontWeight: 700 }}>No notifications found</h3>
                <p style={{ margin: '8px 0 0 0', fontSize: 14 }}>Try adjusting your search or filters.</p>
              </motion.div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                {filteredNotifications.map((n, idx) => (
                  <motion.div
                    key={n._id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.03 }}
                    onClick={() => handleNotificationClick(n)}
                    style={{
                      padding: '20px 24px',
                      borderBottom: '1px solid var(--border)',
                      cursor: 'pointer',
                      display: 'flex',
                      gap: 20,
                      alignItems: 'center',
                      background: n.isRead ? 'transparent' : 'rgba(59, 130, 246, 0.03)',
                      transition: '0.2s',
                      position: 'relative'
                    }}
                    onMouseOver={e => e.currentTarget.style.background = 'rgba(0,0,0,0.01)'}
                    onMouseOut={e => e.currentTarget.style.background = n.isRead ? 'transparent' : 'rgba(59, 130, 246, 0.03)'}
                  >
                    {!n.isRead && (
                      <div style={{ 
                        position: 'absolute', left: 0, top: 0, bottom: 0, width: 4, 
                        background: 'var(--accent)'
                      }} />
                    )}

                    <div style={{
                      width: 44, height: 44, borderRadius: 14, flexShrink: 0,
                      background: n.isRead ? 'var(--bg-secondary)' : '#fff',
                      boxShadow: n.isRead ? 'none' : '0 4px 12px rgba(0,0,0,0.05)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center'
                    }}>
                      {getIcon(n.type)}
                    </div>

                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 4 }}>
                        <h4 style={{ 
                          margin: 0, fontSize: 15, fontWeight: n.isRead ? 600 : 700, 
                          color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' 
                        }}>
                          {n.title}
                        </h4>
                        <span style={{ fontSize: 11, color: 'var(--text-muted)', whiteSpace: 'nowrap', marginLeft: 12 }}>
                          {formatDistanceToNow(new Date(n.createdAt), { addSuffix: true })}
                        </span>
                      </div>
                      <p style={{ 
                        margin: 0, fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.5,
                        display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden'
                      }}>
                        {n.message}
                      </p>
                    </div>

                    <div style={{ opacity: 0.2 }}>
                      <ChevronRight size={20} />
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
};

export default Notifications;
