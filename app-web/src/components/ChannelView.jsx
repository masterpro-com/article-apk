import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
  ArrowLeft,
  Bell,
  BellOff,
  MessageCircle,
  Plus,
  Trash2,
  FileText,
  BarChart2,
  Send,
  X,
  Eye,
  Share2,
  ExternalLink,
  Megaphone,
  LogOut,
  Check,
  Copy,
  Users,
} from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { VerifiedBadge } from './VerifiedBadge';
import { HelpPopover } from './HelpPopover';
import { TelegramEditor } from './TelegramEditor';
import { FormattedMessage } from '../utils/formatMessage';

const EMOJIS = ['👍', '❤️', '🔥', '👏', '🎉'];
const DEFAULT_ALIASES = [
  'article',
  'articlenews',
  'articleplatform',
  'articleai',
  'articlekids',
  'kidsarticle',
  'kidsarticleonline',
  'articleonline',
  'uzarticleonline',
];

function formatShortTime(ts) {
  if (!ts) return '';
  const str = String(ts);
  const timeMatch = str.match(/(\d{2}:\d{2})/);
  return timeMatch ? timeMatch[1] : str.slice(0, 16);
}

function formatViews(n) {
  const num = Number(n || 0);
  if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
  if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
  return String(Math.max(1, num));
}

