import React, { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  PlayCircle,
  Headphones,
  Video,
  FileText,
  Search,
  MoreVertical,
  Copy,
  Code2,
  ListMusic,
  Play,
  Flag,
  Heart,
  Sparkles,
} from 'lucide-react';
import { apiRequest } from '../api/client';
import { useToast } from '../context/ToastContext';
import { VerifiedBadge } from '../components/VerifiedBadge';
import { LoadingState, EmptyState } from '../components/UI';
import { useAuth } from '../context/AuthContext';
import { CreatorPlaylistsModal } from '../components/CreatorPlaylistsModal';
import { ReportMediaModal } from '../components/ReportMediaModal';
import { MediaNotificationsBell } from '../components/MediaNotificationsBell';
import { AdSlot } from '../components/AdSlot';

export function formatViews(n) {
  const num = Number(n) || 0;
  if (num >= 1000000) return `${(num / 1000000).toFixed(1).replace(/\.0$/, '')}M`;
  if (num >= 1000) return `${(num / 1000).toFixed(1).replace(/\.0$/, '')}K`;
  return String(num);
}

export function timeAgo(dateStr) {
  if (!dateStr) return '';
  const raw = String(dateStr).trim();
  const hasTz = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(raw);
  const iso = raw.replace(' ', 'T') + (hasTz ? '' : 'Z');
  const ms = new Date(iso).getTime();
  if (Number.isNaN(ms)) return raw;
  const diff = Math.max(0, (Date.now() - ms) / 1000);
  if (diff < 60) return 'just now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  if (diff < 2592000) return `${Math.floor(diff / 86400)}d ago`;
  if (diff < 31536000) return `${Math.floor(diff / 2592000)}mo ago`;
  return `${Math.floor(diff / 31536000)}y ago`;
}

function getYouTubeId(url) {
  const m = String(url || '').match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/i);
  return m ? m[1] : null;
}

