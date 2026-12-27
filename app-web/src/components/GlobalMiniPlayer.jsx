import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Play, Pause, X, Maximize2, Headphones, PictureInPicture2 } from 'lucide-react';
import { useMediaPlayer } from '../context/MediaPlayerContext';

export function GlobalMiniPlayer() {
  const player = useMediaPlayer();
  const location = useLocation();
  const navigate = useNavigate();

  if (!player || !player.activeItem) return null;

  const {
    activeItem,
    isAudio,
    isVideo,
    playing,
    currentTime,
    duration,
    pipSupported,
    videoRef,
    togglePlay,
    openPiP,
    closePlayer,
  } = player;

  const onDetailPage = location.pathname === `/media/${activeItem.id}`;
  const pct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  // Hide audio mini-bar while already viewing the same item's detail page
  if (isAudio && onDetailPage) return null;

  if (isAudio) {
    return (
      <div
        style={{
          position: 'fixed',
          left: 12,
          right: 12,
          bottom: 72,
          zIndex: 80,
          maxWidth: 540,
          margin: '0 auto',
          borderRadius: 14,
          background: 'rgba(10, 30, 71, 0.96)',
          backdropFilter: 'blur(12px)',
          border: '1px solid rgba(56, 189, 248, 0.35)',
          boxShadow: '0 14px 36px rgba(2, 8, 20, 0.42)',
          overflow: 'hidden',
          color: '#fff',
        }}
      >
        {/* Thin live progress line */}
        <div style={{ height: 3, width: '100%', background: 'rgba(255,255,255,0.12)' }}>
          <div style={{ height: '100%', width: `${pct}%`, background: '#38BDF8', transition: 'width 0.25s linear' }} />
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 10px' }}>
          <div
            onClick={() => navigate(`/media/${activeItem.id}`)}
            style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1, minWidth: 0, cursor: 'pointer' }}
          >
            {activeItem.poster_url ? (
              <img src={activeItem.poster_url} alt={activeItem.title} style={{ width: 40, height: 40, borderRadius: 10, objectFit: 'cover', flexShrink: 0 }} />
            ) : (
              <div style={{ width: 40, height: 40, borderRadius: 10, background: 'rgba(56,189,248,0.2)', display: 'grid', placeItems: 'center', flexShrink: 0 }}>
                <Headphones size={20} color="#7dd3fc" />
              </div>
            )}
            <div style={{ minWidth: 0 }}>
              <div style={{ fontWeight: 700, fontSize: '0.84rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {activeItem.title}
              </div>
              <div style={{ fontSize: '0.72rem', color: '#93C5FD' }}>
                {activeItem.author_name || 'Article Podcast'}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={togglePlay}
            aria-label={playing ? 'Pause' : 'Play'}
            style={{ width: 34, height: 34, borderRadius: '50%', border: 'none', background: '#38BDF8', color: '#041326', display: 'grid', placeItems: 'center', cursor: 'pointer', flexShrink: 0 }}
          >
            {playing ? <Pause size={16} /> : <Play size={16} fill="#041326" style={{ marginLeft: 1 }} />}
          </button>

          <button
            type="button"
            onClick={() => navigate(`/media/${activeItem.id}`)}
            aria-label="Open player"
            style={{ width: 30, height: 30, borderRadius: 8, border: 'none', background: 'rgba(255,255,255,0.1)', color: '#fff', display: 'grid', placeItems: 'center', cursor: 'pointer', flexShrink: 0 }}
          >
            <Maximize2 size={14} />
          </button>

          <button
            type="button"
            onClick={closePlayer}
            aria-label="Close mini player"
            style={{ width: 30, height: 30, borderRadius: 8, border: 'none', background: 'rgba(255,255,255,0.1)', color: '#FCA5A5', display: 'grid', placeItems: 'center', cursor: 'pointer', flexShrink: 0 }}
          >
            <X size={15} />
          </button>
        </div>
      </div>
    );
  }

  if (isVideo) {
    return (
      <div
        style={{
          position: 'fixed',
          right: 12,
          bottom: 74,
          width: onDetailPage ? 0 : 252,
          height: onDetailPage ? 0 : 'auto',
          opacity: onDetailPage ? 0 : 1,
          pointerEvents: onDetailPage ? 'none' : 'auto',
          zIndex: 82,
          borderRadius: 14,
          overflow: 'hidden',
          background: '#050B16',
          border: onDetailPage ? 'none' : '1px solid rgba(56,189,248,0.38)',
          boxShadow: '0 16px 38px rgba(2, 8, 20, 0.5)',
          color: '#fff',
        }}
      >
        <div style={{ position: 'relative', aspectRatio: '16 / 9', background: '#000' }}>
          <video
            ref={videoRef}
            src={activeItem.media_url}
            poster={activeItem.poster_url || undefined}
            playsInline
            preload="metadata"
            onClick={togglePlay}
            style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block', cursor: 'pointer' }}
          />
          <button
            type="button"
            onClick={closePlayer}
            aria-label="Close mini player"
            style={{ position: 'absolute', top: 6, right: 6, width: 26, height: 26, borderRadius: '50%', border: 'none', background: 'rgba(2,8,20,0.75)', color: '#fff', display: 'grid', placeItems: 'center', cursor: 'pointer' }}
          >
            <X size={14} />
          </button>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '6px 8px' }}>
          <div
            onClick={() => navigate(`/media/${activeItem.id}`)}
            style={{ flex: 1, minWidth: 0, fontSize: '0.76rem', fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', cursor: 'pointer' }}
          >
            {activeItem.title}
          </div>
          <button type="button" onClick={togglePlay} style={{ background: 'none', border: 'none', color: '#38BDF8', padding: 3, cursor: 'pointer', display: 'grid' }}>
            {playing ? <Pause size={16} /> : <Play size={16} />}
          </button>
          {pipSupported && (
            <button type="button" onClick={openPiP} title="Picture-in-Picture" style={{ background: 'none', border: 'none', color: '#CBD5E1', padding: 3, cursor: 'pointer', display: 'grid' }}>
              <PictureInPicture2 size={15} />
            </button>
          )}
          <button type="button" onClick={() => navigate(`/media/${activeItem.id}`)} title="Expand" style={{ background: 'none', border: 'none', color: '#CBD5E1', padding: 3, cursor: 'pointer', display: 'grid' }}>
            <Maximize2 size={14} />
          </button>
        </div>
      </div>
    );
  }

  return null;
}
