import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, CheckCheck } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { timeAgo } from '../pages/MediaPage';

export function MediaNotificationsBell() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [unread, setUnread] = useState(0);

  const loadNotifs = useCallback(async () => {
    if (!user) return;
    try {
      const res = await apiRequest('/media/notifications');
      setItems(res?.notifications || []);
      setUnread(Number(res?.unread_count || 0));
    } catch {
      // silent
    }
  }, [user]);

  useEffect(() => {
    loadNotifs();
  }, [loadNotifs]);

  useEffect(() => {
    if (!open) return;
    const close = () => setOpen(false);
    window.addEventListener('click', close);
    return () => window.removeEventListener('click', close);
  }, [open]);

  if (!user) return null;

  const markAllRead = async () => {
    try {
      await apiRequest('/media/notifications/read', { method: 'POST', body: {} });
      setUnread(0);
      setItems((prev) => prev.map((n) => ({ ...n, is_read: 1 })));
    } catch {}
  };

  const openItem = async (n) => {
    if (!Number(n.is_read)) {
      apiRequest('/media/notifications/read', { method: 'POST', body: { id: n.id } }).catch(() => {});
      setUnread((u) => Math.max(0, u - 1));
      setItems((prev) => prev.map((x) => (x.id === n.id ? { ...x, is_read: 1 } : x)));
    }
    setOpen(false);
    if (n.media_id) navigate(`/media/${n.media_id}`);
  };

  return (
    <div style={{ position: 'relative' }} onClick={(e) => e.stopPropagation()}>
      <button
        type="button"
        className="btn btn-outline"
        onClick={() => { setOpen((o) => !o); if (!open) loadNotifs(); }}
        aria-label="Media notifications"
        style={{ position: 'relative', padding: '0.45rem 0.6rem', display: 'grid', placeItems: 'center' }}
      >
        <Bell size={16} />
        {unread > 0 && (
          <span
            style={{
              position: 'absolute',
              top: -5,
              right: -5,
              minWidth: 17,
              height: 17,
              borderRadius: 999,
              background: '#EF4444',
              color: '#fff',
              fontSize: 10,
              fontWeight: 800,
              display: 'grid',
              placeItems: 'center',
              padding: '0 4px',
            }}
          >
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>

      {open && (
        <div
          className="card"
          style={{
            position: 'absolute',
            right: 0,
            top: 'calc(100% + 8px)',
            width: 300,
            maxWidth: '88vw',
            maxHeight: 360,
            overflowY: 'auto',
            zIndex: 60,
            padding: '0.7rem',
            borderRadius: 14,
            boxShadow: '0 16px 38px rgba(2, 8, 20, 0.28)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8, paddingBottom: 6, borderBottom: '1px solid rgba(148,163,184,0.22)' }}>
            <strong style={{ fontSize: '0.88rem' }}>Notifications</strong>
            {unread > 0 && (
              <button
                type="button"
                onClick={markAllRead}
                style={{ background: 'none', border: 'none', color: '#0284C7', fontSize: '0.76rem', fontWeight: 700, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4 }}
              >
                <CheckCheck size={13} /> Mark read
              </button>
            )}
          </div>

          {items.length === 0 ? (
            <div className="text-muted" style={{ fontSize: '0.82rem', textAlign: 'center', padding: '1rem 0' }}>
              No notifications yet.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {items.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => openItem(n)}
                  style={{
                    textAlign: 'left',
                    border: '1px solid rgba(148,163,184,0.18)',
                    borderRadius: 10,
                    padding: '0.55rem 0.65rem',
                    background: Number(n.is_read) ? 'transparent' : 'rgba(14,165,233,0.1)',
                    color: 'inherit',
                    cursor: n.media_id ? 'pointer' : 'default',
                  }}
                >
                  <div style={{ fontWeight: 700, fontSize: '0.8rem' }}>{n.title}</div>
                  <div className="text-muted" style={{ fontSize: '0.75rem', marginTop: 2, lineHeight: 1.35 }}>{n.message}</div>
                  <div className="text-muted" style={{ fontSize: '0.68rem', marginTop: 3 }}>{timeAgo(n.created_at)}</div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
