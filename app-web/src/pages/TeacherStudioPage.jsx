import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Clapperboard,
  KeyRound,
  Plus,
  Copy,
  Trash2,
  Power,
  Eye,
  Heart,
  PlayCircle,
  Code2,
  ShieldCheck,
  ExternalLink,
  AlertTriangle,
  Check,
  Send,
} from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { LoadingState, EmptyState } from '../components/UI';
import { formatViews, timeAgo, MediaThumb } from './MediaPage';
import { ActionAnim } from '../components/ActionAnim';

export function TeacherStudioPage() {
  const { user } = useAuth();
  const { addToast } = useToast();

  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState([]);
  const [playlists, setPlaylists] = useState([]);
  const [keys, setKeys] = useState([]);

  const [newLabel, setNewLabel] = useState('');
  const [newDomains, setNewDomains] = useState('');
  const [creatingKey, setCreatingKey] = useState(false);
  const [freshKey, setFreshKey] = useState(null);
  const [copiedId, setCopiedId] = useState(null);
  const [syncingBot, setSyncingBot] = useState(false);

  const isAdmin = ['admin', 'super_admin', 'moderator'].includes(user?.role);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [studioRes, keysRes] = await Promise.all([
        apiRequest('/media/my-studio'),
        apiRequest('/media/embed-keys'),
      ]);
      setItems(studioRes?.items || []);
      setPlaylists(studioRes?.playlists || []);
      setKeys(keysRes?.keys || []);
    } catch {
      addToast('Could not load Teacher Studio data.', 'error');
    } finally {
      setLoading(false);
    }
  }, [addToast]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const copyText = async (text, msg, id = null) => {
    try {
      await navigator.clipboard.writeText(text);
      addToast(msg, 'success');
      if (id !== null) {
        setCopiedId(id);
        setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
      }
    } catch {
      addToast('Copy failed.', 'error');
    }
  };

  const handleCreateKey = async (e) => {
    e.preventDefault();
    if (creatingKey) return;
    setCreatingKey(true);
    try {
      const res = await apiRequest('/media/embed-keys', {
        method: 'POST',
        body: {
          label: newLabel.trim() || 'Website Embed',
          allowed_domains: newDomains.trim(),
        },
      });
      setFreshKey(res);
      setNewLabel('');
      setNewDomains('');
      setKeys((prev) => [
        {
          id: res.id,
          label: res.label,
          key_prefix: res.key_prefix,
          allowed_domains: res.allowed_domains,
          daily_limit: res.daily_limit,
          is_active: res.is_active,
          created_at: new Date().toISOString(),
        },
        ...prev,
      ]);
      addToast('Embed API key created.', 'success');
    } catch (err) {
      addToast(err?.message || 'Could not create embed key.', 'error');
    } finally {
      setCreatingKey(false);
    }
  };

  const handleToggleKey = async (keyRow) => {
    const nextState = Number(keyRow.is_active) ? 0 : 1;
    try {
      await apiRequest(`/media/embed-keys/${keyRow.id}`, {
        method: 'PATCH',
        body: { is_active: nextState },
      });
      setKeys((prev) =>
        prev.map((k) => (k.id === keyRow.id ? { ...k, is_active: nextState } : k))
      );
      addToast(nextState ? 'Embed key enabled.' : 'Embed key disabled.', 'success');
    } catch {
      addToast('Failed to update embed key.', 'error');
    }
  };

  const handleDeleteKey = async (keyRow) => {
    if (!window.confirm(`Revoke and delete "${keyRow.label}"?`)) return;
    try {
      await apiRequest(`/media/embed-keys/${keyRow.id}`, {
        method: 'DELETE',
      });
      setKeys((prev) => prev.filter((k) => k.id !== keyRow.id));
      if (freshKey?.id === keyRow.id) setFreshKey(null);
      addToast('Embed key revoked.', 'success');
    } catch {
      addToast('Failed to delete embed key.', 'error');
    }
  };

  const getEmbedSnippet = (item) => {
    const base = item.embed_url || `${window.location.origin}/media/${item.id}`;
    const sep = base.includes('?') ? '&' : '?';
    const src = freshKey?.key ? `${base}${sep}api_key=${freshKey.key}` : `${base}${sep}api_key=YOUR_EMBED_KEY`;
    return `<iframe src="${src}" title="${String(item.title || '').replace(/"/g, '')}" width="100%" height="${item.media_type === 'video' ? 400 : 190}" style="border:0;border-radius:14px;overflow:hidden;" allow="fullscreen"></iframe>`;
  };

  const handleSyncToBot = async () => {
    if (syncingBot) return;
    setSyncingBot(true);
    try {
      const pubRes = await apiRequest('/media');
      const allItems = pubRes?.items || items;
      const resp = await fetch('https://broken-pine-cdf9.toshpolatovm71.workers.dev/sync/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items: allItems }),
      });
      const json = await resp.json().catch(() => ({}));
      if (!resp.ok || !json.success) {
        addToast(json.error || 'Bot sync failed.', 'error');
      } else {
        addToast(`Synced ${json.synced} lessons to @UzArticleBot!`, 'success');
      }
    } catch {
      addToast('Could not reach bot bridge worker.', 'error');
    } finally {
      setSyncingBot(false);
    }
  };

  const totalViews = items.reduce((sum, it) => sum + (Number(it.views_count) || 0), 0);
  const totalLikes = items.reduce((sum, it) => sum + (Number(it.likes_count) || 0), 0);

  if (loading) return <LoadingState message="Loading Teacher Studio..." />;

  return (
    <div style={{ maxWidth: 1120, margin: '0 auto', padding: '0.75rem 0 4rem' }}>
      {/* Header */}
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.9rem', marginBottom: '1.25rem' }}>
        <div>
          <h1 style={{ display: 'flex', alignItems: 'center', gap: 10, margin: 0, fontSize: '1.65rem', fontWeight: 800 }}>
            <Clapperboard size={27} style={{ color: '#38BDF8' }} />
            Teacher Studio
          </h1>
          <p className="text-muted" style={{ margin: '0.2rem 0 0', fontSize: '0.9rem' }}>
            Manage your lessons, monitor views &amp; likes, and control external embed API keys
          </p>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {isAdmin && (
            <button
              type="button"
              className="btn btn-outline"
              onClick={handleSyncToBot}
              disabled={syncingBot}
              style={{ fontSize: '0.84rem', padding: '0.45rem 0.9rem' }}
            >
              <Send size={15} /> {syncingBot ? 'Syncing...' : 'Sync to Bot'}
            </button>
          )}
          <Link to="/media" className="btn btn-outline" style={{ fontSize: '0.84rem', padding: '0.45rem 0.9rem' }}>
            <PlayCircle size={15} /> Open Media Hub
          </Link>
          {isAdmin && (
            <Link to="/admin" className="btn btn-secondary" style={{ fontSize: '0.84rem', padding: '0.45rem 0.9rem' }}>
              <ShieldCheck size={15} /> Admin Panel
            </Link>
          )}
        </div>
      </div>

      {/* Stats Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '0.85rem', marginBottom: '1.5rem' }}>
        {[
          { label: 'My Media', value: formatViews(items.length), icon: PlayCircle, color: '#38BDF8' },
          { label: 'Total Views', value: formatViews(totalViews), icon: Eye, color: '#818CF8' },
          { label: 'Total Likes', value: formatViews(totalLikes), icon: Heart, color: '#F43F5E' },
          { label: 'Embed Keys', value: `${keys.length} / 10`, icon: KeyRound, color: '#10B981' },
        ].map((stat) => {
          const Icon = stat.icon;
          return (
            <div key={stat.label} className="card" style={{ padding: '1rem 1.1rem', borderRadius: 14, display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{ width: 42, height: 42, borderRadius: 12, background: `${stat.color}20`, display: 'grid', placeItems: 'center', color: stat.color, flexShrink: 0 }}>
                <Icon size={20} />
              </div>
              <div>
                <div style={{ fontSize: '1.3rem', fontWeight: 800, lineHeight: 1.15 }}>{stat.value}</div>
                <div className="text-muted" style={{ fontSize: '0.78rem', fontWeight: 600 }}>{stat.label}</div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Embed API Keys Manager */}
      <section className="card" style={{ padding: '1.25rem', borderRadius: 16, marginBottom: '1.6rem' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: '0.9rem' }}>
          <div>
            <h2 style={{ margin: 0, fontSize: '1.12rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: 8 }}>
              <KeyRound size={19} style={{ color: '#10B981' }} />
              Embed API Keys
            </h2>
            <p className="text-muted" style={{ margin: '0.2rem 0 0', fontSize: '0.84rem' }}>
              Issue separate API keys for each website or app to monitor traffic and restrict allowed domains.
            </p>
          </div>
        </div>

        {/* One-time generated key reveal */}
        {freshKey?.key && (
          <div
            style={{
              padding: '0.9rem 1rem',
              borderRadius: 12,
              background: 'rgba(16, 185, 129, 0.12)',
              border: '1px solid rgba(16, 185, 129, 0.45)',
              marginBottom: '1rem',
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.84rem', fontWeight: 700, color: '#10B981' }}>
              <AlertTriangle size={15} /> Copy this key now — for security, the full key is shown only once.
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
              <code
                style={{
                  flex: '1 1 240px',
                  padding: '0.5rem 0.7rem',
                  borderRadius: 8,
                  background: 'rgba(2, 8, 20, 0.65)',
                  color: '#E2E8F0',
                  fontSize: '0.85rem',
                  wordBreak: 'break-all',
                }}
              >
                {freshKey.key}
              </code>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => copyText(freshKey.key, 'API key copied!', 'fresh')}
                style={{ fontSize: '0.82rem', padding: '0.45rem 0.85rem' }}
              >
                <ActionAnim name="success" active={copiedId === 'fresh'} useFrames={false} size={24} fallback={<Copy size={14} />} />
                {copiedId === 'fresh' ? 'Copied' : 'Copy Key'}
              </button>
            </div>
          </div>
        )}

        {/* Create Key Form */}
        <form onSubmit={handleCreateKey} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 10, marginBottom: '1.1rem', alignItems: 'end' }}>
          <div>
            <label className="text-muted" style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, marginBottom: 4 }}>
              Key Label
            </label>
            <input
              className="input"
              value={newLabel}
              onChange={(e) => setNewLabel(e.target.value)}
              placeholder="e.g. School Website"
              maxLength={100}
              style={{ width: '100%' }}
            />
          </div>
          <div>
            <label className="text-muted" style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, marginBottom: 4 }}>
              Allowed Domains (comma-separated, optional)
            </label>
            <input
              className="input"
              value={newDomains}
              onChange={(e) => setNewDomains(e.target.value)}
              placeholder="e.g. myschool.uz, lms.example.com"
              maxLength={500}
              style={{ width: '100%' }}
            />
          </div>
          <button
            type="submit"
            className="btn btn-primary"
            disabled={creatingKey || keys.length >= 10}
            style={{ height: 42, whiteSpace: 'nowrap' }}
          >
            <Plus size={16} /> {creatingKey ? 'Creating...' : 'Create API Key'}
          </button>
        </form>

        {/* Keys List */}
        {keys.length === 0 ? (
          <div className="text-muted" style={{ fontSize: '0.86rem', padding: '0.6rem 0' }}>
            No embed API keys yet. Create one above to track external iframe embeds.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {keys.map((k) => {
              const active = Number(k.is_active) === 1;
              return (
                <div
                  key={k.id}
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                    padding: '0.75rem 0.9rem',
                    borderRadius: 12,
                    border: '1px solid rgba(148,163,184,0.22)',
                    background: active ? 'rgba(148,163,184,0.06)' : 'rgba(239,68,68,0.05)',
                  }}
                >
                  <div style={{ minWidth: 200, flex: '1 1 240px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <span style={{ fontWeight: 800, fontSize: '0.92rem' }}>{k.label}</span>
                      <span
                        style={{
                          fontSize: '0.7rem',
                          fontWeight: 800,
                          padding: '2px 7px',
                          borderRadius: 999,
                          background: active ? 'rgba(16,185,129,0.18)' : 'rgba(239,68,68,0.18)',
                          color: active ? '#10B981' : '#EF4444',
                        }}
                      >
                        {active ? 'ACTIVE' : 'DISABLED'}
                      </span>
                    </div>
                    <div className="text-muted" style={{ fontSize: '0.79rem', marginTop: 3, display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                      <code>{k.key_prefix}</code>
                      <span>·</span>
                      <span>Domains: {k.allowed_domains ? k.allowed_domains : 'Any'}</span>
                      <span>·</span>
                      <span>Limit: {Number(k.daily_limit || 5000).toLocaleString()}/day</span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => handleToggleKey(k)}
                      style={{ fontSize: '0.78rem', padding: '0.38rem 0.7rem' }}
                      title={active ? 'Disable key' : 'Enable key'}
                    >
                      <Power size={14} /> {active ? 'Disable' : 'Enable'}
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => handleDeleteKey(k)}
                      style={{ fontSize: '0.78rem', padding: '0.38rem 0.7rem', color: '#EF4444' }}
                      title="Delete key"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* My Media Library */}
      <section>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.9rem', gap: 8, flexWrap: 'wrap' }}>
          <h2 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800 }}>
            My Media ({items.length})
          </h2>
          {playlists.length > 0 && (
            <span className="text-muted" style={{ fontSize: '0.84rem' }}>
              {playlists.length} playlist{playlists.length === 1 ? '' : 's'}
            </span>
          )}
        </div>

        {items.length === 0 ? (
          <EmptyState
            title="No lessons uploaded yet"
            description="Lessons you publish on Article Media will appear here with views, likes, and embed snippets."
          />
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '1rem' }}>
            {items.map((item) => (
              <div key={item.id} className="card" style={{ padding: '0.75rem', borderRadius: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
                <Link to={`/media/${item.id}`} style={{ textDecoration: 'none' }}>
                  <MediaThumb item={item} height={0} />
                </Link>

                <div style={{ flex: 1 }}>
                  <Link
                    to={`/media/${item.id}`}
                    style={{ textDecoration: 'none', color: 'inherit', fontWeight: 800, fontSize: '0.95rem', lineHeight: 1.3, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}
                  >
                    {item.title}
                  </Link>
                  <div className="text-muted" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8, fontSize: '0.78rem', marginTop: 4 }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                      <Eye size={12} /> {formatViews(item.views_count)}
                    </span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                      <Heart size={12} /> {formatViews(item.likes_count)}
                    </span>
                    <span>·</span>
                    <span>{timeAgo(item.created_at)}</span>
                    <span
                      style={{
                        fontSize: '0.68rem',
                        fontWeight: 700,
                        padding: '1px 6px',
                        borderRadius: 999,
                        background: item.status === 'published' ? 'rgba(16,185,129,0.16)' : 'rgba(245,158,11,0.18)',
                        color: item.status === 'published' ? '#10B981' : '#F59E0B',
                        textTransform: 'uppercase',
                      }}
                    >
                      {item.status || 'published'}
                    </span>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  <Link to={`/media/${item.id}`} className="btn btn-secondary" style={{ fontSize: '0.76rem', padding: '0.35rem 0.65rem', textDecoration: 'none' }}>
                    <ExternalLink size={13} /> Open
                  </Link>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => copyText(getEmbedSnippet(item), 'Embed snippet copied!', `emb-${item.id}`)}
                    style={{ fontSize: '0.76rem', padding: '0.35rem 0.65rem' }}
                  >
                    <ActionAnim name="success" active={copiedId === `emb-${item.id}`} useFrames={false} size={24} fallback={<Code2 size={13} />} /> Embed Code
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
