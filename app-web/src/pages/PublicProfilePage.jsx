import React, { useEffect, useState } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { Crown, Flame, Award, MessageSquare, BookOpen, PenTool, Sparkles, ArrowLeft, Lock, PlayCircle, ListMusic } from 'lucide-react';
import { apiRequest } from '../api/client';
import { VerifiedBadge } from '../components/VerifiedBadge';
import { LoadingState } from '../components/UI';
import { getGradientObj, getPatternBgStyle, StatusIcon } from '../utils/premiumTheme';
import { useAuth } from '../context/AuthContext';
import { CreatorPlaylistsModal } from '../components/CreatorPlaylistsModal';

export function PublicProfilePage({ handleUsername }) {
  const params = useParams();
  const raw = handleUsername || params.username || '';
  const username = raw.replace(/^@/, '');
  const { user: me } = useAuth();
  const navigate = useNavigate();

  const CHANNEL_ALIASES = [
    'article', 'articlenews', 'articleplatform', 'articleai',
    'articlekids', 'kidsarticle', 'kidsarticleonline', 'articleonline', 'uzarticleonline',
  ];
  const isChannelAlias = CHANNEL_ALIASES.includes(username.toLowerCase());

  const [state, setState] = useState({ loading: true, error: '', data: null });
  const [creatorMedia, setCreatorMedia] = useState({ loaded: false, requires_auth: false, count: 0, items: [], playlists: [], is_owner: false });
  const [showPlaylistsModal, setShowPlaylistsModal] = useState(false);

  useEffect(() => {
    if (isChannelAlias) {
      navigate('/suhbat?to=article', { replace: true });
      return;
    }
    setState({ loading: true, error: '', data: null });
    apiRequest(`/public-profile/${encodeURIComponent(username)}`)
      .then((res) => setState({ loading: false, error: '', data: res }))
      .catch((err) => setState({ loading: false, error: err.message || 'User not found', data: null }));
  }, [username, isChannelAlias, navigate]);

  const loadCreatorMedia = () => {
    if (isChannelAlias || !username) return;
    apiRequest(`/media/by-user/${encodeURIComponent(username)}`)
      .then((res) => setCreatorMedia({
        loaded: true,
        requires_auth: Boolean(res?.requires_auth),
        count: Number(res?.count || 0),
        items: res?.items || [],
        playlists: res?.playlists || [],
        is_owner: Boolean(res?.is_owner),
      }))
      .catch(() => setCreatorMedia({ loaded: true, requires_auth: !me, count: 0, items: [], playlists: [], is_owner: false }));
  };

  useEffect(() => {
    loadCreatorMedia();
  }, [username, isChannelAlias, me]);

    if (state.loading) return <LoadingState />;

  if (state.error || !state.data) {
    return (
      <div style={{ minHeight: '75vh', display: 'grid', placeItems: 'center', padding: '1.5rem' }}>
        <div className="card" style={{ maxWidth: 440, width: '100%', textAlign: 'center', padding: '2rem' }}>
          <h2 style={{ marginBottom: '0.5rem' }}>@{username} topilmadi</h2>
          <p className="text-muted" style={{ marginBottom: '1.25rem' }}>{state.error}</p>
          <Link to="/" className="btn btn-primary"><ArrowLeft size={16} /> Bosh sahifaga qaytish</Link>
        </div>
      </div>
    );
  }

  if (!state.data.is_premium_profile) {
    return (
      <div style={{ minHeight: '75vh', display: 'grid', placeItems: 'center', padding: '1.5rem' }}>
        <div className="card" style={{ maxWidth: 460, width: '100%', textAlign: 'center', padding: '2rem' }}>
          <div style={{ fontSize: '2.2rem', marginBottom: '0.5rem' }}>👑</div>
          <h2 style={{ marginBottom: '0.4rem' }}>{state.data.display_name} (@{state.data.username})</h2>
          <p className="text-muted" style={{ marginBottom: '1.25rem' }}>
            Shaxsiy public havola (<code>uzarticle.online/@{state.data.username}</code>) faqat <strong>Premium</strong> foydalanuvchilar uchun faol.
          </p>
          <div className="flex justify-center gap-2" style={{ flexWrap: 'wrap' }}>
            <Link to="/wallet" className="btn btn-primary"><Crown size={16} /> Activate Premium</Link>
            <Link to="/" className="btn btn-outline">Home</Link>
          </div>
        </div>
      </div>
    );
  }

  const p = state.data.profile;
  const grad = getGradientObj(p.premium_gradient) || {
    bg: 'linear-gradient(135deg, #0B1F3A 0%, #1E4273 100%)',
    text: '#FFFFFF',
    sub: '#CBD5E1',
  };
  const patStyle = getPatternBgStyle(p.premium_pattern);

  return (
    <div style={{ minHeight: '85vh', display: 'grid', placeItems: 'center', padding: '1.5rem' }}>
      <div
        className="card"
        style={{
          maxWidth: 520,
          width: '100%',
          background: grad.bg,
          color: grad.text,
          border: 'none',
          overflow: 'hidden',
          position: 'relative',
          padding: '2rem 1.5rem',
          boxShadow: '0 20px 50px rgba(15, 23, 42, 0.25)',
        }}
      >
        {p.premium_pattern && (
          <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', ...patStyle }} />
        )}

        <div style={{ position: 'relative', zIndex: 1, textAlign: 'center' }}>
          <div style={{ position: 'relative', width: 96, height: 96, margin: '0 auto 0.9rem' }}>
            {p.avatar_url ? (
              <img
                src={p.avatar_url}
                alt={p.display_name}
                style={{ width: 96, height: 96, borderRadius: '50%', objectFit: 'cover', border: '3px solid rgba(255,255,255,0.85)' }}
              />
            ) : (
              <div
                style={{
                  width: 96,
                  height: 96,
                  borderRadius: '50%',
                  background: 'rgba(255,255,255,0.2)',
                  color: '#fff',
                  display: 'grid',
                  placeItems: 'center',
                  fontSize: '2.2rem',
                  fontWeight: 800,
                  border: '3px solid rgba(255,255,255,0.85)',
                }}
              >
                {p.display_name?.[0]?.toUpperCase() || 'A'}
              </div>
            )}
          </div>

          <div className="flex items-center justify-center gap-2" style={{ flexWrap: 'wrap' }}>
            <h1 style={{ fontSize: '1.55rem', margin: 0, color: grad.text }}>{p.display_name}</h1>
            {p.is_verified && <VerifiedBadge size={20} />}
            <StatusIcon user={p} size={22} />
          </div>

          <div style={{ color: grad.sub, fontSize: '0.92rem', marginTop: '0.25rem' }}>
            @{p.username} · {p.role === 'super_admin' ? 'Owner' : p.role} · Target Band {p.target_band || '7.0'}
          </div>

          {p.bio && (
            <p style={{ color: grad.text, opacity: 0.92, margin: '0.85rem auto 0', maxWidth: 420, fontSize: '0.93rem' }}>
              {p.bio}
            </p>
          )}

          <div className="flex justify-center gap-2 mt-4" style={{ flexWrap: 'wrap' }}>
            <span className="badge" style={{ background: 'rgba(255,255,255,0.18)', color: '#fff' }}>
              <Sparkles size={13} /> Level {p.current_level} ({p.total_xp} XP)
            </span>
            <span className="badge" style={{ background: 'rgba(255,255,255,0.18)', color: '#fff' }}>
              <Flame size={13} /> {p.current_streak}d Streak
            </span>
            <span className="badge" style={{ background: 'rgba(255,255,255,0.18)', color: '#fff' }}>
              <Award size={13} /> {p.achievements_count} Badges
            </span>
          </div>

          <div className="grid grid-2 mt-4" style={{ gap: '0.6rem', background: 'rgba(0,0,0,0.18)', borderRadius: 12, padding: '0.85rem' }}>
            <div>
              <div style={{ fontSize: '1.2rem', fontWeight: 700 }}>{p.articles_completed}</div>
              <div style={{ fontSize: '0.78rem', color: grad.sub, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <BookOpen size={12} /> Articles Read
              </div>
            </div>
            <div>
              <div style={{ fontSize: '1.2rem', fontWeight: 700 }}>{p.writings_submitted}</div>
              <div style={{ fontSize: '0.78rem', color: grad.sub, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <PenTool size={12} /> Essays Graded
              </div>
            </div>
          </div>


          <div className="flex justify-center gap-2 mt-4" style={{ flexWrap: 'wrap' }}>
            {me ? (
              <button
                type="button"
                className="btn"
                style={{ background: '#fff', color: '#0B1F3A', fontWeight: 700 }}
                onClick={() => navigate(`/suhbat?to=${encodeURIComponent(p.username)}`)}
              >
                <MessageSquare size={16} /> Xabar yozish
              </button>
            ) : (
              <Link to="/auth" className="btn" style={{ background: '#fff', color: '#0B1F3A', fontWeight: 700 }}>
                <MessageSquare size={16} /> Article ga kirish
              </Link>
            )}
            <Link to="/" className="btn" style={{ background: 'rgba(255,255,255,0.18)', color: '#fff', border: '1px solid rgba(255,255,255,0.3)' }}>
              Open Article
            </Link>
          </div>
        </div>
      </div>

      {/* Creator Media & PDFs Section (Auth-Gated for Guests) */}
      {creatorMedia.loaded && (creatorMedia.count > 0 || creatorMedia.requires_auth || creatorMedia.is_owner) && (
        <div className="card mt-4" style={{ width: '100%', maxWidth: 520, margin: '1rem auto 0', padding: '1.25rem', borderRadius: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: '0.75rem' }}>
            <h3 style={{ margin: 0, fontSize: '1.06rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: 8 }}>
              <PlayCircle size={20} style={{ color: '#38BDF8' }} />
              Lessons, Podcasts &amp; PDFs
            </h3>
            {creatorMedia.is_owner && (
              <button
                type="button"
                className="btn btn-outline"
                style={{ padding: '0.32rem 0.7rem', fontSize: '0.78rem' }}
                onClick={() => setShowPlaylistsModal(true)}
              >
                <ListMusic size={14} /> Manage Playlists
              </button>
            )}
          </div>

          {creatorMedia.requires_auth ? (
            <div style={{ textAlign: 'center', padding: '1.15rem 0.75rem', borderRadius: 12, background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.1)' }}>
              <Lock size={24} style={{ color: '#FBBF24', marginBottom: 8 }} />
              <p className="text-muted" style={{ margin: '0 0 12px', fontSize: '0.9rem' }}>
                Sign in to view this creator&apos;s uploaded PDFs, podcasts, and video lessons.
              </p>
              <Link to="/auth" className="btn btn-primary">
                Sign In to View
              </Link>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {creatorMedia.items.map((m) => (
                <Link
                  key={m.id}
                  to={`/media/${m.id}`}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                    padding: '0.68rem 0.85rem',
                    borderRadius: 12,
                    background: 'rgba(255,255,255,0.04)',
                    border: '1px solid rgba(255,255,255,0.08)',
                    textDecoration: 'none',
                    color: 'inherit',
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 700, fontSize: '0.92rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {m.title}
                    </div>
                    <div className="text-muted" style={{ fontSize: '0.77rem' }}>
                      {String(m.media_type).toUpperCase()} · {m.level}{m.playlist_title ? ` · ${m.playlist_title}` : ''}
                    </div>
                  </div>
                  <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#38BDF8', flexShrink: 0 }}>Open →</span>
                </Link>
              ))}
            </div>
          )}
        </div>
      )}
      <CreatorPlaylistsModal open={showPlaylistsModal} onClose={() => setShowPlaylistsModal(false)} onChanged={loadCreatorMedia} />
    </div>
  );
}
