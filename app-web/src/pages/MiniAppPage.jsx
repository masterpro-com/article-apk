import React, { useEffect, useState } from 'react';
import { Home, MessageSquare, BookOpen, Wallet, Settings, ExternalLink } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { LoadingState } from '../components/UI';
import { AuthPage } from './AuthPage';
import { DashboardPage } from './DashboardPage';
import { ChatsPage } from './ChatsPage';
import { LearnPage } from './LearnPage';
import { WalletPage } from './WalletPage';
import { ProfilePage } from './ProfilePage';

export function MiniAppPage() {
  const { user, loading, publicConfig } = useAuth();
  const [tab, setTab] = useState('home');

  useEffect(() => {
    const initTg = () => {
      try {
        const tg = window.Telegram?.WebApp;
        if (!tg) return;
        tg.ready();
        tg.expand();
        if (typeof tg.setHeaderColor === 'function') {
          tg.setHeaderColor('#ffffff');
        }
        if (typeof tg.setBackgroundColor === 'function') {
          tg.setBackgroundColor('#f8fafc');
        }
      } catch {
        // ignore outside Telegram
      }
    };

    const scriptId = 'tg-webapp-sdk';
    if (!document.getElementById(scriptId)) {
      const s = document.createElement('script');
      s.id = scriptId;
      s.src = 'https://telegram.org/js/telegram-web-app.js';
      s.async = true;
      s.onload = initTg;
      document.head.appendChild(s);
    } else {
      initTg();
    }
  }, []);

  const openExternal = (url) => {
    try {
      if (window.Telegram?.WebApp?.openLink) {
        window.Telegram.WebApp.openLink(url);
        return;
      }
    } catch {}
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  if (loading) return <LoadingState />;

  if (!user) {
    return (
      <div style={{ minHeight: '100vh', background: 'var(--slate-50)' }}>
        <div
          style={{
            background: '#eff6ff',
            borderBottom: '1px solid #bfdbfe',
            padding: '0.6rem 1rem',
            fontSize: '0.82rem',
            color: '#1e3a8a',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 8,
            flexWrap: 'wrap',
          }}
        >
          <span>Telegram Mini App — Email/Parol bilan kiring yoki brauzerda oching.</span>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            style={{ padding: '0.2rem 0.55rem', fontSize: '0.75rem' }}
            onClick={() => openExternal('https://uzarticle.online/auth')}
          >
            <ExternalLink size={12} /> Brauzer
          </button>
        </div>
        <AuthPage />
      </div>
    );
  }

  const navs = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'learn', label: 'Learn', icon: BookOpen },
    { id: 'chats', label: 'Chats', icon: MessageSquare },
    { id: 'wallet', label: 'Wallet', icon: Wallet },
    { id: 'settings', label: 'Profile', icon: Settings },
  ];

  return (
    <div style={{ minHeight: '100vh', background: 'var(--slate-50)', paddingBottom: 'calc(4.75rem + env(safe-area-inset-bottom))' }}>
      <header
        style={{
          background: 'var(--white)',
          borderBottom: '1px solid var(--slate-200)',
          padding: '0.6rem 1rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          position: 'sticky',
          top: 0,
          zIndex: 20,
        }}
      >
        <div className="flex items-center gap-2">
          {publicConfig.brand_logo_url ? (
            <img src={publicConfig.brand_logo_url} alt="Article" style={{ width: 28, height: 28, borderRadius: 8, objectFit: 'cover' }} />
          ) : (
            <div className="brand-mark" style={{ width: 28, height: 28, fontSize: '0.9rem' }}>A</div>
          )}
          <strong style={{ fontSize: '1rem', color: 'var(--navy-900)' }}>Article</strong>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span className="badge badge-blue">Mini App</span>
        </div>
      </header>

      <main style={{ padding: '0.85rem', maxWidth: 960, margin: '0 auto' }}>
        {tab === 'home' && <DashboardPage />}
        {tab === 'learn' && <LearnPage />}
        {tab === 'chats' && <ChatsPage />}
        {tab === 'wallet' && <WalletPage />}
        {tab === 'settings' && <ProfilePage />}
      </main>

      <nav
        style={{
          position: 'fixed',
          bottom: 0,
          left: 0,
          right: 0,
          background: 'var(--white)',
          borderTop: '1px solid var(--slate-200)',
          display: 'flex',
          justifyContent: 'space-around',
          padding: '0.45rem 0.2rem calc(0.45rem + env(safe-area-inset-bottom))',
          zIndex: 30,
        }}
      >
        {navs.map((n) => {
          const Icon = n.icon;
          const active = tab === n.id;
          return (
            <button
              key={n.id}
              type="button"
              onClick={() => setTab(n.id)}
              style={{
                background: 'none',
                border: 'none',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 2,
                fontSize: '0.72rem',
                fontWeight: active ? 700 : 500,
                color: active ? 'var(--blue-600)' : 'var(--slate-500)',
                cursor: 'pointer',
                padding: '0.2rem 0.5rem',
              }}
            >
              <Icon size={18} />
              <span>{n.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