export function ChannelView({ onBack }) {
  const { user, isTvMode } = useAuth();
  const { addToast } = useToast();
  const isAdmin = ['admin', 'super_admin'].includes(user?.role);

  const [channel, setChannel] = useState(null);
  const [posts, setPosts] = useState([]);
  const [showComposer, setShowComposer] = useState(false);
  const [showInfo, setShowInfo] = useState(false);
  const [openComments, setOpenComments] = useState({});
  const [commentsMap, setCommentsMap] = useState({});
  const [commentInput, setCommentInput] = useState({});
  const [copiedAlias, setCopiedAlias] = useState('');
  const [draft, setDraft] = useState({
    title: '',
    body: '',
    image_url: '',
    file_url: '',
    file_name: '',
    hasPoll: false,
    poll_question: '',
    poll_options: ['', ''],
    is_quiz: false,
    correct_option: 0,
  });
  const feedEndRef = useRef(null);

  const loadFeed = useCallback(async () => {
    try {
      const res = await apiRequest('/suhbat/channel');
      setChannel(res.channel);
      setPosts(res.posts || []);
    } catch (err) {
      addToast(err.message, 'error');
    }
  }, [addToast]);

  useEffect(() => {
    loadFeed();
  }, [loadFeed]);

  const toggleSubscribe = async (nextVal = null) => {
    if (isTvMode || !channel) return;
    try {
      const next = nextVal !== null ? nextVal : !channel.is_subscribed;
      await apiRequest('/suhbat/channel/subscribe', { method: 'POST', body: { subscribe: next } });
      if (!next) setShowComposer(false);
      addToast(next ? 'Subscribed to Article' : 'Left Article channel', 'success');
      loadFeed();
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const toggleMute = async () => {
    if (isTvMode || !channel) return;
    try {
      const next = !channel.is_muted;
      await apiRequest('/suhbat/channel/mute', { method: 'POST', body: { muted: next } });
      addToast(next ? 'Channel muted' : 'Notifications unmuted', 'success');
      loadFeed();
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const shareChannel = async () => {
    const url = `${window.location.origin}/@article`;
    try {
      if (navigator.share) {
        await navigator.share({ title: 'Article Official Channel', url });
      } else {
        await navigator.clipboard?.writeText(url);
        addToast('Channel link copied: /@article', 'success');
      }
    } catch {
      navigator.clipboard?.writeText(url);
      addToast('Channel link copied: /@article', 'success');
    }
  };

  const copyAlias = (alias) => {
    const url = `${window.location.origin}/@${alias}`;
    navigator.clipboard?.writeText(url);
    setCopiedAlias(alias);
    addToast(`Copied @${alias}`, 'success');
    setTimeout(() => setCopiedAlias(''), 1500);
  };

  const publishPost = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        title: draft.title,
        body: draft.body,
        image_url: draft.image_url,
        file_url: draft.file_url,
        file_name: draft.file_name,
        poll: draft.hasPoll
          ? {
              question: draft.poll_question,
              options: draft.poll_options,
              is_quiz: draft.is_quiz,
              correct_option: draft.is_quiz ? Number(draft.correct_option) : null,
            }
          : null,
      };
      await apiRequest('/suhbat/channel/posts', { method: 'POST', body: payload });
      addToast('Post published!', 'success');
      setShowComposer(false);
      setDraft({
        title: '',
        body: '',
        image_url: '',
        file_url: '',
        file_name: '',
        hasPoll: false,
        poll_question: '',
        poll_options: ['', ''],
        is_quiz: false,
        correct_option: 0,
      });
      await loadFeed();
      setTimeout(() => feedEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 120);
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const react = async (postId, emoji) => {
    if (isTvMode) return;
    try {
      await apiRequest(`/suhbat/channel/posts/${postId}/react`, { method: 'POST', body: { emoji } });
      loadFeed();
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const vote = async (postId, optionIndex) => {
    if (isTvMode) return;
    try {
      await apiRequest(`/suhbat/channel/posts/${postId}/vote`, { method: 'POST', body: { option_index: optionIndex } });
      loadFeed();
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const toggleComments = async (postId) => {
    const next = !openComments[postId];
    setOpenComments((p) => ({ ...p, [postId]: next }));
    if (next) {
      const res = await apiRequest(`/suhbat/channel/posts/${postId}/comments`);
      setCommentsMap((p) => ({ ...p, [postId]: res.comments || [] }));
    }
  };

  const submitComment = async (e, postId) => {
    e.preventDefault();
    const txt = (commentInput[postId] || '').trim();
    if (!txt || isTvMode) return;
    try {
      await apiRequest(`/suhbat/channel/posts/${postId}/comments`, { method: 'POST', body: { comment: txt } });
      setCommentInput((p) => ({ ...p, [postId]: '' }));
      const res = await apiRequest(`/suhbat/channel/posts/${postId}/comments`);
      setCommentsMap((p) => ({ ...p, [postId]: res.comments || [] }));
      loadFeed();
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const aliases = channel?.aliases?.length ? channel.aliases : DEFAULT_ALIASES;
  const telegramUrl = channel?.telegram_url || 'https://t.me/UzArticleOnline';
  const subCount = Number(channel?.subscribers_count ?? 0);
  const isSubscribed = Boolean(channel?.is_subscribed);
  const isMuted = Boolean(channel?.is_muted);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden', position: 'relative', background: '#E7EEF6' }}>
      {/* Telegram-style Top Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.6rem',
          padding: '0.6rem 0.85rem',
          background: '#FFFFFF',
          borderBottom: '1px solid #E2E8F0',
          flexShrink: 0,
        }}
      >
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            style={{
              border: 'none',
              background: 'transparent',
              padding: '0.35rem',
              borderRadius: '50%',
              display: 'grid',
              placeItems: 'center',
              cursor: 'pointer',
              color: '#0F172A',
              flexShrink: 0,
            }}
            aria-label="Back to chats"
          >
            <ArrowLeft size={20} />
          </button>
        )}

        <button
          type="button"
          onClick={() => setShowInfo(true)}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.65rem',
            flex: 1,
            minWidth: 0,
            background: 'transparent',
            border: 'none',
            padding: 0,
            cursor: 'pointer',
            textAlign: 'left',
          }}
        >
          <div
            style={{
              width: 40,
              height: 40,
              borderRadius: '50%',
              background: 'linear-gradient(135deg, #0B1F3A 0%, #2563EB 100%)',
              color: '#FFFFFF',
              display: 'grid',
              placeItems: 'center',
              flexShrink: 0,
              boxShadow: '0 2px 8px rgba(37,99,235,0.28)',
            }}
          >
            <Megaphone size={19} />
          </div>
          <div style={{ minWidth: 0 }}>
            <div className="flex items-center gap-1" style={{ fontWeight: 700, fontSize: '0.96rem', color: '#0F172A', lineHeight: 1.2 }}>
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {channel?.display_name || 'Article'}
              </span>
              <VerifiedBadge size={15} />
            </div>
            <div style={{ fontSize: '0.78rem', color: '#64748B', lineHeight: 1.25 }}>
              {subCount} {subCount === 1 ? 'subscriber' : 'subscribers'}
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={shareChannel}
          style={{
            border: 'none',
            background: 'transparent',
            padding: '0.4rem',
            borderRadius: '50%',
            display: 'grid',
            placeItems: 'center',
            cursor: 'pointer',
            color: '#475569',
            flexShrink: 0,
          }}
          title="Share channel"
          aria-label="Share channel"
        >
          <Share2 size={18} />
        </button>
        <HelpPopover
          title="Official Channel"
          badge="@article"
          description="This is Article's official broadcast channel for updates, tips, polls, and announcements."
          points={[
            'Only admins can post; members can react, vote in polls, and comment.',
            'Tap the channel header to view linked @aliases and official Telegram link.',
            'Use the bottom bar to Subscribe, Mute/Unmute (or + New Post if you are an admin).',
          ]}
          tip="Official Telegram: t.me/UzArticleOnline"
          aiPrompt="How do channels and @aliases work on Article?"
        />
      </div>

      {/* Telegram-style Messages Feed */}
      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: '0.9rem 0.75rem',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.75rem',
          backgroundImage: 'radial-gradient(rgba(15,23,42,0.045) 1px, transparent 1px)',
          backgroundSize: '18px 18px',
        }}
      >
        {posts.length === 0 ? (
          <div
            style={{
              margin: 'auto',
              background: 'rgba(255,255,255,0.9)',
              padding: '1.1rem 1.35rem',
              borderRadius: 16,
              textAlign: 'center',
              color: '#475569',
              fontSize: '0.88rem',
              boxShadow: '0 2px 10px rgba(15,23,42,0.06)',
              maxWidth: 320,
            }}
          >
            <div style={{ fontWeight: 700, color: '#0F172A', marginBottom: 4 }}>Article Official Channel</div>
            Announcements, IELTS tips, polls, and updates will appear here.
          </div>
        ) : (
          posts.map((p) => (
            <div
              key={p.id}
              style={{
                alignSelf: 'flex-start',
                width: '100%',
                maxWidth: 540,
                background: '#FFFFFF',
                borderRadius: '16px 16px 16px 4px',
                padding: p.image_url ? '0.45rem' : '0.8rem 0.9rem',
                boxShadow: '0 1px 4px rgba(15,23,42,0.09)',
              }}
            >
              {p.image_url && (
                <img
                  src={p.image_url}
                  alt={p.title || 'Post'}
                  style={{
                    width: '100%',
                    maxHeight: 340,
                    objectFit: 'cover',
                    borderRadius: 12,
                    display: 'block',
                    marginBottom: p.title || p.body || p.poll || p.file_url ? '0.55rem' : 0,
                  }}
                />
              )}

              <div style={{ padding: p.image_url ? '0 0.45rem 0.35rem' : 0 }}>
                <div className="flex items-center justify-between gap-2" style={{ marginBottom: p.title || p.body ? '0.3rem' : 0 }}>
                  <span style={{ fontWeight: 700, fontSize: '0.82rem', color: '#2563EB' }}>Article</span>
                  {isAdmin && !isTvMode && (
                    <button
                      type="button"
                      onClick={() => apiRequest(`/suhbat/channel/posts/${p.id}`, { method: 'DELETE' }).then(loadFeed)}
                      style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#94A3B8', padding: 2 }}
                      title="Delete post"
                    >
                      <Trash2 size={13} />
                    </button>
                  )}
                </div>

                {p.title && <div style={{ fontWeight: 700, fontSize: '0.96rem', color: '#0F172A', marginBottom: '0.35rem' }}>{p.title}</div>}
                {p.body && (
                  <div style={{ fontSize: '0.92rem', color: '#1E293B', lineHeight: 1.5 }}>
                    <FormattedMessage content={p.body} />
                  </div>
                )}

                {p.file_url && (
                  <a
                    href={p.file_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 mt-2"
                    style={{
                      padding: '0.5rem 0.7rem',
                      background: '#F1F5F9',
                      borderRadius: 10,
                      color: '#0F172A',
                      fontSize: '0.83rem',
                      textDecoration: 'none',
                      fontWeight: 500,
                    }}
                  >
                    <FileText size={16} color="#2563EB" />
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {p.file_name || 'Attached File'}
                    </span>
                  </a>
                )}

                {/* Poll */}
                {p.poll && (
                  <div style={{ marginTop: '0.65rem', padding: '0.65rem', background: '#F8FAFC', borderRadius: 12 }}>
                    <div style={{ fontWeight: 700, fontSize: '0.88rem', marginBottom: '0.45rem', color: '#0F172A' }}>
                      {p.poll.question}{' '}
                      {p.poll.is_quiz && (
                        <span className="badge badge-blue" style={{ marginLeft: 4 }}>
                          Quiz
                        </span>
                      )}
                    </div>
                    <div className="grid" style={{ gap: '0.35rem' }}>
                      {p.poll.options.map((opt, idx) => {
                        const cnt = p.poll.votes?.[idx] || 0;
                        const pct = p.poll.total_votes > 0 ? Math.round((cnt / p.poll.total_votes) * 100) : 0;
                        const isMine = p.poll.my_vote === idx;
                        const isRight = p.poll.is_quiz && p.poll.my_vote !== null && p.poll.correct_option === idx;
                        return (
                          <button
                            key={idx}
                            type="button"
                            disabled={isTvMode}
                            onClick={() => vote(p.id, idx)}
                            style={{
                              position: 'relative',
                              overflow: 'hidden',
                              textAlign: 'left',
                              padding: '0.48rem 0.68rem',
                              borderRadius: 9,
                              border: `1px solid ${isRight ? '#16A34A' : isMine ? '#2563EB' : '#CBD5E1'}`,
                              background: '#FFFFFF',
                              cursor: isTvMode ? 'default' : 'pointer',
                              fontSize: '0.85rem',
                            }}
                          >
                            {p.poll.my_vote !== null && (
                              <div
                                style={{
                                  position: 'absolute',
                                  inset: 0,
                                  width: `${pct}%`,
                                  background: isRight ? 'rgba(34,197,94,0.18)' : 'rgba(59,130,246,0.15)',
                                }}
                              />
                            )}
                            <div style={{ position: 'relative', display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                              <span>{opt}</span>
                              {p.poll.my_vote !== null && <strong>{pct}%</strong>}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                    <div style={{ fontSize: '0.73rem', color: '#64748B', marginTop: '0.4rem' }}>{p.poll.total_votes} votes</div>
                  </div>
                )}

                {/* Reactions + timestamp/views */}
                <div
                  className="flex items-center justify-between gap-2"
                  style={{ marginTop: '0.55rem', flexWrap: 'wrap' }}
                >
                  <div className="flex items-center gap-1" style={{ flexWrap: 'wrap' }}>
                    {EMOJIS.map((em) => {
                      const cnt = p.reactions?.[em] || 0;
                      const active = Array.isArray(p.my_reactions) ? p.my_reactions.includes(em) : p.my_reaction === em;
                      return (
                        <button
                          key={em}
                          type="button"
                          disabled={isTvMode}
                          onClick={() => react(p.id, em)}
                          style={{
                            padding: '0.18rem 0.5rem',
                            borderRadius: 999,
                            fontSize: '0.79rem',
                            cursor: isTvMode ? 'default' : 'pointer',
                            border: 'none',
                            background: active ? '#DBEAFE' : '#F1F5F9',
                            color: active ? '#1D4ED8' : '#334155',
                            fontWeight: active ? 700 : 500,
                          }}
                        >
                          {em} {cnt > 0 ? cnt : ''}
                        </button>
                      );
                    })}
                  </div>
                  <div className="flex items-center gap-1" style={{ fontSize: '0.72rem', color: '#64748B', marginLeft: 'auto' }}>
                    <Eye size={12} />
                    <span>{formatViews(p.views_count)}</span>
                    <span>·</span>
                    <span>{formatShortTime(p.created_at)}</span>
                  </div>
                </div>

                {/* Telegram-style Comments footer row */}
                <div style={{ marginTop: '0.5rem', paddingTop: '0.45rem', borderTop: '1px solid #F1F5F9' }}>
                  <button
                    type="button"
                    onClick={() => toggleComments(p.id)}
                    style={{
                      width: '100%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      background: 'transparent',
                      border: 'none',
                      padding: '0.15rem 0',
                      cursor: 'pointer',
                      color: '#2563EB',
                      fontWeight: 600,
                      fontSize: '0.82rem',
                    }}
                  >
                    <span className="flex items-center gap-1">
                      <MessageCircle size={14} />
                      {p.comments_count > 0 ? `${p.comments_count} Comments` : 'Leave a comment'}
                    </span>
                    <span style={{ color: '#94A3B8', fontSize: '0.8rem' }}>{openComments[p.id] ? 'Hide' : '›'}</span>
                  </button>

                  {openComments[p.id] && (
                    <div style={{ marginTop: '0.55rem' }}>
                      <div className="grid" style={{ gap: '0.35rem', marginBottom: '0.5rem' }}>
                        {(commentsMap[p.id] || []).length === 0 ? (
                          <span className="text-muted" style={{ fontSize: '0.79rem' }}>
                            No comments yet.
                          </span>
                        ) : (
                          (commentsMap[p.id] || []).map((c) => (
                            <div
                              key={c.id}
                              style={{ background: '#F8FAFC', padding: '0.45rem 0.65rem', borderRadius: 10, fontSize: '0.82rem' }}
                            >
                              <div className="flex items-center gap-1" style={{ fontWeight: 600, color: '#0F172A' }}>
                                <span>{c.display_name}</span>
                                {c.is_verified && <VerifiedBadge size={12} />}
                              </div>
                              <div style={{ color: '#334155' }}>{c.comment_text}</div>
                            </div>
                          ))
                        )}
                      </div>
                      {!isTvMode && (
                        <form onSubmit={(e) => submitComment(e, p.id)} className="flex gap-2">
                          <input
                            className="input"
                            placeholder="Write a comment..."
                            value={commentInput[p.id] || ''}
                            onChange={(e) => setCommentInput((prev) => ({ ...prev, [p.id]: e.target.value }))}
                          />
                          <button type="submit" className="btn btn-primary btn-sm" aria-label="Send comment">
                            <Send size={14} />
                          </button>
                        </form>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
        <div ref={feedEndRef} />
      </div>

      {/* Admin/Owner Post Composer (opens cleanly above bottom bar) */}
      {showComposer && isAdmin && isSubscribed && !isTvMode && (
        <form
          onSubmit={publishPost}
          style={{
            padding: '0.9rem',
            borderTop: '1px solid #CBD5E1',
            background: '#FFFFFF',
            overflowY: 'auto',
            maxHeight: '52vh',
            boxShadow: '0 -6px 20px rgba(15,23,42,0.08)',
          }}
          className="grid"
        >
          <div className="flex items-center justify-between mb-2">
            <strong style={{ fontSize: '0.9rem', color: '#0F172A' }}>New Channel Post</strong>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => setShowComposer(false)}>
              <X size={14} />
            </button>
          </div>
          <input
            className="input mb-2"
            placeholder="Post title (optional)"
            value={draft.title}
            onChange={(e) => setDraft({ ...draft, title: e.target.value })}
          />
          <TelegramEditor
            value={draft.body}
            onChange={(val) => setDraft({ ...draft, body: val })}
            placeholder="Write an announcement or IELTS tip..."
          />
          <div className="grid grid-2 mt-2">
            <input
              type="file"
              accept="image/*"
              className="input"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                const fd = new FormData();
                fd.append('image', f);
                const res = await apiRequest('/admin/upload/image', { method: 'POST', body: fd });
                setDraft((d) => ({ ...d, image_url: res.url }));
                addToast('Image uploaded', 'success');
              }}
            />
            <input
              type="file"
              className="input"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                const fd = new FormData();
                fd.append('file', f);
                const res = await apiRequest('/admin/upload/file', { method: 'POST', body: fd });
                setDraft((d) => ({ ...d, file_url: res.url, file_name: res.name }));
                addToast(`File uploaded: ${res.name}`, 'success');
              }}
            />
          </div>
          <div className="flex items-center justify-between mt-2">
            <label className="flex items-center gap-2 text-sm" style={{ cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={draft.hasPoll}
                onChange={(e) => setDraft({ ...draft, hasPoll: e.target.checked })}
              />
              <BarChart2 size={15} /> Attach Poll / Quiz
            </label>
            <button type="submit" className="btn btn-primary btn-sm">
              <Send size={14} /> Publish
            </button>
          </div>
          {draft.hasPoll && (
            <div className="grid mt-2" style={{ gap: '0.4rem', padding: '0.65rem', background: '#F8FAFC', borderRadius: 10 }}>
              <input
                className="input"
                placeholder="Poll question..."
                value={draft.poll_question}
                onChange={(e) => setDraft({ ...draft, poll_question: e.target.value })}
                required
              />
              {draft.poll_options.map((opt, idx) => (
                <input
                  key={idx}
                  className="input"
                  placeholder={`Option ${idx + 1}`}
                  value={opt}
                  onChange={(e) => {
                    const next = [...draft.poll_options];
                    next[idx] = e.target.value;
                    setDraft({ ...draft, poll_options: next });
                  }}
                />
              ))}
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => setDraft({ ...draft, poll_options: [...draft.poll_options, ''] })}
                >
                  + Option
                </button>
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={draft.is_quiz}
                    onChange={(e) => setDraft({ ...draft, is_quiz: e.target.checked })}
                  />
                  Quiz (#):
                  {draft.is_quiz && (
                    <input
                      type="number"
                      min={0}
                      max={draft.poll_options.length - 1}
                      className="input"
                      style={{ width: 58 }}
                      value={draft.correct_option}
                      onChange={(e) => setDraft({ ...draft, correct_option: e.target.value })}
                    />
                  )}
                </label>
              </div>
            </div>
          )}
        </form>
      )}

      {/* Telegram-style Bottom Action Bar (Exact rule) */}
      {channel && !isTvMode && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            padding: '0.6rem 0.75rem',
            background: '#FFFFFF',
            borderTop: '1px solid #E2E8F0',
            flexShrink: 0,
          }}
        >
          {!isSubscribed ? (
            <button
              type="button"
              onClick={() => toggleSubscribe(true)}
              className="btn btn-primary"
              style={{
                width: '100%',
                borderRadius: 12,
                fontWeight: 700,
                letterSpacing: '0.04em',
                padding: '0.7rem 1rem',
                fontSize: '0.9rem',
              }}
            >
              SUBSCRIBE
            </button>
          ) : isAdmin ? (
            <>
              <button
                type="button"
                onClick={() => setShowComposer((s) => !s)}
                className="btn btn-primary"
                style={{
                  flex: 1,
                  borderRadius: 12,
                  fontWeight: 700,
                  letterSpacing: '0.03em',
                  padding: '0.68rem 1rem',
                  fontSize: '0.9rem',
                }}
              >
                {showComposer ? <X size={16} /> : <Plus size={16} />}
                {showComposer ? 'CLOSE COMPOSER' : 'NEW POST'}
              </button>
              <button
                type="button"
                onClick={toggleMute}
                className="btn btn-outline"
                style={{ borderRadius: 12, padding: '0.68rem 0.85rem' }}
                title={isMuted ? 'Unmute notifications' : 'Mute notifications'}
                aria-label={isMuted ? 'Unmute notifications' : 'Mute notifications'}
              >
                {isMuted ? <BellOff size={18} color="#64748B" /> : <Bell size={18} color="#2563EB" />}
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={toggleMute}
              className="btn btn-outline"
              style={{
                width: '100%',
                borderRadius: 12,
                fontWeight: 700,
                letterSpacing: '0.04em',
                padding: '0.68rem 1rem',
                fontSize: '0.88rem',
                color: isMuted ? '#0F172A' : '#2563EB',
                borderColor: '#CBD5E1',
              }}
            >
              {isMuted ? <Bell size={16} /> : <BellOff size={16} />}
              {isMuted ? 'UNMUTE' : 'MUTE'}
            </button>
          )}
        </div>
      )}

      {/* Telegram-style Channel Info Sheet */}
      {showInfo && (
        <div
          onClick={() => setShowInfo(false)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15,23,42,0.45)',
            zIndex: 1200,
            display: 'grid',
            placeItems: 'center',
            padding: '1rem',
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: 410,
              maxHeight: '88vh',
              overflowY: 'auto',
              background: '#F1F5F9',
              borderRadius: 20,
              boxShadow: '0 24px 60px rgba(15,23,42,0.28)',
            }}
          >
            {/* Header */}
            <div style={{ background: '#FFFFFF', padding: '1.25rem 1.1rem 1rem', borderRadius: '20px 20px 0 0', textAlign: 'center', position: 'relative' }}>
              <button
                type="button"
                onClick={() => setShowInfo(false)}
                style={{
                  position: 'absolute',
                  top: 12,
                  right: 12,
                  border: 'none',
                  background: '#F1F5F9',
                  borderRadius: '50%',
                  width: 32,
                  height: 32,
                  display: 'grid',
                  placeItems: 'center',
                  cursor: 'pointer',
                }}
                aria-label="Close channel info"
              >
                <X size={16} />
              </button>
              <div
                style={{
                  width: 72,
                  height: 72,
                  borderRadius: '50%',
                  margin: '0 auto 0.65rem',
                  background: 'linear-gradient(135deg, #0B1F3A 0%, #2563EB 100%)',
                  color: '#FFFFFF',
                  display: 'grid',
                  placeItems: 'center',
                  boxShadow: '0 8px 20px rgba(37,99,235,0.28)',
                }}
              >
                <Megaphone size={30} />
              </div>
              <div className="flex items-center justify-center gap-1" style={{ fontSize: '1.2rem', fontWeight: 800, color: '#0F172A' }}>
                {channel?.display_name || 'Article'}
                <VerifiedBadge size={17} />
              </div>
              <div className="flex items-center justify-center gap-1" style={{ fontSize: '0.84rem', color: '#64748B', marginTop: 2 }}>
                <Users size={14} /> {subCount} {subCount === 1 ? 'subscriber' : 'subscribers'}
              </div>

              {/* Action buttons row */}
              {!isTvMode && (
                <div className="flex justify-center gap-2 mt-3">
                  <button
                    type="button"
                    onClick={toggleMute}
                    className="btn btn-outline btn-sm"
                    style={{ borderRadius: 12 }}
                  >
                    {isMuted ? <Bell size={14} /> : <BellOff size={14} />}
                    {isMuted ? 'Unmute' : 'Mute'}
                  </button>
                  <button
                    type="button"
                    onClick={shareChannel}
                    className="btn btn-outline btn-sm"
                    style={{ borderRadius: 12 }}
                  >
                    <Share2 size={14} /> Share
                  </button>
                  {isSubscribed ? (
                    <button
                      type="button"
                      onClick={() => {
                        toggleSubscribe(false);
                        setShowInfo(false);
                      }}
                      className="btn btn-outline btn-sm"
                      style={{ borderRadius: 12, color: '#DC2626', borderColor: '#FECACA' }}
                    >
                      <LogOut size={14} /> Leave
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        toggleSubscribe(true);
                        setShowInfo(false);
                      }}
                      className="btn btn-primary btn-sm"
                      style={{ borderRadius: 12 }}
                    >
                      Subscribe
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Info Cards */}
            <div className="grid" style={{ gap: '0.65rem', padding: '0.75rem' }}>
              <div style={{ background: '#FFFFFF', borderRadius: 14, padding: '0.85rem 1rem' }}>
                <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#2563EB', marginBottom: 4 }}>Info</div>
                <div style={{ fontSize: '0.88rem', color: '#1E293B', lineHeight: 1.45 }}>
                  {channel?.bio || 'Official Article channel — announcements, IELTS tips, polls, and platform updates.'}
                </div>
              </div>

              <div style={{ background: '#FFFFFF', borderRadius: 14, padding: '0.85rem 1rem' }}>
                <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#2563EB', marginBottom: 6 }}>Linked Usernames</div>
                <div className="flex gap-1" style={{ flexWrap: 'wrap' }}>
                  {aliases.map((alias) => (
                    <button
                      key={alias}
                      type="button"
                      onClick={() => copyAlias(alias)}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 4,
                        border: '1px solid #E2E8F0',
                        background: '#F8FAFC',
                        color: '#0F172A',
                        borderRadius: 999,
                        padding: '0.24rem 0.6rem',
                        fontSize: '0.78rem',
                        cursor: 'pointer',
                      }}
                    >
                      @{alias}
                      {copiedAlias === alias ? <Check size={11} color="#16A34A" /> : <Copy size={11} color="#94A3B8" />}
                    </button>
                  ))}
                </div>
              </div>

              <a
                href={telegramUrl}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  background: '#FFFFFF',
                  borderRadius: 14,
                  padding: '0.85rem 1rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  textDecoration: 'none',
                  color: '#0F172A',
                  fontWeight: 600,
                  fontSize: '0.88rem',
                }}
              >
                <span>Telegram: @UzArticleOnline</span>
                <ExternalLink size={16} color="#2563EB" />
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
