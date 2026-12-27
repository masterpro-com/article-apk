import React, { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { ShieldCheck, ArrowLeftRight, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';

function getAppLogoUrl(redirectUri) {
  try {
    if (!redirectUri) return '';
    const u = new URL(redirectUri);
    return `${u.origin}/favicon.png`;
  } catch {
    return '';
  }
}

export function OAuthAuthorizePage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();

  const clientId = params.get('client_id') || '';
  const redirectUri = params.get('redirect_uri') || '';
  const state = params.get('state') || '';
  const responseType = params.get('response_type') || 'token';

  const [appInfo, setAppInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [appLogoErr, setAppLogoErr] = useState(false);
  const [mainLogoErr, setMainLogoErr] = useState(false);

  const appLogoUrl = getAppLogoUrl(appInfo?.redirect_uri || redirectUri);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      const next = encodeURIComponent(window.location.pathname + window.location.search);
      navigate(`/auth?next=${next}`, { replace: true });
      return;
    }
    if (!clientId || !redirectUri) {
      setError('Missing client_id or redirect_uri.');
      setLoading(false);
      return;
    }
    apiRequest(`/oauth/app-info?client_id=${encodeURIComponent(clientId)}&redirect_uri=${encodeURIComponent(redirectUri)}`)
      .then((res) => setAppInfo(res))
      .catch((err) => setError(err.message || 'This application is not authorized.'))
      .finally(() => setLoading(false));
  }, [authLoading, user, clientId, redirectUri, navigate]);

  const handleAllow = async () => {
    setSubmitting(true);
    setError('');
    try {
      const res = await apiRequest('/oauth/authorize', {
        method: 'POST',
        body: {
          client_id: clientId,
          redirect_uri: redirectUri,
          state,
          response_type: responseType,
        },
      });
      if (res.redirect_url) {
        window.location.href = res.redirect_url;
      }
    } catch (err) {
      setError(err.message || 'Authorization failed.');
      setSubmitting(false);
    }
  };

  const handleCancel = () => {
    if (redirectUri) {
      const sep = redirectUri.includes('?') ? '&' : '?';
      window.location.href = `${redirectUri}${sep}error=access_denied`;
    } else {
      navigate('/dashboard');
    }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: '1.25rem', background: 'var(--slate-50, #f8fafc)' }}>
      <div className="card" style={{ width: '100%', maxWidth: 440, padding: '1.75rem', textAlign: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.75rem', marginBottom: '1rem' }}>
          {!mainLogoErr ? (
            <img
              src="/favicon.png"
              alt="Article"
              onError={() => setMainLogoErr(true)}
              style={{ width: 52, height: 52, borderRadius: 15, objectFit: 'cover', boxShadow: '0 6px 16px rgba(37, 99, 235, 0.2)' }}
            />
          ) : (
            <div style={{ width: 52, height: 52, borderRadius: 15, background: '#2563EB', color: '#fff', display: 'grid', placeItems: 'center', fontWeight: 900, fontSize: '1.2rem' }}>
              A
            </div>
          )}
          <ArrowLeftRight size={20} color="#64748B" />
          {appLogoUrl && !appLogoErr ? (
            <img
              src={appLogoUrl}
              alt={appInfo?.name || 'App'}
              onError={() => setAppLogoErr(true)}
              style={{ width: 52, height: 52, borderRadius: 15, objectFit: 'cover', boxShadow: '0 6px 16px rgba(16, 185, 129, 0.25)' }}
            />
          ) : (
            <div style={{ width: 52, height: 52, borderRadius: 15, background: '#10B981', color: '#fff', display: 'grid', placeItems: 'center' }}>
              <ShieldCheck size={24} />
            </div>
          )}
        </div>

        {loading || authLoading ? (
          <div style={{ padding: '1.25rem 0', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
            <Loader2 size={18} className="spin" /> Loading authorization...
          </div>
        ) : error ? (
          <div style={{ padding: '0.75rem', borderRadius: 12, background: '#fef2f2', color: '#991b1b', fontSize: '0.9rem' }}>
            <AlertCircle size={18} style={{ marginBottom: 4 }} />
            <div>{error}</div>
          </div>
        ) : (
          <>
            <h2 style={{ margin: '0 0 0.35rem', fontSize: '1.25rem' }}>
              Continue to {appInfo?.name}
            </h2>
            <p className="text-muted" style={{ fontSize: '0.88rem', margin: '0 0 1.1rem' }}>
              Signed in as <strong>{user?.display_name || user?.username}</strong> (@{user?.username})
            </p>

            <div style={{ textAlign: 'left', background: 'var(--slate-50, #f8fafc)', border: '1px solid var(--slate-200, #e2e8f0)', borderRadius: 14, padding: '0.85rem 1rem', marginBottom: '1.25rem', fontSize: '0.86rem' }}>
              <div style={{ fontWeight: 700, marginBottom: '0.45rem' }}>{appInfo?.name} will be able to:</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#166534', marginBottom: 4 }}>
                <CheckCircle2 size={14} /> See your display name and @username
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#166534' }}>
                <CheckCircle2 size={14} /> See your profile avatar
              </div>
            </div>

            <div style={{ display: 'grid', gap: '0.55rem' }}>
              <button className="btn btn-primary" onClick={handleAllow} disabled={submitting}>
                {submitting ? 'Authorizing...' : `Allow & Continue to ${appInfo?.name}`}
              </button>
              <button className="btn btn-outline" onClick={handleCancel} disabled={submitting}>
                Cancel
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
