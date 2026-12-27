import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Flame,
  Award,
  BookOpen,
  Target,
  ArrowRight,
  Sparkles,
  PlayCircle,
  MessageSquare,
  Bot,
  Layers,
  Disc,
  Megaphone,
  Gamepad2,
  Baby,
  RefreshCw,
  CheckCircle2,
  Circle,
  Trophy,
  Play,
} from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useT } from '../i18n/translations';
import { LoadingState } from '../components/UI';
import { VerifiedBadge } from '../components/VerifiedBadge';
import { AdSlot } from '../components/AdSlot';
import { MediaThumb, formatViews, timeAgo } from './MediaPage';

const QUICK_LINKS = [
  { to: '/learn', label: 'Learn', icon: BookOpen, color: '#2563EB' },
  { to: '/media', label: 'Media', icon: PlayCircle, color: '#0284C7' },
  { to: '/ai', label: 'AI Chat', icon: Bot, color: '#7C3AED' },
  { to: '/flashcards', label: 'Cards', icon: Layers, color: '#059669' },
  { to: '/suhbat', label: 'Chats', icon: MessageSquare, color: '#0891B2' },
  { to: '/wheel', label: 'Wheel', icon: Disc, color: '#D97706' },
  { href: 'https://game.uzarticle.online', label: 'Game Arena', icon: Gamepad2, color: '#E11D48' },
  { href: 'https://kids.uzarticle.online', label: 'Kids', icon: Baby, color: '#EA580C' },
];

