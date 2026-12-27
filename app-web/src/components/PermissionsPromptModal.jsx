import React, { useEffect, useState } from 'react';
import { Bell, Mic, ShieldCheck, X } from 'lucide-react';

const STORAGE_KEY = 'article_perms_prompted_v1';

async function checkPendingPermissions() {
  const pending = [];

  // 1. Notifications
  if (typeof window !== 'undefined' && 'Notification' in window && window.Notification.permission === 'default') {
    pending.push('notifications');
  }

  // 2. Microphone (only prompt if Permissions API reports 'prompt' or unknown)
  if (typeof navigator !== 'undefined' && navigator.mediaDevices?.getUserMedia) {
    try {
      if (navigator.permissions?.query) {
        const st = await navigator.permissions.query({ name: 'microphone' });
        if (st.state === 'prompt') pending.push('microphone');
      } else {
        pending.push('microphone');
      }
    } catch {
      // ignore unsupported permission name on older browsers
    }
  }

  return pending;
}

export function PermissionsPromptModal() {
  const [queue, setQueue] = useState([]);
  const [index, setIndex] = useState(0);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    try {
      if (localStorage.getItem(STORAGE_KEY) === '1') return;
    } catch {
      return;
    }
    const timer = setTimeout(() => {
      checkPendingPermissions().then((list) => {
        if (list.length > 0) setQueue(list);
        else {
          try { localStorage.setItem(STORAGE_KEY, '1'); } catch {}
        }
      });
    }, 1200);
    return () => clearTimeout(timer);
  }, []);

  if (!queue.length || index >= queue.length) return null;

  const current = queue[index];

  const finishOrNext = () => {
    if (index + 1 >= queue.length) {
      try { localStorage.setItem(STORAGE_KEY, '1'); } catch {}
      setQueue([]);
    } else {
      setIndex((i) => i + 1);
    }
  };

  const skipAll = () => {
    try { localStorage.setItem(STORAGE_KEY, '1'); } catch {}
    setQueue([]);
  };

  const allowCurrent = async () => {
    setBusy(true);
    try {
      if (current === 'notifications' && 'Notification' in window) {
        await window.Notification.requestPermission();
      } else if (current === 'microphone' && navigator.mediaDevices?.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        stream.getTracks().forEach((t) => t.stop());
      }
    } catch {
      // User dismissed or declined; continue calmly without error spam
    } finally {
      setBusy(false);
      finishOrNext();
    }
  };

  const isNotif = current === 'notifications';
  const Icon = isNotif ? Bell : Mic;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 120,
        background: 'rgba(2, 8, 20, 0.65)',
        backdropFilter: 'blur(5px)',
        display: 'grid',
        placeItems: 'center',
        padding: '1rem',
      }}
    >
      <div className="card" style={{ width: '100%', maxWidth: 400, padding: '1.35rem', borderRadius: 18, textAlign: 'center', position: 'relative' }}>
        <button
          type="button"
          onClick={skipAll}
          aria-label="Close"
          style={{ position: 'absolute', top: 12, right: 12, background: 'none', border: 'none', color: 'inherit', opacity: 0.55, cursor: 'pointer' }}
        >
          <X size={18} />
        </button>

        <div
          style={{
            width: 58,
            height: 58,
            borderRadius: '50%',
            background: 'rgba(14,165,233,0.14)',
            color: '#0284C7',
            display: 'grid',
            placeItems: 'center',
            margin: '0 auto 0.85rem',
          }}
        >
          <Icon size={28} />
        </div>

        <div className="text-muted" style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 4 }}>
          Step {index + 1} of {queue.length}
        </div>
        <h3 style={{ margin: '0 0 0.45rem', fontSize: '1.12rem', fontWeight: 800 }}>
          {isNotif ? 'Enable Notifications?' : 'Enable Microphone?'}
        </h3>
        <p className="text-muted" style={{ margin: '0 0 1.1rem', fontSize: '0.88rem', lineHeight: 1.45 }}>
          {isNotif
            ? 'Get notified about replies, lesson updates, and announcements. You can change or skip this anytime.'
            : 'Used only when you start Speaking Practice or voice tests. Optional — you can enable it later.'}
        </p>

        <div style={{ display: 'flex', gap: 8, justifyContent: 'center' }}>
          <button type="button" className="btn btn-outline" onClick={finishOrNext} disabled={busy} style={{ flex: 1 }}>
            Not now
          </button>
          <button type="button" className="btn btn-primary" onClick={allowCurrent} disabled={busy} style={{ flex: 1 }}>
            <ShieldCheck size={15} /> {busy ? 'Requesting...' : 'Allow'}
          </button>
        </div>
      </div>
    </div>
  );
}
