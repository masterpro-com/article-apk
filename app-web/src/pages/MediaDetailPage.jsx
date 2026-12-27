import React, { useEffect, useState, useRef, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Play,
  Pause,
  Volume2,
  VolumeX,
  Maximize,
  RotateCcw,
  RotateCw,
  Copy,
  Code2,
  ExternalLink,
  Download,
  SkipBack,
  SkipForward,
  ListMusic,
  Headphones,
  FileText,
  Flag,
  PictureInPicture2,
  Heart,
  Sparkles,
  Share2,
  Send,
} from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useMediaPlayer } from '../context/MediaPlayerContext';
import { useToast } from '../context/ToastContext';
import { VerifiedBadge } from '../components/VerifiedBadge';
import { LoadingState } from '../components/UI';
import { formatViews, timeAgo, MediaThumb } from './MediaPage';
import { MediaCommentsSection } from '../components/MediaCommentsSection';
import { ReportMediaModal } from '../components/ReportMediaModal';
import { ActionAnim } from '../components/ActionAnim';

function fmtTime(sec) {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

function isYouTubeUrl(url) {
  return /(?:youtube\.com|youtu\.be)/i.test(String(url || ''));
}

const RATES = [1, 1.25, 1.5, 2];

const ctrlBtn = {
  background: 'none',
  border: 'none',
  color: '#fff',
  padding: 5,
  cursor: 'pointer',
  display: 'grid',
  placeItems: 'center',
  borderRadius: 6,
};

function CustomVideoPlayer({ src, poster, onEnded }) {
  const wrapRef = useRef(null);
  const videoRef = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [current, setCurrent] = useState(0);
  const [duration, setDuration] = useState(0);
  const [muted, setMuted] = useState(false);
  const [rate, setRate] = useState(1);

  const togglePlay = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) v.play().catch(() => {});
    else v.pause();
  }, []);

  const skip = (delta) => {
    const v = videoRef.current;
    if (!v) return;
    v.currentTime = Math.max(0, Math.min(v.duration || 0, v.currentTime + delta));
  };

  const cycleRate = () => {
    const next = RATES[(RATES.indexOf(rate) + 1) % RATES.length];
    setRate(next);
    if (videoRef.current) videoRef.current.playbackRate = next;
  };

  const toggleFs = () => {
    const el = wrapRef.current;
    if (!el) return;
    if (document.fullscreenElement) document.exitFullscreen?.();
    else el.requestFullscreen?.().catch(() => {});
  };

  return (
    <div
      ref={wrapRef}
      style={{
        position: 'relative',
        width: '100%',
        borderRadius: 16,
        overflow: 'hidden',
        background: '#000',
        aspectRatio: '16 / 9',
        boxShadow: '0 10px 30px rgba(2, 8, 20, 0.22)',
      }}
    >
      <video
        ref={videoRef}
        src={src}
        poster={poster || undefined}
        playsInline
        preload="metadata"
        onClick={togglePlay}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => { setPlaying(false); onEnded?.(); }}
        onTimeUpdate={(e) => setCurrent(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 0)}
        style={{ width: '100%', height: '100%', objectFit: 'contain', cursor: 'pointer', display: 'block' }}
      />

      {!playing && (
        <button
          type="button"
          onClick={togglePlay}
          aria-label="Play video"
          style={{
            position: 'absolute',
            inset: 0,
            margin: 'auto',
            width: 64,
            height: 64,
            borderRadius: '50%',
            border: '1.5px solid rgba(255,255,255,0.35)',
            background: 'rgba(11,31,58,0.78)',
            backdropFilter: 'blur(8px)',
            color: '#fff',
            display: 'grid',
            placeItems: 'center',
            cursor: 'pointer',
          }}
        >
          <Play size={26} fill="#fff" style={{ marginLeft: 3 }} />
        </button>
      )}

      {/* Compact Responsive Controls Bar */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          padding: '22px 10px 8px',
          background: 'linear-gradient(to top, rgba(2,8,20,0.92), transparent)',
          display: 'flex',
          flexDirection: 'column',
          gap: 4,
        }}
      >
        <input
          type="range"
          min={0}
          max={duration || 100}
          step={0.1}
          value={current}
          onChange={(e) => {
            const val = Number(e.target.value);
            setCurrent(val);
            if (videoRef.current) videoRef.current.currentTime = val;
          }}
          style={{ width: '100%', accentColor: '#38BDF8', cursor: 'pointer', height: 4, margin: 0 }}
        />
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, color: '#fff', fontSize: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 2, minWidth: 0 }}>
            <button type="button" onClick={togglePlay} style={ctrlBtn} aria-label={playing ? 'Pause' : 'Play'}>
              {playing ? <Pause size={17} /> : <Play size={17} />}
            </button>
            <button type="button" onClick={() => skip(-10)} style={ctrlBtn} title="-10s">
              <RotateCcw size={15} />
            </button>
            <button type="button" onClick={() => skip(10)} style={ctrlBtn} title="+10s">
              <RotateCw size={15} />
            </button>
            <button
              type="button"
              onClick={() => {
                const next = !muted;
                setMuted(next);
                if (videoRef.current) videoRef.current.muted = next;
              }}
              style={ctrlBtn}
              aria-label="Toggle mute"
            >
              {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
            </button>
            <span style={{ fontVariantNumeric: 'tabular-nums', opacity: 0.92, fontSize: 11, marginLeft: 4, whiteSpace: 'nowrap' }}>
              {fmtTime(current)} / {fmtTime(duration)}
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
            <button
              type="button"
              onClick={cycleRate}
              title="Playback speed"
              style={{
                border: '1px solid rgba(255,255,255,0.28)',
                borderRadius: 6,
                padding: '2px 7px',
                fontSize: 11,
                fontWeight: 700,
                cursor: 'pointer',
                background: rate !== 1 ? '#38BDF8' : 'rgba(255,255,255,0.14)',
                color: rate !== 1 ? '#041326' : '#fff',
              }}
            >
              {rate}x
            </button>
            <button type="button" onClick={toggleFs} style={ctrlBtn} title="Fullscreen">
              <Maximize size={15} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function CustomAudioPlayer({ item, onEnded }) {
  const audioRef = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [current, setCurrent] = useState(0);
  const [duration, setDuration] = useState(0);
  const [rate, setRate] = useState(1);

  const togglePlay = () => {
    const a = audioRef.current;
    if (!a) return;
    if (a.paused) a.play().catch(() => {});
    else a.pause();
  };

  const skip = (delta) => {
    const a = audioRef.current;
    if (!a) return;
    a.currentTime = Math.max(0, Math.min(a.duration || 0, a.currentTime + delta));
  };

  return (
    <div
      style={{
        padding: '1.35rem',
        borderRadius: 18,
        background: 'radial-gradient(circle at 15% 15%, rgba(56,189,248,0.26), transparent 55%), linear-gradient(135deg, #0A1E47 0%, #102B5C 100%)',
        border: '1px solid rgba(56,189,248,0.32)',
        display: 'flex',
        flexDirection: 'column',
        gap: '1rem',
        boxShadow: '0 10px 28px rgba(10,30,71,0.2)',
      }}
    >
      <audio
        ref={audioRef}
        src={item.media_url}
        preload="metadata"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => { setPlaying(false); onEnded?.(); }}
        onTimeUpdate={(e) => setCurrent(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 0)}
      />

      <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
        {item.poster_url ? (
          <img src={item.poster_url} alt={item.title} style={{ width: 68, height: 68, borderRadius: 14, objectFit: 'cover', flexShrink: 0 }} />
        ) : (
          <div style={{ width: 68, height: 68, borderRadius: 16, background: 'rgba(56,189,248,0.22)', border: '1px solid rgba(186,230,253,0.35)', display: 'grid', placeItems: 'center', color: '#fff', flexShrink: 0 }}>
            <Headphones size={32} />
          </div>
        )}
        <div style={{ minWidth: 0 }}>
          <span style={{ fontSize: 11, fontWeight: 800, letterSpacing: '0.09em', color: '#7dd3fc' }}>ARTICLE PODCAST</span>
          <div style={{ fontSize: '1.1rem', fontWeight: 800, color: '#fff', lineHeight: 1.3 }}>{item.title}</div>
        </div>
      </div>

      <div>
        <input
          type="range"
          min={0}
          max={duration || 100}
          step={0.1}
          value={current}
          onChange={(e) => {
            const val = Number(e.target.value);
            setCurrent(val);
            if (audioRef.current) audioRef.current.currentTime = val;
          }}
          style={{ width: '100%', accentColor: '#38BDF8', cursor: 'pointer' }}
        />
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: '#CBD5E1', marginTop: 4, fontVariantNumeric: 'tabular-nums' }}>
          <span>{fmtTime(current)}</span>
          <span>{fmtTime(duration)}</span>
        </div>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button
            type="button"
            onClick={() => skip(-10)}
            title="-10s"
            style={{ width: 38, height: 38, borderRadius: 10, border: '1px solid rgba(255,255,255,0.22)', background: 'rgba(255,255,255,0.1)', color: '#fff', display: 'grid', placeItems: 'center', cursor: 'pointer' }}
          >
            <RotateCcw size={16} />
          </button>
          <button
            type="button"
            onClick={togglePlay}
            style={{ width: 50, height: 50, borderRadius: '50%', border: 'none', background: '#38BDF8', color: '#041326', display: 'grid', placeItems: 'center', cursor: 'pointer' }}
          >
            {playing ? <Pause size={22} /> : <Play size={22} fill="#041326" style={{ marginLeft: 2 }} />}
          </button>
          <button
            type="button"
            onClick={() => skip(10)}
            title="+10s"
            style={{ width: 38, height: 38, borderRadius: 10, border: '1px solid rgba(255,255,255,0.22)', background: 'rgba(255,255,255,0.1)', color: '#fff', display: 'grid', placeItems: 'center', cursor: 'pointer' }}
          >
            <RotateCw size={16} />
          </button>
        </div>

        <div style={{ display: 'flex', gap: 5 }}>
          {RATES.map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => {
                setRate(r);
                if (audioRef.current) audioRef.current.playbackRate = r;
              }}
              style={{
                border: '1px solid rgba(255,255,255,0.2)',
                borderRadius: 8,
                padding: '5px 9px',
                fontSize: 12,
                fontWeight: 700,
                cursor: 'pointer',
                background: rate === r ? '#38BDF8' : 'rgba(255,255,255,0.1)',
                color: rate === r ? '#041326' : '#E2E8F0',
              }}
            >
              {r}x
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export function MediaDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { addToast } = useToast();
  const globalPlayer = useMediaPlayer();
  const [reportTarget, setReportTarget] = useState(null);

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [autoPlay, setAutoPlay] = useState(true);
  const [liking, setLiking] = useState(false);
  const [upNext, setUpNext] = useState([]);
  const [likeAnim, setLikeAnim] = useState(0);
  const [copyAnim, setCopyAnim] = useState('');
  const trackedRef = useRef(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    apiRequest(`/media/${id}`)
      .then((res) => {
        if (!active) return;
        setData(res);
        if (trackedRef.current !== String(id)) {
          trackedRef.current = String(id);
          if (user && res?.item) {
            apiRequest('/engagement/progress', {
              method: 'POST',
              body: {
                last_media_id: res.item.id,
                last_media_title: res.item.title,
                last_media_type: res.item.media_type,
                daily_media_done: true,
              },
            }).catch(() => {});
          }
          apiRequest(`/media/${id}/view`, { method: 'POST', body: {} })
            .then((v) => {
              if (!active || !v) return;
              setData((prev) => prev ? { ...prev, item: { ...prev.item, views_count: v.views_count } } : prev);
            })
            .catch(() => {});
        }
      })
      .catch(() => {
        if (active) setData(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    apiRequest(`/media/${id}/recommendations`)
      .then((rec) => {
        if (!active) return;
        setUpNext(rec?.items || []);
      })
      .catch(() => {});
    return () => { active = false; };
  }, [id]);

  if (loading) return <LoadingState message="Loading lesson..." />;
  if (!data?.item) {
    return (
      <div style={{ maxWidth: 640, margin: '3rem auto', textAlign: 'center', padding: '0 1rem' }}>
        <h2>Media not found</h2>
        <Link to="/media" className="btn btn-primary" style={{ marginTop: 12 }}>Back to Article Media</Link>
      </div>
    );
  }

  const { item, playlist_items: playlistItems = [], prev_id: prevId, next_id: nextId, related = [] } = data;
  const avatarLetter = (item.author_name || 'A').charAt(0).toUpperCase();
  const handleUrl = item.author_username ? `/@${item.author_username}` : null;
  const isYt = isYouTubeUrl(item.media_url);

  const handleToggleLike = async () => {
    if (!user) {
      addToast('Sign in to like lessons.', 'info');
      navigate('/auth');
      return;
    }
    if (liking) return;
    const prevLiked = Boolean(item.viewer_liked);
    if (!prevLiked) {
      setLikeAnim((k) => k + 1);
      setTimeout(() => setLikeAnim(0), 1900);
    }
    const prevCount = Number(item.likes_count) || 0;
    const nextLiked = !prevLiked;
    const nextCount = Math.max(0, prevCount + (nextLiked ? 1 : -1));
    setLiking(true);
    setData((prev) => prev ? { ...prev, item: { ...prev.item, viewer_liked: nextLiked, likes_count: nextCount } } : prev);
    try {
      const res = await apiRequest(`/media/${id}/like`, { method: 'POST', body: {} });
      setData((prev) => prev ? { ...prev, item: { ...prev.item, viewer_liked: Boolean(res?.liked), likes_count: Number(res?.likes_count ?? nextCount) } } : prev);
    } catch {
      setData((prev) => prev ? { ...prev, item: { ...prev.item, viewer_liked: prevLiked, likes_count: prevCount } } : prev);
      addToast('Could not update like.', 'error');
    } finally {
      setLiking(false);
    }
  };

  const handleEnded = () => {
    if (autoPlay && nextId) navigate(`/media/${nextId}`);
  };

  const copy = async (text, msg, tag = 'link') => {
    try {
      await navigator.clipboard.writeText(text);
      addToast(msg, 'success');
      setCopyAnim(tag);
      setTimeout(() => setCopyAnim((c) => (c === tag ? '' : c)), 1600);
    } catch {
      addToast('Copy failed.', 'error');
    }
  };

  const handleShare = async () => {
    const shareUrl = `${window.location.origin}/media/${item.id}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: item.title, text: item.title, url: shareUrl });
        return;
      } catch {
        // User cancelled or share failed; ignore
        return;
      }
    }
    copy(shareUrl, 'Link copied!', 'link');
  };

  const botDeepLink = `https://t.me/UzArticleBot?start=media_${item.id}`;

  const iframeCode = `<iframe src="${item.embed_url}" title="${String(item.title || '').replace(/"/g, '')}" width="100%" height="${item.media_type === 'video' ? 400 : 190}" style="border:0;border-radius:14px;overflow:hidden;" allow="fullscreen"></iframe>`;

  return (
    <div style={{ maxWidth: 1120, margin: '0 auto', padding: '0.5rem 0 4.5rem' }}>
      <style>{`
        .media-detail-layout {
          display: grid;
          grid-template-columns: minmax(0, 1fr);
          gap: 1.2rem;
          align-items: start;
        }
        @media (min-width: 960px) {
          .media-detail-layout.has-playlist {
            grid-template-columns: minmax(0, 1fr) 320px;
          }
        }
        .media-action-row {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
        }
        .media-action-btns {
          display: flex;
          flex-wrap: wrap;
          gap: 6px;
        }
      `}</style>

      <Link to="/media" className="btn btn-secondary" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, marginBottom: '0.9rem', fontSize: '0.84rem', padding: '0.4rem 0.8rem' }}>
        <ArrowLeft size={15} /> Back to Media
      </Link>

      <div className={`media-detail-layout${playlistItems.length > 0 ? ' has-playlist' : ''}`}>
        {/* Main Column */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.95rem', minWidth: 0 }}>
          {item.media_type === 'video' ? (
            isYt ? (
              <div style={{ width: '100%', aspectRatio: '16 / 9', borderRadius: 16, overflow: 'hidden', background: '#000', boxShadow: '0 10px 30px rgba(2,8,20,0.2)' }}>
                <iframe
                  src={item.embed_url}
                  title={item.title}
                  style={{ width: '100%', height: '100%', border: 0, display: 'block' }}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                  allowFullScreen
                />
              </div>
            ) : (
              <CustomVideoPlayer src={item.media_url} poster={item.poster_url} onEnded={handleEnded} />
            )
          ) : item.media_type === 'pdf' ? (
            <div className="card" style={{ padding: 0, borderRadius: 16, overflow: 'hidden' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, padding: '0.75rem 1rem', borderBottom: '1px solid rgba(148,163,184,0.25)' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontWeight: 700, fontSize: '0.9rem' }}>
                  <FileText size={18} style={{ color: '#EA580C' }} /> PDF Document
                </span>
                <div style={{ display: 'flex', gap: 6 }}>
                  <a href={item.media_url} target="_blank" rel="noopener noreferrer" className="btn btn-secondary" style={{ fontSize: '0.8rem', padding: '0.35rem 0.7rem', textDecoration: 'none' }}>
                    <ExternalLink size={14} /> Open
                  </a>
                  <a href={item.media_url} download className="btn btn-primary" style={{ fontSize: '0.8rem', padding: '0.35rem 0.7rem', textDecoration: 'none' }}>
                    <Download size={14} /> Download
                  </a>
                </div>
              </div>
              <iframe src={item.media_url} title={item.title} style={{ width: '100%', height: '65vh', minHeight: 400, border: 0, background: '#fff', display: 'block' }} />
            </div>
          ) : (
            <CustomAudioPlayer item={item} onEnded={handleEnded} />
          )}

          {/* Title & Meta */}
          <div>
            <h1 style={{ margin: '0 0 0.45rem', fontSize: '1.35rem', fontWeight: 800, lineHeight: 1.28, wordBreak: 'break-word' }}>
              {item.title}
            </h1>
            <div className="text-muted" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8, fontSize: '0.86rem' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <Play size={13} /> {formatViews(item.views_count)} views
              </span>
              <span>·</span>
              <span>{timeAgo(item.created_at)}</span>
              <span>·</span>
              <span style={{ fontSize: '0.76rem', fontWeight: 700, padding: '2px 8px', borderRadius: 999, background: 'rgba(14,165,233,0.14)', color: '#0284C7' }}>
                {item.level}
              </span>
            </div>
          </div>

          {/* Creator Row + Actions (Theme-safe, NO like button) */}
          <div className="card media-action-row" style={{ padding: '0.85rem 1rem', borderRadius: 14 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 11, minWidth: 0 }}>
              {item.author_avatar ? (
                <img src={item.author_avatar} alt={item.author_name} style={{ width: 42, height: 42, borderRadius: '50%', objectFit: 'cover', flexShrink: 0 }} />
              ) : (
                <div style={{ width: 42, height: 42, borderRadius: '50%', flexShrink: 0, background: 'linear-gradient(135deg,#38bdf8,#2563eb)', display: 'grid', placeItems: 'center', fontWeight: 800, color: '#fff', fontSize: 16 }}>
                  {avatarLetter}
                </div>
              )}
              <div style={{ minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
                  {handleUrl ? (
                    <Link to={handleUrl} style={{ fontWeight: 800, color: 'inherit', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      {item.author_name}
                      {Boolean(Number(item.author_verified)) && <VerifiedBadge size={15} />}
                    </Link>
                  ) : (
                    <span style={{ fontWeight: 800 }}>{item.author_name}</span>
                  )}
                </div>
                {handleUrl && (
                  <Link to={handleUrl} className="text-muted" style={{ fontSize: '0.8rem', textDecoration: 'none' }}>
                    @{item.author_username}
                  </Link>
                )}
              </div>
            </div>

            <div className="media-action-btns">
              <button
                type="button"
                className={`btn ${item.viewer_liked ? 'btn-primary' : 'btn-secondary'}`}
                onClick={handleToggleLike}
                disabled={liking}
                style={{
                  fontSize: '0.8rem',
                  padding: '0.28rem 0.72rem',
                  gap: 5,
                  background: item.viewer_liked ? '#E11D48' : undefined,
                  borderColor: item.viewer_liked ? '#E11D48' : undefined,
                  color: item.viewer_liked ? '#fff' : undefined,
                }}
                title={user ? 'Like this lesson' : 'Sign in to like'}
              >
                <ActionAnim name="like" active={likeAnim > 0} settled={Boolean(item.viewer_liked)} playKey={likeAnim} size={31} filter={item.viewer_liked ? undefined : 'brightness(0.42)'} />
                {formatViews(item.likes_count)}
              </button>
              <button type="button" className="btn btn-secondary" onClick={handleShare} style={{ fontSize: '0.8rem', padding: '0.4rem 0.72rem' }}>
                <Share2 size={14} /> Share
              </button>
              {typeof window !== 'undefined' && window.ArticleApp?.downloadMedia && !isYt && item.media_url && (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => {
                    window.ArticleApp.downloadMedia(
                      String(item.id || ''),
                      String(item.title || 'Media'),
                      String(item.media_url || ''),
                      String(item.media_type || 'media')
                    );
                    addToast('Saving offline to app storage...', 'info');
                  }}
                  style={{ fontSize: '0.8rem', padding: '0.4rem 0.72rem' }}
                  title="Save offline inside Article app"
                >
                  <Download size={14} /> Download
                </button>
              )}
              <a
                href={botDeepLink}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-secondary"
                style={{ fontSize: '0.8rem', padding: '0.4rem 0.72rem', textDecoration: 'none' }}
                title="Download or watch via @UzArticleBot"
              >
                <Send size={14} /> Bot
              </a>
              <button type="button" className="btn btn-secondary" onClick={() => copy(window.location.href, 'Link copied!', 'link')} style={{ fontSize: '0.8rem', padding: '0.4rem 0.72rem' }}>
                <ActionAnim name="success" active={copyAnim === 'link'} useFrames={false} size={24} fallback={<Copy size={14} />} /> Copy Link
              </button>
              <button type="button" className="btn btn-secondary" onClick={() => copy(iframeCode, 'Embed code copied!', 'embed')} style={{ fontSize: '0.8rem', padding: '0.4rem 0.72rem' }}>
                <ActionAnim name="success" active={copyAnim === 'embed'} useFrames={false} size={24} fallback={<Code2 size={14} />} /> Embed
              </button>
              {item.media_type !== 'pdf' && !isYt && globalPlayer && (
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => {
                    globalPlayer.playItem(item, 0, true);
                    if (item.media_type === 'video' && globalPlayer.pipSupported) {
                      setTimeout(() => globalPlayer.openPiP(), 250);
                    }
                    addToast(item.media_type === 'video' ? 'Mini-player ready!' : 'Playing in background mini-player!', 'success');
                  }}
                  style={{ fontSize: '0.8rem', padding: '0.4rem 0.72rem' }}
                  title="Keep playing as mini-player"
                >
                  <PictureInPicture2 size={14} /> Mini Player
                </button>
              )}
              {user && (
                <button type="button" className="btn btn-secondary" onClick={() => setReportTarget({ type: 'media', id: item.id })} style={{ fontSize: '0.8rem', padding: '0.4rem 0.72rem', color: '#DC2626' }}>
                  <Flag size={14} /> Report
                </button>
              )}
              {(prevId || nextId) && (
                <div style={{ display: 'flex', gap: 5 }}>
                  <button type="button" className="btn btn-secondary" disabled={!prevId} onClick={() => prevId && navigate(`/media/${prevId}`)} style={{ padding: '0.4rem 0.6rem' }} title="Previous lesson">
                    <SkipBack size={15} />
                  </button>
                  <button type="button" className="btn btn-primary" disabled={!nextId} onClick={() => nextId && navigate(`/media/${nextId}`)} style={{ padding: '0.4rem 0.75rem', fontSize: '0.8rem' }}>
                    Next <SkipForward size={14} />
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Description / Transcript */}
          {item.description && (
            <div className="card" style={{ padding: '0.95rem 1.1rem', borderRadius: 14, whiteSpace: 'pre-wrap', lineHeight: 1.58, fontSize: '0.92rem' }}>
              {item.description}
            </div>
          )}

          {/* Comments & Replies */}
          <MediaCommentsSection
            mediaId={item.id}
            mediaOwnerId={item.created_by}
            onReportComment={(t) => setReportTarget(t)}
          />
        </div>

        {/* Playlist Queue Sidebar (Full width stacked on mobile, right column on desktop) */}
        {playlistItems.length > 0 && (
          <aside className="card" style={{ padding: '0.95rem', borderRadius: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10, gap: 8 }}>
              <div style={{ fontWeight: 800, fontSize: '0.94rem', display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
                <ListMusic size={17} style={{ color: '#0284C7', flexShrink: 0 }} />
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {item.playlist_title || 'Playlist'}
                </span>
              </div>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: '0.75rem', cursor: 'pointer', flexShrink: 0 }}>
                <input type="checkbox" checked={autoPlay} onChange={(e) => setAutoPlay(e.target.checked)} /> Auto-next
              </label>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {playlistItems.map((plItem, idx) => {
                const isActive = Number(plItem.id) === Number(item.id);
                return (
                  <Link
                    key={plItem.id}
                    to={`/media/${plItem.id}`}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                      padding: '0.55rem 0.65rem',
                      borderRadius: 10,
                      textDecoration: 'none',
                      color: 'inherit',
                      background: isActive ? 'rgba(14,165,233,0.14)' : 'rgba(148,163,184,0.1)',
                      border: isActive ? '1px solid rgba(14,165,233,0.45)' : '1px solid transparent',
                    }}
                  >
                    <span style={{ fontSize: 12, fontWeight: 800, opacity: 0.7, width: 18, textAlign: 'center', flexShrink: 0 }}>{idx + 1}</span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: '0.84rem', fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {plItem.title}
                      </div>
                      <div className="text-muted" style={{ fontSize: '0.72rem' }}>
                        {String(plItem.media_type).toUpperCase()} · {formatViews(plItem.views_count)} views
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </aside>
        )}
      </div>

      {/* Up Next / Recommended */}
      {(upNext.length > 0 || related.length > 0) && (
        <section style={{ marginTop: '2rem' }}>
          <h3 style={{ margin: '0 0 0.9rem', fontSize: '1.08rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: 7 }}>
            <Sparkles size={17} style={{ color: '#38BDF8' }} /> Up Next
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '1rem' }}>
            {(upNext.length > 0 ? upNext : related).slice(0, 4).map((r) => (
              <Link key={r.id} to={`/media/${r.id}`} style={{ textDecoration: 'none', color: 'inherit', display: 'flex', flexDirection: 'column', gap: 6 }}>
                <MediaThumb item={r} height={0} />
                <div style={{ fontWeight: 700, fontSize: '0.9rem', lineHeight: 1.3 }}>{r.title}</div>
                <div className="text-muted" style={{ fontSize: '0.76rem', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span>{r.author_name}</span>
                  <span>·</span>
                  <span>{formatViews(r.views_count)} views</span>
                  {Number(r.likes_count) > 0 && (
                    <>
                      <span>·</span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 2 }}>
                        <Heart size={10} /> {formatViews(r.likes_count)}
                      </span>
                    </>
                  )}
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      <ReportMediaModal target={reportTarget} onClose={() => setReportTarget(null)} />
    </div>
  );
}