export function DashboardPage() {
  const { uiLang } = useAuth();
  const t = useT(uiLang);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [news, setNews] = useState([]);
  const [latestMedia, setLatestMedia] = useState([]);
  const [engagement, setEngagement] = useState(null);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [dashRes, newsRes, mediaRes, engRes] = await Promise.allSettled([
        apiRequest('/profile/dashboard'),
        apiRequest('/suhbat/channel'),
        apiRequest('/media'),
        apiRequest('/engagement/state'),
      ]);

      if (dashRes.status === 'fulfilled' && dashRes.value) {
        setData(dashRes.value);
      } else {
        setError('Could not load your dashboard right now.');
      }

      if (newsRes.status === 'fulfilled' && newsRes.value) {
        const posts = newsRes.value.posts || newsRes.value.items || [];
        setNews(Array.isArray(posts) ? posts.slice(0, 3) : []);
      }

      if (mediaRes.status === 'fulfilled' && mediaRes.value) {
        const mItems = mediaRes.value.items || [];
        setLatestMedia(Array.isArray(mItems) ? mItems.slice(0, 4) : []);
      }

      if (engRes.status === 'fulfilled' && engRes.value) {
        setEngagement(engRes.value);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadDashboard(); }, [loadDashboard]);

  if (loading) return <LoadingState message="Loading dashboard..." />;
  if (!data) {
    return (
      <div className="card" style={{ maxWidth: 460, margin: '3rem auto', textAlign: 'center', padding: '2rem', borderRadius: 16 }}>
        <h3 style={{ marginBottom: 8 }}>Unable to load Dashboard</h3>
        <p className="text-muted" style={{ fontSize: '0.9rem', marginBottom: 16 }}>{error || 'Please try again.'}</p>
        <button type="button" className="btn btn-primary" onClick={loadDashboard}>
          <RefreshCw size={15} /> Retry
        </button>
      </div>
    );
  }

  const u = data.user || {};
  const xp = u.xp_progress || { level: 1, total_xp: 0, progress_percent: 0, xp_needed_next: 100 };
  const avatarLetter = (u.display_name || u.username || 'A').charAt(0).toUpperCase();
  const unlockedCount = (data.achievements || []).filter((a) => a.unlocked_at).length;
  const totalAch = (data.achievements || []).length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem', paddingBottom: '4rem' }}>
      <style>{`
        .dash-stats-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 0.75rem;
        }
        @media (min-width: 900px) {
          .dash-stats-grid {
            grid-template-columns: repeat(4, minmax(0, 1fr));
          }
        }
        .dash-quick-grid {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 0.6rem;
        }
        @media (min-width: 900px) {
          .dash-quick-grid {
            grid-template-columns: repeat(8, minmax(0, 1fr));
          }
        }
      `}</style>

      {/* Hero Greeting + XP */}
      <div
        className="card"
        style={{
          background: 'radial-gradient(circle at 85% 15%, rgba(56,189,248,0.25), transparent 52%), linear-gradient(135deg, #0B1F3A 0%, #17345E 100%)',
          color: '#fff',
          border: 'none',
          borderRadius: 18,
          padding: '1.25rem',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, minWidth: 0 }}>
            <Link to={u.username ? `/@${u.username}` : '/profile'} style={{ textDecoration: 'none', flexShrink: 0 }}>
              {u.avatar_url ? (
                <img src={u.avatar_url} alt={u.display_name} style={{ width: 54, height: 54, borderRadius: '50%', objectFit: 'cover', border: '2px solid rgba(255,255,255,0.75)' }} />
              ) : (
                <div style={{ width: 54, height: 54, borderRadius: '50%', background: 'linear-gradient(135deg,#38bdf8,#2563eb)', display: 'grid', placeItems: 'center', fontWeight: 800, fontSize: '1.35rem', color: '#fff', border: '2px solid rgba(255,255,255,0.55)' }}>
                  {avatarLetter}
                </div>
              )}
            </Link>
            <div style={{ minWidth: 0 }}>
              <span className="badge" style={{ background: 'rgba(255,255,255,0.16)', color: '#fff', marginBottom: 4, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <Sparkles size={12} /> {t.level} {xp.level}
              </span>
              <h1 style={{ color: '#fff', margin: 0, fontSize: '1.3rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                {t.welcomeBack}, {u.display_name || u.username}!
                {Boolean(Number(u.is_verified)) && <VerifiedBadge size={17} />}
              </h1>
              <p style={{ color: '#CBD5E1', margin: '2px 0 0', fontSize: '0.82rem' }}>
                {xp.xp_needed_next} XP to Level {xp.level + 1} · {xp.total_xp} total XP
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8 }}>
            <Link to="/learn" className="btn btn-primary" style={{ background: '#38BDF8', color: '#041326', border: 'none', fontWeight: 800, fontSize: '0.84rem', padding: '0.45rem 0.9rem' }}>
              <BookOpen size={15} /> Learn
            </Link>
            <Link to="/media" className="btn btn-outline" style={{ background: 'rgba(255,255,255,0.12)', color: '#fff', borderColor: 'rgba(255,255,255,0.28)', fontSize: '0.84rem', padding: '0.45rem 0.9rem' }}>
              <PlayCircle size={15} /> Media
            </Link>
          </div>
        </div>
        <div className="progress-track mt-3" style={{ background: 'rgba(255,255,255,0.16)', height: 7, borderRadius: 999 }}>
          <div className="progress-fill" style={{ width: `${xp.progress_percent}%`, background: '#38BDF8', borderRadius: 999 }} />
        </div>
      </div>

      {/* 2x2 Mobile / 4x1 Desktop Stats */}
      <div className="dash-stats-grid">
        <div className="card" style={{ padding: '0.9rem', borderRadius: 14 }}>
          <div className="text-muted" style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.8rem' }}><Flame size={15} color="#D97706" /> {t.streak}</div>
          <div style={{ fontSize: '1.35rem', fontWeight: 800, marginTop: 4 }}>{u.current_streak || 0}d</div>
        </div>
        <div className="card" style={{ padding: '0.9rem', borderRadius: 14 }}>
          <div className="text-muted" style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.8rem' }}><Target size={15} color="#059669" /> {t.accuracy}</div>
          <div style={{ fontSize: '1.35rem', fontWeight: 800, marginTop: 4 }}>{u.accuracy_percent || 0}%</div>
        </div>
        <div className="card" style={{ padding: '0.9rem', borderRadius: 14 }}>
          <div className="text-muted" style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.8rem' }}><BookOpen size={15} color="#2563EB" /> {t.articlesDone}</div>
          <div style={{ fontSize: '1.35rem', fontWeight: 800, marginTop: 4 }}>{u.articles_completed || 0}</div>
        </div>
        <div className="card" style={{ padding: '0.9rem', borderRadius: 14 }}>
          <div className="text-muted" style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.8rem' }}><Award size={15} color="#7C3AED" /> Badges</div>
          <div style={{ fontSize: '1.35rem', fontWeight: 800, marginTop: 4 }}>{unlockedCount} / {totalAch}</div>
        </div>
      </div>

      {/* Quick Access */}
      <div className="dash-quick-grid">
        {QUICK_LINKS.map((item) => {
          const Icon = item.icon;
          const inner = (
            <div
              className="card"
              style={{
                padding: '0.7rem 0.4rem',
                borderRadius: 13,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 5,
                textAlign: 'center',
              }}
            >
              <div style={{ width: 34, height: 34, borderRadius: 10, background: `${item.color}18`, color: item.color, display: 'grid', placeItems: 'center' }}>
                <Icon size={18} />
              </div>
              <span style={{ fontSize: '0.72rem', fontWeight: 700, lineHeight: 1.1 }}>{item.label}</span>
            </div>
          );
          return item.href ? (
            <a key={item.label} href={item.href} target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'none', color: 'inherit' }}>
              {inner}
            </a>
          ) : (
            <Link key={item.label} to={item.to} style={{ textDecoration: 'none', color: 'inherit' }}>
              {inner}
            </Link>
          );
        })}
      </div>

      {/* Server-backed Continue Watching + Today's Goal */}
      {engagement && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '0.85rem' }}>
          {engagement.continue_media && (
            <Link
              to={`/media/${engagement.continue_media.id}`}
              className="card"
              style={{
                padding: '0.95rem 1rem',
                borderRadius: 14,
                textDecoration: 'none',
                color: 'inherit',
                border: '1px solid rgba(14,165,233,0.32)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
              }}
            >
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 10, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#0284C7', marginBottom: 3 }}>
                  Continue {engagement.continue_media.media_type === 'pdf' ? 'Reading' : engagement.continue_media.media_type === 'podcast' ? 'Listening' : 'Watching'}
                </div>
                <div style={{ fontWeight: 800, fontSize: '0.92rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {engagement.continue_media.title}
                </div>
              </div>
              <span className="btn btn-primary" style={{ padding: '0.4rem 0.78rem', fontSize: '0.8rem', flexShrink: 0 }}>
                <Play size={13} fill="#fff" /> Resume
              </span>
            </Link>
          )}

          {engagement.daily && (() => {
            const goals = [
              { key: 'media', label: 'Open 1 Media Lesson', done: engagement.daily.media, to: '/media' },
              { key: 'read', label: 'Read 1 Article', done: engagement.daily.read, to: '/learn' },
              { key: 'cards', label: 'Review Flashcards', done: engagement.daily.cards, to: '/flashcards' },
            ];
            const doneCount = goals.filter((g) => g.done).length;
            const pct = Math.round((doneCount / goals.length) * 100);
            return (
              <div className="card" style={{ padding: '0.95rem 1rem', borderRadius: 14 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
                  <strong style={{ fontSize: '0.9rem' }}>Today&apos;s Goal</strong>
                  <span style={{ fontSize: '0.78rem', fontWeight: 800, color: doneCount === 3 ? '#059669' : '#0284C7' }}>
                    {doneCount === 3 ? '🎉 Day Complete!' : `${doneCount}/3 done`}
                  </span>
                </div>
                <div style={{ height: 5, borderRadius: 999, background: 'rgba(148,163,184,0.22)', overflow: 'hidden', marginBottom: 8 }}>
                  <div style={{ height: '100%', width: `${pct}%`, background: doneCount === 3 ? '#10B981' : '#0284C7', transition: 'width 0.3s ease' }} />
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  {goals.map((g) => (
                    <Link key={g.key} to={g.to} style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: '0.8rem', textDecoration: 'none', color: 'inherit', opacity: g.done ? 0.65 : 1 }}>
                      {g.done ? <CheckCircle2 size={15} color="#10B981" /> : <Circle size={15} color="#94A3B8" />}
                      <span style={{ textDecoration: g.done ? 'line-through' : 'none' }}>{g.label}</span>
                    </Link>
                  ))}
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {/* Compact Top 3 Mini-Leaderboard */}
      {Array.isArray(engagement?.top_learners) && engagement.top_learners.length > 0 && (
        <section className="card" style={{ padding: '0.95rem 1rem', borderRadius: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
            <h3 style={{ margin: 0, fontSize: '0.98rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: 6 }}>
              <Trophy size={17} color="#D97706" /> Top Learners
            </h3>
            <Link to="/leaderboard" style={{ fontSize: '0.78rem', fontWeight: 700, color: '#0284C7', textDecoration: 'none' }}>
              Full board →
            </Link>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 8 }}>
            {engagement.top_learners.map((ln, idx) => (
              <Link
                key={ln.id}
                to={ln.username ? `/@${ln.username}` : '/leaderboard'}
                style={{
                  textDecoration: 'none',
                  color: 'inherit',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '0.55rem 0.7rem',
                  borderRadius: 12,
                  border: '1px solid rgba(148,163,184,0.2)',
                }}
              >
                <span style={{ fontWeight: 900, fontSize: '0.86rem', color: idx === 0 ? '#D97706' : idx === 1 ? '#64748B' : '#B45309', width: 20 }}>
                  #{idx + 1}
                </span>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ fontWeight: 700, fontSize: '0.82rem', display: 'flex', alignItems: 'center', gap: 4, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {ln.display_name || ln.username}
                    {Boolean(Number(ln.is_verified)) && <VerifiedBadge size={12} />}
                  </div>
                  <div className="text-muted" style={{ fontSize: '0.72rem' }}>{Number(ln.total_xp || 0).toLocaleString()} XP</div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Sponsored / Promo Banner */}
      <AdSlot placement="dashboard" limit={1} />

      {/* Latest News (@article Channel) */}
      <section className="card" style={{ padding: '1rem', borderRadius: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10, gap: 8 }}>
          <h3 style={{ margin: 0, fontSize: '1.02rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: 7 }}>
            <Megaphone size={18} style={{ color: '#0284C7' }} /> Latest News
          </h3>
          <Link to="/suhbat?to=article" style={{ fontSize: '0.8rem', fontWeight: 700, color: '#0284C7', textDecoration: 'none' }}>
            View all →
          </Link>
        </div>

        {news.length === 0 ? (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap', padding: '0.65rem 0.8rem', borderRadius: 12, background: 'rgba(148,163,184,0.09)' }}>
            <span className="text-muted" style={{ fontSize: '0.84rem' }}>Follow official announcements and updates on Telegram.</span>
            <a href="https://t.me/UzArticleOnline" target="_blank" rel="noopener noreferrer" className="btn btn-outline" style={{ fontSize: '0.78rem', padding: '0.35rem 0.7rem', textDecoration: 'none' }}>
              t.me/UzArticleOnline
            </a>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {news.map((post) => {
              const text = String(post.content || post.body || post.message || post.title || '').replace(/\s+/g, ' ').trim();
              return (
                <Link
                  key={post.id}
                  to="/suhbat?to=article"
                  style={{
                    textDecoration: 'none',
                    color: 'inherit',
                    padding: '0.7rem 0.85rem',
                    borderRadius: 12,
                    border: '1px solid rgba(148,163,184,0.2)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 10,
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    {post.title && <div style={{ fontWeight: 700, fontSize: '0.88rem', marginBottom: 2 }}>{post.title}</div>}
                    <div className="text-muted" style={{ fontSize: '0.81rem', overflow: 'hidden', textOverflow: 'ellipsis', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>
                      {text}
                    </div>
                  </div>
                  <span className="text-muted" style={{ fontSize: '0.72rem', whiteSpace: 'nowrap', flexShrink: 0 }}>
                    {timeAgo(post.created_at)}
                  </span>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      {/* Latest in Article Media */}
      {latestMedia.length > 0 && (
        <section>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
            <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: 7 }}>
              <PlayCircle size={19} style={{ color: '#0284C7' }} /> Latest in Article Media
            </h3>
            <Link to="/media" style={{ fontSize: '0.8rem', fontWeight: 700, color: '#0284C7', textDecoration: 'none' }}>
              See all →
            </Link>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '0.9rem' }}>
            {latestMedia.map((m) => (
              <Link key={m.id} to={`/media/${m.id}`} style={{ textDecoration: 'none', color: 'inherit', display: 'flex', flexDirection: 'column', gap: 6 }}>
                <MediaThumb item={m} height={0} />
                <div style={{ fontWeight: 700, fontSize: '0.88rem', lineHeight: 1.3 }}>{m.title}</div>
                <div className="text-muted" style={{ fontSize: '0.75rem' }}>
                  {m.author_name} · {formatViews(m.views_count)} views
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Recommended Next */}
      {(data.recommendations || []).length > 0 && (
        <section className="card" style={{ padding: '1rem', borderRadius: 16 }}>
          <h3 style={{ margin: '0 0 0.75rem', fontSize: '1.02rem', fontWeight: 800 }}>{t.recommendedNext}</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 8 }}>
            {data.recommendations.map((rec, idx) => (
              <Link
                key={idx}
                to={rec.target === '/writing' ? '/learn' : rec.target}
                style={{
                  textDecoration: 'none',
                  color: 'inherit',
                  padding: '0.75rem 0.9rem',
                  borderRadius: 12,
                  border: '1px solid rgba(148,163,184,0.22)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 10,
                }}
              >
                <div>
                  <span style={{ fontSize: 10, fontWeight: 800, textTransform: 'uppercase', padding: '2px 7px', borderRadius: 999, background: 'rgba(37,99,235,0.12)', color: '#2563EB', display: 'inline-block', marginBottom: 4 }}>
                    {rec.module}
                  </span>
                  <div style={{ fontSize: '0.84rem' }}>{rec.reason}</div>
                </div>
                <ArrowRight size={17} color="#2563EB" style={{ flexShrink: 0 }} />
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
