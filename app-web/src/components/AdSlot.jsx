import React, { useEffect, useState, useRef } from 'react';
import { ExternalLink, Megaphone } from 'lucide-react';
import { apiRequest } from '../api/client';

export function AdSlot({ placement = 'dashboard', limit = 1 }) {
  const [ads, setAds] = useState([]);
  const trackedIds = useRef(new Set());

  useEffect(() => {
    let active = true;
    apiRequest(`/ads?placement=${encodeURIComponent(placement)}&limit=${limit}`)
      .then((res) => {
        if (!active) return;
        const list = res?.ads || [];
        setAds(list);
        list.forEach((ad) => {
          if (!trackedIds.current.has(ad.id)) {
            trackedIds.current.add(ad.id);
            apiRequest(`/ads/${ad.id}/view`, { method: 'POST', body: {} }).catch(() => {});
          }
        });
      })
      .catch(() => {});
    return () => { active = false; };
  }, [placement, limit]);

  if (!ads.length) return null;

  const handleClick = (ad) => {
    apiRequest(`/ads/${ad.id}/click`, { method: 'POST', body: {} }).catch(() => {});
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {ads.map((ad) => {
        const isExternal = /^https?:\/\//i.test(String(ad.target_url || ''));
        return (
          <a
            key={ad.id}
            href={ad.target_url}
            target={isExternal ? '_blank' : undefined}
            rel={isExternal ? 'noopener noreferrer sponsored' : undefined}
            onClick={() => handleClick(ad)}
            className="card"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 14,
              padding: '0.9rem 1rem',
              borderRadius: 14,
              textDecoration: 'none',
              color: 'inherit',
              border: '1px solid rgba(14, 165, 233, 0.28)',
              background: 'linear-gradient(135deg, rgba(14,165,233,0.08), rgba(37,99,235,0.04))',
              flexWrap: 'wrap',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, flex: '1 1 220px', minWidth: 0 }}>
              {ad.image_url ? (
                <img
                  src={ad.image_url}
                  alt={ad.title}
                  loading="lazy"
                  style={{ width: 62, height: 62, borderRadius: 12, objectFit: 'cover', flexShrink: 0 }}
                />
              ) : (
                <div
                  style={{
                    width: 48,
                    height: 48,
                    borderRadius: 12,
                    background: 'linear-gradient(135deg,#0284C7,#2563EB)',
                    display: 'grid',
                    placeItems: 'center',
                    color: '#fff',
                    flexShrink: 0,
                  }}
                >
                  <Megaphone size={22} />
                </div>
              )}

              <div style={{ minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 3, flexWrap: 'wrap' }}>
                  <span style={{ fontSize: 10, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.06em', padding: '2px 7px', borderRadius: 999, background: 'rgba(14,165,233,0.16)', color: '#0284C7' }}>
                    {ad.badge_label || 'Sponsored'}
                  </span>
                </div>
                <div style={{ fontWeight: 800, fontSize: '0.95rem', lineHeight: 1.25 }}>{ad.title}</div>
                {ad.description && (
                  <div className="text-muted" style={{ fontSize: '0.8rem', marginTop: 2, lineHeight: 1.35 }}>
                    {ad.description}
                  </div>
                )}
              </div>
            </div>

            <span className="btn btn-primary" style={{ fontSize: '0.8rem', padding: '0.42rem 0.85rem', whiteSpace: 'nowrap', flexShrink: 0 }}>
              {ad.cta_label || 'Open'} {isExternal && <ExternalLink size={13} />}
            </span>
          </a>
        );
      })}
    </div>
  );
}
