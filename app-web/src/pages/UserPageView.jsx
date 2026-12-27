import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, Flag, Crown } from 'lucide-react';
import { apiRequest } from '../api/client';
import { LoadingState } from '../components/UI';

export function UserPageView() {
  const { username = '' } = useParams();
  const navigate = useNavigate();
  const cleanUser = username.replace(/^@/, '').toLowerCase();
  const [state, setState] = useState({ loading: true, data: null, error: '' });

  useEffect(() => {
    setState({ loading: true, data: null, error: '' });
    apiRequest(`/userpage/${encodeURIComponent(cleanUser)}`)
      .then((res) => setState({ loading: false, data: res, error: '' }))
      .catch((err) => setState({ loading: false, data: null, error: err.message || 'Page not found' }));
  }, [cleanUser]);

  const handleBack = () => {
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate('/dashboard');
    }
  };

  const reportHref = `mailto:help@uzarticle.online?subject=${encodeURIComponent(
    `[Report] Userpage @${cleanUser}`
  )}&body=${encodeURIComponent(
    `Hello Article Team,\n\nI want to report a custom userpage:\n- Page: https://uzarticle.online/userpage/${cleanUser}\n- Reason: \n`
  )}`;

  const floatingBtnStyle = {
    position: 'fixed',
    top: 'max(12px, env(safe-area-inset-top, 12px))',
    zIndex: 50,
    display: 'inline-flex',
    alignItems: 'center',
    gap: 5,
    padding: '0.38rem 0.72rem',
    borderRadius: 999,
    border: '1px solid rgba(255,255,255,0.28)',
    background: 'rgba(15,23,42,0.55)',
    color: '#FFFFFF',
    fontSize: '0.78rem',
    fontWeight: 600,
    textDecoration: 'none',
    cursor: 'pointer',
    backdropFilter: 'blur(8px)',
    WebkitBackdropFilter: 'blur(8px)',
    boxShadow: '0 4px 14px rgba(0,0,0,0.2)',
    transition: 'opacity 0.15s ease, transform 0.12s ease',
  };

  if (state.loading) return <LoadingState />;

  if (state.error || !state.data?.available) {
    return (
      <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: '1.5rem', background: '#F8FAFC' }}>
        <button type="button" onClick={handleBack} style={{ ...floatingBtnStyle, left: 14 }} aria-label="Back">
          <ArrowLeft size={14} /> Back
        </button>
        <div className="card" style={{ maxWidth: 420, width: '100%', textAlign: 'center', padding: '2rem', borderRadius: 20 }}>
          <div style={{ marginBottom: '0.6rem' }}>
            <Crown size={32} color="#D97706" />
          </div>
          <h2 style={{ margin: '0 0 0.45rem' }}>@{cleanUser}</h2>
          <p className="text-muted" style={{ fontSize: '0.9rem', marginBottom: '1.25rem' }}>
            {state.data?.reason === 'premium_required'
              ? 'Custom fullscreen pages are available for active Premium users.'
              : state.data?.reason === 'not_published'
              ? 'This user has not published a custom page yet.'
              : state.error}
          </p>
          <div className="flex justify-center gap-2" style={{ flexWrap: 'wrap' }}>
            <Link to={`/@${cleanUser}`} className="btn btn-primary btn-sm">Standard Profile</Link>
            <Link to="/dashboard" className="btn btn-outline btn-sm">Dashboard</Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ position: 'fixed', inset: 0, width: '100vw', height: '100vh', background: '#FFFFFF', overflow: 'hidden' }}>
      <button type="button" onClick={handleBack} style={{ ...floatingBtnStyle, left: 14 }} aria-label="Back">
        <ArrowLeft size={14} />
      </button>

      <a href={reportHref} style={{ ...floatingBtnStyle, right: 14 }} title="Report this page">
        <Flag size={13} /> Report
      </a>

      <iframe
        title={`@${state.data.username} custom page`}
        sandbox="allow-popups allow-popups-to-escape-sandbox"
        srcDoc={state.data.html_content}
        style={{
          width: '100%',
          height: '100%',
          border: 'none',
          display: 'block',
          background: '#FFFFFF',
        }}
      />
    </div>
  );
}