export function MediaThumb({ item, height = 190 }) {
  const type = item.media_type;
  const isPdf = type === 'pdf';
  const isVideo = type === 'video';
  const isPodcast = !isPdf && !isVideo;
  const ytId = isVideo ? getYouTubeId(item.media_url) : null;
  const label = isPdf ? 'PDF' : isVideo ? 'VIDEO' : 'PODCAST';

  const gradient = isVideo
    ? 'radial-gradient(circle at 30% 25%, rgba(56,189,248,0.28), transparent 55%), linear-gradient(135deg,#092038 0%,#0f4259 55%,#071526 100%)'
    : isPdf
    ? 'radial-gradient(circle at 75% 20%, rgba(251,146,60,0.32), transparent 55%), linear-gradient(135deg,#3a131c 0%,#7c2d12 52%,#1c1017 100%)'
    : 'radial-gradient(circle at 50% 35%, rgba(96,165,250,0.35), transparent 58%), linear-gradient(135deg,#0a1e47 0%,#1e3a8a 52%,#09152b 100%)';

  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        aspectRatio: '16 / 9',
        maxHeight: height > 0 ? height : undefined,
        borderRadius: 14,
        overflow: 'hidden',
        background: gradient,
        display: 'grid',
        placeItems: 'center',
      }}
    >
      {item.poster_url ? (
        <img
          src={item.poster_url}
          alt={item.title}
          loading="lazy"
          style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
        />
      ) : ytId ? (
        <>
          <img
            src={`https://i.ytimg.com/vi/${ytId}/hqdefault.jpg`}
            alt={item.title}
            loading="lazy"
            style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
          />
          <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', background: 'rgba(2,8,20,0.18)' }}>
            <div style={{ width: 54, height: 54, borderRadius: '50%', background: 'rgba(2,8,20,0.68)', border: '1px solid rgba(255,255,255,0.3)', backdropFilter: 'blur(6px)', display: 'grid', placeItems: 'center' }}>
              <Play size={24} color="#fff" fill="#fff" style={{ marginLeft: 2 }} />
            </div>
          </div>
        </>
      ) : isVideo && item.media_url ? (
        <>
          <video
            src={`${item.media_url}#t=0.5`}
            preload="metadata"
            muted
            playsInline
            style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block', pointerEvents: 'none' }}
          />
          <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', background: 'linear-gradient(to top, rgba(2,8,20,0.45), transparent 55%)' }}>
            <div style={{ width: 54, height: 54, borderRadius: '50%', background: 'rgba(2,8,20,0.62)', border: '1px solid rgba(255,255,255,0.3)', backdropFilter: 'blur(6px)', display: 'grid', placeItems: 'center' }}>
              <Play size={24} color="#fff" fill="#fff" style={{ marginLeft: 2 }} />
            </div>
          </div>
        </>
      ) : isPodcast ? (
        <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
          <div style={{ position: 'relative', display: 'grid', placeItems: 'center' }}>
            <div style={{ position: 'absolute', width: 112, height: 112, borderRadius: '50%', border: '1px solid rgba(147,197,253,0.22)' }} />
            <div style={{ position: 'absolute', width: 148, height: 148, borderRadius: '50%', border: '1px solid rgba(147,197,253,0.1)' }} />
            <div
              style={{
                width: 82,
                height: 82,
                borderRadius: '50%',
                background: 'linear-gradient(135deg, rgba(56,189,248,0.32), rgba(37,99,235,0.45))',
                border: '1.5px solid rgba(186,230,253,0.45)',
                boxShadow: '0 14px 36px rgba(14,165,233,0.32)',
                backdropFilter: 'blur(8px)',
                display: 'grid',
                placeItems: 'center',
              }}
            >
              <Headphones size={40} color="#fff" strokeWidth={2} />
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 4, height: 16, marginTop: 2 }}>
            {[7, 13, 9, 16, 11, 14, 8].map((h, i) => (
              <span key={i} style={{ width: 3.5, height: h, borderRadius: 99, background: 'rgba(186,230,253,0.8)' }} />
            ))}
          </div>
          <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.12em', color: 'rgba(224,242,254,0.86)', textTransform: 'uppercase' }}>
            {item.level || 'PODCAST'}
          </span>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
          <div
            style={{
              width: 78,
              height: 92,
              borderRadius: 16,
              background: 'linear-gradient(145deg, rgba(255,255,255,0.22), rgba(255,255,255,0.06))',
              border: '1.5px solid rgba(254,215,170,0.45)',
              boxShadow: '0 16px 38px rgba(0,0,0,0.38)',
              backdropFilter: 'blur(8px)',
              display: 'grid',
              placeItems: 'center',
              position: 'relative',
            }}
          >
            <FileText size={42} color="#fff" strokeWidth={1.9} />
            <span style={{ position: 'absolute', bottom: 8, fontSize: 9, fontWeight: 900, letterSpacing: '0.1em', color: '#FED7AA' }}>PDF</span>
          </div>
          <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.12em', color: 'rgba(255,237,213,0.88)', textTransform: 'uppercase' }}>
            {item.level || 'PDF GUIDE'}
          </span>
        </div>
      )}

      <span
        style={{
          position: 'absolute',
          right: 10,
          bottom: 10,
          fontSize: 11,
          fontWeight: 800,
          letterSpacing: '0.05em',
          padding: '3px 8px',
          borderRadius: 6,
          background: 'rgba(2, 8, 20, 0.82)',
          color: '#fff',
          backdropFilter: 'blur(4px)',
        }}
      >
        {label}
      </span>
    </div>
  );
}

