import React, { useEffect, useState, useRef } from 'react';
import { X, ExternalLink, Megaphone } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';

export function InterstitialAdModal() {
  const { user } = useAuth();
  const [ad, setAd] = useState(null);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const checkedRef = useRef(false);

  useEffect(() => {
    if (checkedRef.current) return;
    checkedRef.current = true;

    const timer = setTimeout(() => {
      apiRequest('/ads/interstitial')
        .then((res) => {
          const item = res?.ad;
          if (!item) return;
          setAd(item);
          setSecondsLeft(Math.max(0, Number(item.skip_seconds ?? 5)));
          apiRequest('/ads/interstitial/seen', {
            method: 'POST',
            body: { ad_id: item.id },
          }).catch(() => {});
        })
        .catch(() => {});
    }, 2200);

    return () => clearTimeout(timer);
  }, [user?.id]);

  useEffect(() => {
    if (!ad || secondsLeft <= 0) return;
    const t = setTimeout(() => setSecondsLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearTimeout(t);
  }, [ad, secondsLeft]);

  if (!ad) return null;

  const isExternal = /^https?:\/\//i.test(String(ad.target_url || ''));
  const canClose = secondsLeft <= 0;

  const handleClick = () => {
    apiRequest(`/ads/${ad.id}/click`, { method: 'POST', body: {} }).catch(() => {});
    setAd(null);
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 200,
        background: 'rgba(2, 8, 20, 0.88)',
        backdropFilter: 'blur(10px)',
        display: 'grid',
        placeItems: 'center',
        padding: '1.25rem',
      }}
    >
      {/* Top-right countdown / X button */}
      <button
        type="button"
        disabled={!canClose}
        onClick={() => canClose && setAd(null)}
        aria-label={canClose ? 'Close ad' : `Skip in ${secondsLeft} seconds`}
        style={{
          position: 'fixed',
          top: 18,
          right: 18,
          height: 36,
          minWidth: 36,
          padding: canClose ? '0' : '0 14px',
          borderRadius: 999,
          border: '1px solid rgba(255,255,255,0.3)',
          background: canClose ? 'rgba(255,255,255,0.18)' : 'rgba(15,23,42,0.75)',
          color: '#fff',
          fontWeight: 800,
          fontSize: '0.8rem',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 6,
          cursor: canClose ? 'pointer' : 'default',
        }}
      >
        {canClose ? <X size={19} /> : `Skip in ${secondsLeft}s`}
      </button>

      <div
        className="card"
        style={{
          width: '100%',
          maxWidth: 460,
          borderRadius: 20,
          overflow: 'hidden',
          padding: 0,
          boxShadow: '0 24px 60px rgba(0, 0, 0, 0.55)',
        }}
      >
        {ad.image_url ? (
          <img
            src={ad.image_url}
            alt={ad.title}
            style={{ width: '100%', maxHeight: 240, objectFit: 'cover', display: 'block' }}
          />
        ) : (
          <div
            style={{
              height: 150,
              background: 'radial-gradient(circle at 30% 25%, rgba(56,189,248,0.35), transparent 55%), linear-gradient(135deg, #0B1F3A 0%, #1D4ED8 100%)',
              display: 'grid',
              placeItems: 'center',
              color: '#fff',
            }}
          >
            <Megaphone size={48} />
          </div>
        )}

        <div style={{ padding: '1.25rem', textAlign: 'center' }}>
          <span
            style={{
              display: 'inline-block',
              fontSize: 10,
              fontWeight: 800,
              textTransform: 'uppercase',
              letterSpacing: '0.08em',
              padding: '3px 9px',
              borderRadius: 999,
              background: 'rgba(14,165,233,0.14)',
              color: '#0284C7',
              marginBottom: 10,
            }}
          >
            {ad.badge_label || 'Sponsored'}
          </span>

          <h2 style={{ margin: '0 0 0.5rem', fontSize: '1.3rem', fontWeight: 800, lineHeight: 1.25 }}>
            {ad.title}
          </h2>

          {ad.description && (
            <p className="text-muted" style={{ margin: '0 0 1.15rem', fontSize: '0.9rem', lineHeight: 1.48 }}>
              {ad.description}
            </p>
          )}

          <a
            href={ad.target_url}
            target={isExternal ? '_blank' : undefined}
            rel={isExternal ? 'noopener noreferrer sponsored' : undefined}
            onClick={handleClick}
            className="btn btn-primary"
            style={{ width: '100%', justifyContent: 'center', padding: '0.7rem 1rem', fontSize: '0.95rem', fontWeight: 800, textDecoration: 'none' }}
          >
            {ad.cta_label || 'Learn More'} {isExternal && <ExternalLink size={15} />}
          </a>
        </div>
      </div>
    </div>
  );
}
