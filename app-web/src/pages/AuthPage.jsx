import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock, Mail, User as UserIcon, HelpCircle, AlertCircle, CheckCircle2, ArrowLeft, KeyRound } from 'lucide-react';
import { apiRequest, setCsrfToken } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useT } from '../i18n/translations';

// Keep false until Brevo/Resend is connected; flip to true to enable 6-digit email OTP.
const EMAIL_OTP_ENABLED = false;

export function AuthPage() {
  const [mode, setMode] = useState(() => {
    try {
      const m = new URLSearchParams(window.location.search).get('mode');
      if (m === 'register') return 'register';
      if (EMAIL_OTP_ENABLED && (m === 'reset' || m === 'verify')) return m;
      return 'login';
    } catch {
      return 'login';
    }
  });
  const [form, setForm] = useState({
    display_name: '',
    username: '',
    email: '',
    password: '',
    identifier: '',
    code: '',
    new_password: '',
  });
  const [resetSent, setResetSent] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [busy, setBusy] = useState(false);
  const [authError, setAuthError] = useState('');
  const [authInfo, setAuthInfo] = useState('');
  const [googleFailed, setGoogleFailed] = useState(false);
  const { user, loading: authLoading, setUser, publicConfig, uiLang, changeLanguage, broadcastAuthChange } = useAuth();
  const { addToast } = useToast();
  const t = useT(uiLang);
  const navigate = useNavigate();

  const getNextPath = () => {
    try {
      const p = new URLSearchParams(window.location.search).get('next') || '';
      if (!p || !p.startsWith('/') || p.startsWith('//') || p.startsWith('/auth')) {
        return '/dashboard';
      }
      return p;
    } catch {
      return '/dashboard';
    }
  };

  const nextPath = getNextPath();
  const telegramStartUrl = nextPath !== '/dashboard'
    ? `/api/auth/telegram/start?next=${encodeURIComponent(nextPath)}`
    : '/api/auth/telegram/start';

  const googleBtnRef = useRef(null);

  // Auto-redirect straight to dashboard whenever authenticated (Google, Telegram, Email, or another tab)
  useEffect(() => {
    if (!authLoading && user) {
      navigate(getNextPath(), { replace: true });
    }
  }, [authLoading, user, navigate]);

  // Resend countdown timer
  useEffect(() => {
    if (cooldown <= 0) return;
    const id = setTimeout(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearTimeout(id);
  }, [cooldown]);

  // Initialize Google Identity Services button if configured
  useEffect(() => {
    if ((typeof window !== 'undefined' && window.ArticleApp) || !publicConfig.google_client_id || (mode !== 'login' && mode !== 'register')) return;
    setGoogleFailed(false);
    let tries = 0;
    let cancelled = false;

    const initGoogle = () => {
      if (cancelled || !window.google?.accounts?.id || !googleBtnRef.current) return false;
      try {
        window.google.accounts.id.initialize({
          client_id: publicConfig.google_client_id,
          callback: async (response) => {
            if (!response?.credential) {
              setAuthError('Google did not return a login credential. Please try again or use Email.');
              return;
            }
            setAuthError('');
            setAuthInfo('');
            setBusy(true);
            try {
              const data = await apiRequest('/auth/google', {
                method: 'POST',
                body: { id_token: response.credential, ui_language: uiLang },
              });
              if (data.csrf_token) setCsrfToken(data.csrf_token);
              setUser(data.user);
              broadcastAuthChange?.('login');
              addToast('Signed in with Google!', 'success');
              navigate(getNextPath(), { replace: true });
            } catch (err) {
              const msg = err.message || 'Google sign-in failed.';
              setAuthError(msg);
              addToast(msg, 'error');
            } finally {
              setBusy(false);
            }
          },
        });
        googleBtnRef.current.innerHTML = '';
        window.google.accounts.id.renderButton(googleBtnRef.current, {
          theme: 'outline',
          size: 'large',
          shape: 'pill',
          width: 280,
        });
        return true;
      } catch {
        setGoogleFailed(true);
        return true;
      }
    };

    if (!initGoogle()) {
      const timer = setInterval(() => {
        tries += 1;
        if (initGoogle()) {
          clearInterval(timer);
        } else if (tries > 20) {
          clearInterval(timer);
          if (!cancelled) setGoogleFailed(true);
        }
      }, 250);
      return () => {
        cancelled = true;
        clearInterval(timer);
      };
    }
    return () => {
      cancelled = true;
    };
  }, [publicConfig.google_client_id, mode, uiLang, setUser, broadcastAuthChange, addToast, navigate]);

  // Show Telegram OAuth 2.0 callback error if any
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const tgErr = params.get('tg_error');
    if (tgErr) {
      setAuthError(tgErr);
      addToast(tgErr, 'error');
      params.delete('tg_error');
      const next = params.toString();
      window.history.replaceState({}, '', window.location.pathname + (next ? '?' + next : ''));
    }
  }, [addToast]);

  const sendVerificationCode = async (email, purpose = 'verify_email') => {
    setAuthError('');
    setAuthInfo('');
    const cleanEmail = (email || '').trim().toLowerCase();
    if (!cleanEmail) {
      setAuthError('Please enter your email address.');
      return false;
    }
    try {
      const res = await apiRequest('/auth/email/send-code', {
        method: 'POST',
        body: { email: cleanEmail, purpose },
      });
      if (res.sent) {
        setAuthInfo(`A 6-digit code was sent from ${res.from || 'verify@uzarticle.online'} to ${cleanEmail}.`);
        setCooldown(60);
        return true;
      }
      if (res.not_configured) {
        setAuthInfo('Email sending is not activated yet on this server. You can skip verification for now and continue to Article.');
      } else {
        setAuthError(res.message || 'Could not send verification code.');
      }
      return false;
    } catch (err) {
      setAuthError(err.message || 'Could not send verification code.');
      return false;
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setAuthError('');
    setAuthInfo('');
    setBusy(true);
    try {
      if (mode === 'login') {
        const data = await apiRequest('/auth/login', {
          method: 'POST',
          body: { identifier: form.identifier.trim(), password: form.password },
        });
        if (data.csrf_token) setCsrfToken(data.csrf_token);
        setUser(data.user);
        addToast('Welcome back!', 'success');
        navigate(getNextPath(), { replace: true });
      } else if (mode === 'register') {
        const cleanEmail = form.email.trim().toLowerCase();
        const data = await apiRequest('/auth/register', {
          method: 'POST',
          body: {
            display_name: form.display_name.trim(),
            username: form.username.trim().toLowerCase(),
            email: cleanEmail,
            password: form.password,
            ui_language: uiLang,
          },
        });
        if (data.csrf_token) setCsrfToken(data.csrf_token);
        setUser(data.user);
        setForm((prev) => ({ ...prev, email: cleanEmail, code: '' }));
        addToast('Account created!', 'success');
        if (EMAIL_OTP_ENABLED) {
          setMode('verify');
          await sendVerificationCode(cleanEmail, 'verify_email');
        } else {
          navigate(getNextPath(), { replace: true });
        }
      } else if (mode === 'verify') {
        const data = await apiRequest('/auth/email/verify-code', {
          method: 'POST',
          body: { email: form.email.trim().toLowerCase(), code: form.code.trim() },
        });
        if (data.csrf_token) setCsrfToken(data.csrf_token);
        setUser(data.user);
        addToast('Email verified!', 'success');
        navigate(getNextPath(), { replace: true });
      } else if (mode === 'reset') {
        if (!resetSent) {
          const ok = await sendVerificationCode(form.email, 'reset_password');
          if (ok) setResetSent(true);
        } else {
          const data = await apiRequest('/auth/password/reset', {
            method: 'POST',
            body: {
              email: form.email.trim().toLowerCase(),
              code: form.code.trim(),
              new_password: form.new_password,
            },
          });
          if (data.csrf_token) setCsrfToken(data.csrf_token);
          setUser(data.user);
          addToast('Password reset successful!', 'success');
          navigate(getNextPath(), { replace: true });
        }
      }
    } catch (err) {
      const msg = err.message || 'Authentication failed.';
      setAuthError(msg);
      addToast(msg, 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: '1.5rem', background: 'var(--slate-50)' }}>
      <div className="card" style={{ width: '100%', maxWidth: 420, padding: '2rem' }}>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            {publicConfig.brand_logo_url ? (
              <img src={publicConfig.brand_logo_url} alt="Article" style={{ width: 36, height: 36, borderRadius: 10, objectFit: 'cover' }} />
            ) : (
              <div className="brand-mark">A</div>
            )}
            <strong>Article</strong>
          </div>
          <select className="select" style={{ width: 'auto', padding: '0.35rem 0.6rem' }} value={uiLang} onChange={(e) => changeLanguage(e.target.value)}>
            <option value="uz">O‘zbekcha</option>
            <option value="en">English</option>
          </select>
        </div>

        {(mode === 'login' || mode === 'register') && (
          <div className="flex gap-2 mb-4">
            <button
              type="button"
              className={`btn btn-sm ${mode === 'login' ? 'btn-primary' : 'btn-outline'}`}
              style={{ flex: 1 }}
              onClick={() => { setMode('login'); setAuthError(''); setAuthInfo(''); }}
            >
              {t.login}
            </button>
            <button
              type="button"
              className={`btn btn-sm ${mode === 'register' ? 'btn-primary' : 'btn-outline'}`}
              style={{ flex: 1 }}
              onClick={() => { setMode('register'); setAuthError(''); setAuthInfo(''); }}
            >
              {t.register}
            </button>
          </div>
        )}

        {mode === 'verify' && (
          <div style={{ marginBottom: '1rem' }}>
            <div className="flex items-center gap-2 mb-1">
              <CheckCircle2 size={18} color="#2563EB" />
              <strong style={{ fontSize: '1.05rem' }}>Verify your email</strong>
            </div>
            <p className="text-muted" style={{ fontSize: '0.84rem', margin: 0 }}>
              Enter the 6-digit code sent from <strong>verify@uzarticle.online</strong> to <strong>{form.email || 'your email'}</strong>.
            </p>
          </div>
        )}

        {mode === 'reset' && (
          <div style={{ marginBottom: '1rem' }}>
            <button
              type="button"
              onClick={() => { setMode('login'); setResetSent(false); setAuthError(''); setAuthInfo(''); }}
              style={{ background: 'none', border: 'none', color: 'var(--blue-600)', fontSize: '0.82rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4, padding: 0, marginBottom: '0.55rem' }}
            >
              <ArrowLeft size={14} /> Back to login
            </button>
            <div className="flex items-center gap-2 mb-1">
              <KeyRound size={18} color="#2563EB" />
              <strong style={{ fontSize: '1.05rem' }}>Reset your password</strong>
            </div>
            <p className="text-muted" style={{ fontSize: '0.84rem', margin: 0 }}>
              {resetSent
                ? 'Check your inbox for a 6-digit code from verify@uzarticle.online.'
                : 'Enter your account email and we will send you a 6-digit reset code.'}
            </p>
          </div>
        )}

        {authError && (
          <div
            role="alert"
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: '0.5rem',
              background: '#FEF2F2',
              border: '1px solid #FECACA',
              color: '#991B1B',
              padding: '0.65rem 0.8rem',
              borderRadius: 10,
              fontSize: '0.84rem',
              lineHeight: 1.4,
              marginBottom: '0.9rem',
              wordBreak: 'break-word',
            }}
          >
            <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
            <span>{authError}</span>
          </div>
        )}

        {authInfo && (
          <div
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: '0.5rem',
              background: '#EFF6FF',
              border: '1px solid #BFDBFE',
              color: '#1E40AF',
              padding: '0.65rem 0.8rem',
              borderRadius: 10,
              fontSize: '0.84rem',
              lineHeight: 1.4,
              marginBottom: '0.9rem',
            }}
          >
            <Mail size={16} style={{ flexShrink: 0, marginTop: 2 }} />
            <span>{authInfo}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="grid" style={{ gap: '0.85rem' }}>
          {mode === 'register' && (
            <>
              <div>
                <label className="text-sm">Display Name</label>
                <input
                  className="input mt-2"
                  required
                  autoComplete="name"
                  value={form.display_name}
                  onChange={(e) => setForm({ ...form, display_name: e.target.value })}
                  placeholder="Azizbek Karimov"
                />
              </div>
              <div>
                <label className="text-sm">Username</label>
                <div className="flex items-center gap-2 mt-2">
                  <UserIcon size={16} color="#64748B" />
                  <input
                    className="input"
                    required
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    autoComplete="username"
                    value={form.username}
                    onChange={(e) => setForm({ ...form, username: e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '') })}
                    placeholder="azizbek_01"
                  />
                </div>
              </div>
              <div>
                <label className="text-sm">Email</label>
                <div className="flex items-center gap-2 mt-2">
                  <Mail size={16} color="#64748B" />
                  <input
                    className="input"
                    type="email"
                    required
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    autoComplete="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="you@example.com"
                  />
                </div>
              </div>
              <div>
                <label className="text-sm">Password</label>
                <div className="flex items-center gap-2 mt-2">
                  <Lock size={16} color="#64748B" />
                  <input
                    className="input"
                    type="password"
                    required
                    minLength={8}
                    autoComplete="new-password"
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    placeholder="••••••••"
                  />
                </div>
              </div>
            </>
          )}

          {mode === 'login' && (
            <>
              <div>
                <label className="text-sm">Email or Username</label>
                <input
                  className="input mt-2"
                  required
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  autoComplete="username"
                  value={form.identifier}
                  onChange={(e) => setForm({ ...form, identifier: e.target.value })}
                  placeholder="you@example.com"
                />
              </div>
              <div>
                <label className="text-sm">Password</label>
                <div className="flex items-center gap-2 mt-2">
                  <Lock size={16} color="#64748B" />
                  <input
                    className="input"
                    type="password"
                    required
                    autoComplete="current-password"
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    placeholder="••••••••"
                  />
                </div>
              </div>
            </>
          )}

          {mode === 'verify' && (
            <>
              <div>
                <label className="text-sm">6-digit verification code</label>
                <input
                  className="input mt-2"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  value={form.code}
                  onChange={(e) => setForm({ ...form, code: e.target.value.replace(/\D/g, '').slice(0, 6) })}
                  placeholder="123456"
                  style={{ letterSpacing: '0.35em', fontSize: '1.25rem', textAlign: 'center', fontWeight: 700 }}
                />
              </div>
            </>
          )}

          {mode === 'reset' && (
            <>
              <div>
                <label className="text-sm">Email</label>
                <div className="flex items-center gap-2 mt-2">
                  <Mail size={16} color="#64748B" />
                  <input
                    className="input"
                    type="email"
                    required
                    disabled={resetSent}
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    autoComplete="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="you@example.com"
                  />
                </div>
              </div>
              {resetSent && (
                <>
                  <div>
                    <label className="text-sm">6-digit reset code</label>
                    <input
                      className="input mt-2"
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      required
                      value={form.code}
                      onChange={(e) => setForm({ ...form, code: e.target.value.replace(/\D/g, '').slice(0, 6) })}
                      placeholder="123456"
                      style={{ letterSpacing: '0.35em', fontSize: '1.25rem', textAlign: 'center', fontWeight: 700 }}
                    />
                  </div>
                  <div>
                    <label className="text-sm">New password (min 8 characters)</label>
                    <div className="flex items-center gap-2 mt-2">
                      <Lock size={16} color="#64748B" />
                      <input
                        className="input"
                        type="password"
                        required
                        minLength={8}
                        autoComplete="new-password"
                        value={form.new_password}
                        onChange={(e) => setForm({ ...form, new_password: e.target.value })}
                        placeholder="••••••••"
                      />
                    </div>
                  </div>
                </>
              )}
            </>
          )}

          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy
              ? 'Please wait...'
              : mode === 'login'
                ? t.login
                : mode === 'register'
                  ? t.register
                  : mode === 'verify'
                    ? 'Verify Email'
                    : resetSent
                      ? 'Reset Password'
                      : 'Send Reset Code'}
          </button>
        </form>

        {mode === 'verify' && (
          <div className="flex items-center justify-between mt-3" style={{ fontSize: '0.84rem' }}>
            <button
              type="button"
              disabled={cooldown > 0 || busy}
              onClick={() => sendVerificationCode(form.email, 'verify_email')}
              style={{ background: 'none', border: 'none', color: cooldown > 0 ? '#94A3B8' : 'var(--blue-600)', cursor: cooldown > 0 ? 'default' : 'pointer', padding: 0 }}
            >
              {cooldown > 0 ? `Resend code (${cooldown}s)` : 'Resend code'}
            </button>
            <button
              type="button"
              onClick={() => navigate(getNextPath())}
              style={{ background: 'none', border: 'none', color: '#64748B', cursor: 'pointer', padding: 0 }}
            >
              Skip for now →
            </button>
          </div>
        )}

        {mode === 'reset' && resetSent && (
          <div className="flex items-center justify-between mt-3" style={{ fontSize: '0.84rem' }}>
            <button
              type="button"
              disabled={cooldown > 0 || busy}
              onClick={() => sendVerificationCode(form.email, 'reset_password')}
              style={{ background: 'none', border: 'none', color: cooldown > 0 ? '#94A3B8' : 'var(--blue-600)', cursor: cooldown > 0 ? 'default' : 'pointer', padding: 0 }}
            >
              {cooldown > 0 ? `Resend code (${cooldown}s)` : 'Resend code'}
            </button>
            <button
              type="button"
              onClick={() => { setResetSent(false); setForm((p) => ({ ...p, code: '' })); }}
              style={{ background: 'none', border: 'none', color: '#64748B', cursor: 'pointer', padding: 0 }}
            >
              Change email
            </button>
          </div>
        )}

        {mode === 'login' && (
          <div className="mt-3">
            <button
              type="button"
              onClick={() => {
                if (EMAIL_OTP_ENABLED) {
                  setMode('reset');
                  setResetSent(false);
                  setAuthError('');
                  setAuthInfo('');
                } else {
                  setAuthInfo(t.forgotPasswordNote || 'Please contact support@uzarticle.online or help@uzarticle.online to reset your password.');
                }
              }}
              style={{ background: 'none', border: 'none', color: 'var(--blue-600)', fontSize: '0.84rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4, padding: 0 }}
            >
              <HelpCircle size={14} /> {uiLang === 'uz' ? 'Parolni unutdingizmi?' : 'Forgot password?'}
            </button>
          </div>
        )}

        {(mode === 'login' || mode === 'register') && (publicConfig.google_client_id || publicConfig.telegram_oidc_enabled || publicConfig.telegram_bot_username) && (
          <div style={{ marginTop: '1.35rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem' }}>
              <div style={{ flex: 1, height: 1, background: 'var(--slate-200)' }} />
              <span className="text-muted" style={{ fontSize: '0.76rem', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                {uiLang === 'uz' ? 'Yoki tezkor kirish' : 'Or continue with'}
              </span>
              <div style={{ flex: 1, height: 1, background: 'var(--slate-200)' }} />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.75rem' }}>
              {!(typeof window !== "undefined" && window.ArticleApp) && publicConfig.google_client_id && (
                <>
                  <div className="social-pill" ref={googleBtnRef} />
                  {googleFailed && (
                    <span className="text-muted" style={{ fontSize: '0.78rem', textAlign: 'center' }}>
                      Google Sign-In could not load in this browser. Open in Safari/Chrome or use Email login above.
                    </span>
                  )}
                </>
              )}
              {(publicConfig.telegram_oidc_enabled || publicConfig.telegram_bot_username) && (
                <a
                  href={telegramStartUrl}
                  className="social-pill tg-pill"
                  style={{
                    width: '100%',
                    maxWidth: 280,
                    gap: '0.55rem',
                    fontWeight: 600,
                    fontSize: '0.92rem',
                    color: '#0369A1',
                    textDecoration: 'none',
                  }}
                >
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="#0284C7" aria-hidden="true">
                    <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm4.64 6.8c-.15 1.58-.8 5.42-1.13 7.19-.14.75-.42 1-.68 1.03-.58.05-1.02-.38-1.58-.75-.88-.58-1.38-.94-2.23-1.5-.99-.65-.35-1.01.22-1.59.15-.15 2.71-2.48 2.76-2.69.01-.03.01-.14-.07-.2-.08-.06-.19-.04-.27-.02-.12.02-1.96 1.25-5.54 3.69-.52.36-1 .53-1.42.52-.47-.01-1.37-.26-2.03-.48-.82-.27-1.47-.42-1.42-.88.03-.24.35-.49.96-.75 3.78-1.65 6.31-2.74 7.58-3.27 3.61-1.51 4.35-1.77 4.84-1.78.11 0 .35.03.5.16.13.1.17.24.18.34.02.07.03.24.01.38z" />
                  </svg>
                  <span>Continue with Telegram</span>
                </a>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