export function MediaPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { addToast } = useToast();

  const [items, setItems] = useState([]);
  const [playlists, setPlaylists] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState(''); // '', 'podcast', 'video', 'pdf', 'playlists'
  const [selectedPlaylist, setSelectedPlaylist] = useState(null);
  const [query, setQuery] = useState('');
  const [menuOpenId, setMenuOpenId] = useState(null);
  const [showMyPlaylists, setShowMyPlaylists] = useState(false);
  const [reportTarget, setReportTarget] = useState(null);
  const [recommendations, setRecommendations] = useState([]);
  const [recMode, setRecMode] = useState('trending');

  const loadMedia = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (tab && tab !== 'playlists') qs.set('type', tab);
      if (selectedPlaylist) qs.set('playlist_id', String(selectedPlaylist.id));
      if (query.trim()) qs.set('q', query.trim());
      const res = await apiRequest(`/media?${qs.toString()}`);
      setItems(res?.items || []);
      setPlaylists(res?.playlists || []);
    } catch {
      addToast('Could not load media library.', 'error');
    } finally {
      setLoading(false);
    }
  }, [tab, selectedPlaylist, query, addToast]);

  useEffect(() => {
    const t = setTimeout(loadMedia, 150);
    return () => clearTimeout(t);
  }, [loadMedia]);

  useEffect(() => {
    const close = () => setMenuOpenId(null);
    window.addEventListener('click', close);
    return () => window.removeEventListener('click', close);
  }, []);

  useEffect(() => {
    let active = true;
    apiRequest('/media/recommendations')
      .then((res) => {
        if (!active) return;
        setRecommendations(res?.items || []);
        setRecMode(res?.mode || 'trending');
      })
      .catch(() => {});
    return () => { active = false; };
  }, [user]);

  const copyText = async (text, msg) => {
    try {
      await navigator.clipboard.writeText(text);
      addToast(msg, 'success');
    } catch {
      addToast('Copy failed.', 'error');
    }
  };

  const getIframeCode = (item) =>
    `<iframe src="${item.embed_url}" title="${String(item.title || '').replace(/"/g, '')}" width="100%" height="${item.media_type === 'video' ? 400 : 190}" style="border:0;border-radius:14px;overflow:hidden;" allow="fullscreen"></iframe>`;

  return (
    <div style={{ maxWidth: 1100, margin: '0 auto', padding: '0.75rem 0 3.5rem' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem', marginBottom: '1rem' }}>
        <div>
          <h1 style={{ display: 'flex', alignItems: 'center', gap: 10, margin: 0, fontSize: '1.65rem', fontWeight: 800 }}>
            <PlayCircle size={27} style={{ color: '#38BDF8' }} />
            Article Media
          </h1>
          <p className="text-muted" style={{ margin: '0.2rem 0 0', fontSize: '0.9rem' }}>
            Podcasts, video lessons, playlists &amp; PDF guides
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flex: '1 1 260px', justifyContent: 'flex-end', flexWrap: 'wrap' }}>
          <MediaNotificationsBell />
          {user && (
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => setShowMyPlaylists(true)}
              style={{ padding: '0.48rem 0.9rem', fontSize: '0.84rem', whiteSpace: 'nowrap' }}
            >
              <ListMusic size={15} /> My Playlists
            </button>
          )}
          <div style={{ position: 'relative', flex: '1 1 200px', maxWidth: 300 }}>
          <Search size={16} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', opacity: 0.6 }} />
          <input
            className="input"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search lessons, podcasts..."
            style={{ width: '100%', paddingLeft: 36 }}
          />
          </div>
        </div>
      </div>

      {/* Filter Pills */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: '1.25rem' }}>
        {[
          { key: '', label: 'All' },
          { key: 'video', label: 'Videos' },
          { key: 'podcast', label: 'Podcasts' },
          { key: 'pdf', label: 'PDFs' },
          { key: 'playlists', label: 'Playlists' },
        ].map((chip) => (
          <button
            key={chip.key}
            className={`btn ${tab === chip.key && !selectedPlaylist ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => { setSelectedPlaylist(null); setTab(chip.key); }}
            style={{ padding: '0.42rem 0.95rem', fontSize: '0.86rem', borderRadius: 999 }}
          >
            {chip.key === 'playlists' && <ListMusic size={14} style={{ marginRight: 5 }} />}
            {chip.label}
          </button>
        ))}

        {selectedPlaylist && (
          <button
            className="btn btn-primary"
            onClick={() => setSelectedPlaylist(null)}
            style={{ padding: '0.42rem 0.95rem', fontSize: '0.86rem', borderRadius: 999 }}
          >
            {selectedPlaylist.title} ×
          </button>
        )}
      </div>

      <div style={{ marginBottom: '1rem' }}><AdSlot placement="media" limit={1} /></div>

      {!tab && !selectedPlaylist && !query.trim() && recommendations.length > 0 && (
        <section style={{ marginBottom: '1.6rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: '0.75rem' }}>
            <Sparkles size={17} style={{ color: '#38BDF8' }} />
            <h2 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800 }}>
              {recMode === 'for_you' ? 'For You' : 'Trending Now'}
            </h2>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '0.95rem' }}>
            {recommendations.slice(0, 4).map((rec) => (
              <Link
                key={`rec-${rec.id}`}
                to={`/media/${rec.id}`}
                className="card"
                style={{ padding: '0.6rem', borderRadius: 14, textDecoration: 'none', color: 'inherit', display: 'flex', flexDirection: 'column', gap: 7 }}
              >
                <MediaThumb item={rec} height={0} />
                <div style={{ fontWeight: 800, fontSize: '0.9rem', lineHeight: 1.3, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                  {rec.title}
                </div>
                <div className="text-muted" style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: '0.76rem' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                    <Play size={11} /> {formatViews(rec.views_count)}
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                    <Heart size={11} /> {formatViews(rec.likes_count)}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {loading ? (
        <LoadingState message="Loading Article Media..." />
      ) : tab === 'playlists' && !selectedPlaylist ? (
        playlists.length === 0 ? (
          <EmptyState title="No playlists yet" description="Series and grouped lessons created by the Article team will appear here." />
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '1.1rem' }}>
            {playlists.map((pl) => (
              <div
                key={pl.id}
                onClick={() => { setTab(''); setSelectedPlaylist(pl); }}
                className="card"
                style={{ cursor: 'pointer', padding: '0.75rem', borderRadius: 16, transition: 'transform 0.15s ease' }}
              >
                <div style={{ position: 'relative', aspectRatio: '16 / 9', borderRadius: 12, overflow: 'hidden', background: 'linear-gradient(135deg,#0f2a4a,#1d4ed8)', display: 'grid', placeItems: 'center', marginBottom: '0.7rem' }}>
                  {pl.cover_url ? (
                    <img src={pl.cover_url} alt={pl.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  ) : (
                    <ListMusic size={34} color="#fff" style={{ opacity: 0.9 }} />
                  )}
                  <span style={{ position: 'absolute', right: 10, bottom: 10, padding: '3px 9px', borderRadius: 6, background: 'rgba(2,8,20,0.85)', color: '#fff', fontSize: 12, fontWeight: 700 }}>
                    {pl.item_count} lessons
                  </span>
                </div>
                <div style={{ fontWeight: 800, fontSize: '1.02rem', marginBottom: 4 }}>{pl.title}</div>
                <div className="text-muted" style={{ fontSize: '0.82rem' }}>{pl.level} · {pl.author_name}</div>
              </div>
            ))}
          </div>
        )
      ) : items.length === 0 ? (
        <EmptyState title="No media yet" description="New podcasts, videos, and PDF guides will appear here soon." />
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(295px, 1fr))', gap: '1.35rem 1.1rem' }}>
          {items.map((item) => {
            const avatarLetter = (item.author_name || 'A').charAt(0).toUpperCase();
            const handleUrl = item.author_username ? `/@${item.author_username}` : null;
            return (
              <article key={item.id} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div
                  onClick={() => navigate(`/media/${item.id}`)}
                  style={{ cursor: 'pointer', position: 'relative' }}
                >
                  <MediaThumb item={item} height={0} />
                </div>

                {/* YouTube-style clean title + creator row (NO like button) */}
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, position: 'relative' }}>
                  {handleUrl ? (
                    <Link to={handleUrl} style={{ flexShrink: 0, textDecoration: 'none' }} title={`@${item.author_username}`}>
                      {item.author_avatar ? (
                        <img src={item.author_avatar} alt={item.author_name} style={{ width: 38, height: 38, borderRadius: '50%', objectFit: 'cover', display: 'block' }} />
                      ) : (
                        <div style={{ width: 38, height: 38, borderRadius: '50%', background: 'linear-gradient(135deg,#38bdf8,#2563eb)', display: 'grid', placeItems: 'center', fontWeight: 800, color: '#fff', fontSize: 15 }}>
                          {avatarLetter}
                        </div>
                      )}
                    </Link>
                  ) : (
                    <div style={{ width: 38, height: 38, borderRadius: '50%', flexShrink: 0, background: 'linear-gradient(135deg,#38bdf8,#2563eb)', display: 'grid', placeItems: 'center', fontWeight: 800, color: '#fff', fontSize: 15 }}>
                      {avatarLetter}
                    </div>
                  )}

                  <div style={{ flex: 1, minWidth: 0 }}>
                    <Link
                      to={`/media/${item.id}`}
                      style={{ textDecoration: 'none', color: 'inherit', fontWeight: 800, fontSize: '0.98rem', lineHeight: 1.3, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}
                    >
                      {item.title}
                    </Link>

                    <div className="text-muted" style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: '0.82rem', marginTop: 3, flexWrap: 'wrap' }}>
                      {handleUrl ? (
                        <Link to={handleUrl} style={{ color: 'inherit', textDecoration: 'none', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          {item.author_name}
                          {Boolean(Number(item.author_verified)) && <VerifiedBadge size={13} />}
                        </Link>
                      ) : (
                        <span style={{ fontWeight: 600 }}>{item.author_name}</span>
                      )}
                      {item.author_badge && (
                        <span style={{ fontSize: '0.68rem', fontWeight: 700, padding: '1px 6px', borderRadius: 999, background: 'rgba(56,189,248,0.16)', color: '#7dd3fc' }}>
                          {item.author_badge}
                        </span>
                      )}
                    </div>

                    <div className="text-muted" style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.8rem', marginTop: 2 }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                        <Play size={11} /> {formatViews(item.views_count)}
                      </span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                        <Heart size={11} /> {formatViews(item.likes_count)}
                      </span>
                      <span>·</span>
                      <span>{timeAgo(item.created_at)}</span>
                      {item.playlist_title && (
                        <>
                          <span>·</span>
                          <span style={{ color: '#7dd3fc', fontWeight: 600 }}>{item.playlist_title}</span>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Minimal 3-dot menu (Copy Link / Copy Embed) */}
                  <button
                    type="button"
                    aria-label="More options"
                    onClick={(e) => {
                      e.stopPropagation();
                      setMenuOpenId(menuOpenId === item.id ? null : item.id);
                    }}
                    style={{ background: 'none', border: 'none', color: 'inherit', opacity: 0.7, padding: 6, cursor: 'pointer', borderRadius: 8 }}
                  >
                    <MoreVertical size={18} />
                  </button>

                  {menuOpenId === item.id && (
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="card"
                      style={{ position: 'absolute', right: 0, top: 34, zIndex: 20, minWidth: 165, padding: 6, borderRadius: 12, boxShadow: '0 12px 30px rgba(0,0,0,0.45)', display: 'flex', flexDirection: 'column', gap: 2 }}
                    >
                      <button
                        className="btn btn-secondary"
                        style={{ justifyContent: 'flex-start', fontSize: '0.82rem', padding: '0.45rem 0.65rem' }}
                        onClick={() => { copyText(`${window.location.origin}/media/${item.id}`, 'Link copied!'); setMenuOpenId(null); }}
                      >
                        <Copy size={14} /> Copy Link
                      </button>
                      <button
                        className="btn btn-secondary"
                        style={{ justifyContent: 'flex-start', fontSize: '0.82rem', padding: '0.45rem 0.65rem' }}
                        onClick={() => { copyText(getIframeCode(item), 'Embed code copied!'); setMenuOpenId(null); }}
                      >
                        <Code2 size={14} /> Copy Embed
                      </button>
                      {user && (
                        <button
                          className="btn btn-secondary"
                          style={{ justifyContent: 'flex-start', fontSize: '0.82rem', padding: '0.45rem 0.65rem', color: '#F87171' }}
                          onClick={() => { setReportTarget({ type: 'media', id: item.id }); setMenuOpenId(null); }}
                        >
                          <Flag size={14} /> Report
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
      <CreatorPlaylistsModal open={showMyPlaylists} onClose={() => setShowMyPlaylists(false)} onChanged={loadMedia} />
      <ReportMediaModal target={reportTarget} onClose={() => setReportTarget(null)} />
    </div>
  );
}
