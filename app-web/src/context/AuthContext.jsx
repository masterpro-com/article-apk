import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import { apiRequest, setCsrfToken, detectTvMode, broadcastAuthChange } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUserRaw] = useState(null);
  const authVersionRef = useRef(0);
  const setUser = useCallback((nextUser) => {
    authVersionRef.current += 1;
    setUserRaw(nextUser);
  }, []);
  const [loading, setLoading] = useState(true);
  const [publicConfig, setPublicConfig] = useState({
    google_client_id: '',
    telegram_bot_username: '',
    telegram_oidc_enabled: true,
    brand_logo_url: '',
    ai_logo_url: '',
  });
  const [uiLang, setUiLang] = useState(() => localStorage.getItem('article_ui_lang') || 'uz');
  const [isTvMode, setIsTvMode] = useState(() => detectTvMode());

  const refreshUser = useCallback(async () => {
    const reqVersion = authVersionRef.current;
    try {
      const health = await apiRequest('/health');
      if (health.csrf_token) setCsrfToken(health.csrf_token);
      if (health.tv_mode) setIsTvMode(true);
      setPublicConfig({
        google_client_id: health.google_client_id || '',
        telegram_bot_username: health.telegram_bot_username || '',
        telegram_oidc_enabled: health.telegram_oidc_enabled !== false,
        brand_logo_url: health.brand_logo_url || '',
        ai_logo_url: health.ai_logo_url || '',
      });
      const me = await apiRequest('/auth/me');
      if (reqVersion !== authVersionRef.current) return;
      setUserRaw(me.user);
      if (me.user?.ui_language) {
        setUiLang(me.user.ui_language);
      }
    } catch {
      if (reqVersion !== authVersionRef.current) return;
      setUserRaw(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  // Parallel cross-tab auth sync (login, logout, account switch, session revoke)
  useEffect(() => {
    let ch = null;
    const syncNow = () => {
      refreshUser();
    };
    try {
      if ('BroadcastChannel' in window) {
        ch = new BroadcastChannel('article_auth');
        ch.onmessage = (ev) => {
          if (ev?.data?.type === 'AUTH_CHANGED') {
            syncNow();
          }
        };
      }
    } catch {}

    const onStorage = (e) => {
      if (e.key === 'article_auth_sync') {
        syncNow();
      }
    };
    let visTimer = null;
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        clearTimeout(visTimer);
        visTimer = setTimeout(syncNow, 900);
      }
    };
    const onRevoked = () => {
      setCsrfToken('');
      setUser(null);
      broadcastAuthChange('revoked');
    };

    window.addEventListener('storage', onStorage);
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('article:session-revoked', onRevoked);
    return () => {
      clearTimeout(visTimer);
      if (ch) {
        try { ch.close(); } catch {}
      }
      window.removeEventListener('storage', onStorage);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('article:session-revoked', onRevoked);
    };
  }, [refreshUser]);

  // Capture ?ref=CODE from r.uzarticle.online and auto-claim +10 Coins welcome gift via Article Notification
  useEffect(() => {
    try {
      const sp = new URLSearchParams(window.location.search);
      const refParam = (sp.get('ref') || '').trim().replace(/^@+/, '').toLowerCase();
      if (refParam && /^[a-z0-9_.-]{2,32}$/.test(refParam)) {
        localStorage.setItem('article_ref_code', refParam);
      }
    } catch {}
  }, []);

  useEffect(() => {
    if (!user || isTvMode) return;
    let refCode = '';
    try {
      refCode = (localStorage.getItem('article_ref_code') || '').trim();
    } catch {}
    if (!refCode) return;
    (async () => {
      try {
        const res = await apiRequest('/wallet/referral-welcome', {
          method: 'POST',
          body: { ref_code: refCode },
        });
        try { localStorage.removeItem('article_ref_code'); } catch {}
        if (res?.awarded) {
          refreshUser();
        }
      } catch {
        // Retry next load if transient network error
      }
    })();
  }, [user?.id, isTvMode, refreshUser]);

  const changeLanguage = async (lang) => {
    setUiLang(lang);
    localStorage.setItem('article_ui_lang', lang);
    if (user && !isTvMode) {
      try {
        const res = await apiRequest('/profile', { method: 'PATCH', body: { ui_language: lang } });
        setUser(res.user);
      } catch {
        // Ignore if offline or read-only
      }
    }
  };

  const logout = async () => {
    try {
      await apiRequest('/auth/logout', { method: 'POST' });
    } finally {
      setCsrfToken('');
      setUser(null);
      broadcastAuthChange('logout');
    }
  };

  return (
    <AuthContext.Provider value={{ user, setUser, loading, publicConfig, uiLang, changeLanguage, isTvMode, refreshUser, logout, broadcastAuthChange }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
