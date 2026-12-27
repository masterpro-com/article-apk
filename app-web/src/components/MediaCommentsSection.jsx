import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { MessageSquare, Trash2, Flag, CornerDownRight } from 'lucide-react';
import { ActionAnim } from './ActionAnim';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { VerifiedBadge } from './VerifiedBadge';
import { timeAgo } from '../pages/MediaPage';

export function MediaCommentsSection({ mediaId, mediaOwnerId, onReportComment }) {
  const { user } = useAuth();
  const { addToast } = useToast();
  const [comments, setComments] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [body, setBody] = useState('');
  const [posting, setPosting] = useState(false);
  const [sendAnimKey, setSendAnimKey] = useState(0);
  const [sendAnimActive, setSendAnimActive] = useState(false);

  const [replyTo, setReplyTo] = useState(null); // { id, author_name }
  const [replyBody, setReplyBody] = useState('');

  const isMod = ['moderator', 'admin', 'super_admin'].includes(String(user?.role || ''));

  const loadComments = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest(`/media/${mediaId}/comments`);
      setComments(res?.comments || []);
      setTotalCount(Number(res?.total_count || 0));
    } catch {
      // silent
    } finally {
      setLoading(false);
    }
  }, [mediaId]);

  useEffect(() => {
    loadComments();
  }, [loadComments]);

  const submitComment = async (e, parentId = null) => {
    e.preventDefault();
    const text = (parentId ? replyBody : body).trim();
    if (!text) return;
    setPosting(true);
    setSendAnimKey((k) => k + 1);
    setSendAnimActive(true);
    setTimeout(() => setSendAnimActive(false), 1500);
    try {
      await apiRequest(`/media/${mediaId}/comments`, {
        method: 'POST',
        body: { body: text, parent_id: parentId },
      });
      if (parentId) {
        setReplyBody('');
        setReplyTo(null);
      } else {
        setBody('');
      }
      await loadComments();
    } catch (err) {
      addToast(err?.message || 'Could not post comment.', 'error');
    } finally {
      setPosting(false);
    }
  };

  const deleteComment = async (commentId) => {
    if (!window.confirm('Delete this comment?')) return;
    try {
      await apiRequest(`/media/comments/${commentId}`, { method: 'DELETE' });
      addToast('Comment deleted.', 'success');
      await loadComments();
    } catch (err) {
      addToast(err?.message || 'Could not delete comment.', 'error');
    }
  };

  const renderComment = (c, isReply = false) => {
    const canDelete = user && (
      Number(c.user_id) === Number(user.id)
      || Number(mediaOwnerId) === Number(user.id)
      || isMod
    );
    const letter = (c.author_name || 'M').charAt(0).toUpperCase();
    const handleUrl = c.author_username ? `/@${c.author_username}` : null;

    return (
      <div
        key={c.id}
        style={{
          display: 'flex',
          gap: 10,
          padding: isReply ? '0.6rem 0 0.2rem' : '0.85rem 0',
          borderBottom: isReply ? 'none' : '1px solid rgba(148,163,184,0.22)',
        }}
      >
        {handleUrl ? (
          <Link to={handleUrl} style={{ flexShrink: 0, textDecoration: 'none' }}>
            {c.author_avatar ? (
              <img src={c.author_avatar} alt={c.author_name} style={{ width: isReply ? 28 : 34, height: isReply ? 28 : 34, borderRadius: '50%', objectFit: 'cover' }} />
            ) : (
              <div style={{ width: isReply ? 28 : 34, height: isReply ? 28 : 34, borderRadius: '50%', background: 'linear-gradient(135deg,#38bdf8,#2563eb)', display: 'grid', placeItems: 'center', fontWeight: 800, color: '#fff', fontSize: isReply ? 12 : 13 }}>
                {letter}
              </div>
            )}
          </Link>
        ) : (
          <div style={{ width: isReply ? 28 : 34, height: isReply ? 28 : 34, borderRadius: '50%', flexShrink: 0, background: 'rgba(255,255,255,0.12)', display: 'grid', placeItems: 'center', fontWeight: 700, fontSize: 12 }}>
            {letter}
          </div>
        )}

        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', fontSize: '0.82rem' }}>
            {handleUrl ? (
              <Link to={handleUrl} style={{ fontWeight: 700, color: 'inherit', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                {c.author_username ? `@${c.author_username}` : c.author_name}
                {Boolean(Number(c.author_verified)) && <VerifiedBadge size={12} />}
              </Link>
            ) : (
              <span style={{ fontWeight: 700 }}>{c.author_name}</span>
            )}
            {c.author_badge && (
              <span style={{ fontSize: '0.66rem', fontWeight: 700, padding: '1px 6px', borderRadius: 999, background: 'rgba(14,165,233,0.12)', color: '#0284C7' }}>
                {c.author_badge}
              </span>
            )}
            <span className="text-muted" style={{ fontSize: '0.75rem' }}>{timeAgo(c.created_at)}</span>
          </div>

          <p style={{ margin: '0.28rem 0 0.35rem', fontSize: '0.9rem', lineHeight: 1.48, whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
            {c.body}
          </p>

          <div style={{ display: 'flex', alignItems: 'center', gap: 12, fontSize: '0.76rem' }}>
            {!isReply && user && (
              <button
                type="button"
                onClick={() => { setReplyTo({ id: c.id, author_name: c.author_username ? `@${c.author_username}` : c.author_name }); setReplyBody(''); }}
                style={{ background: 'none', border: 'none', padding: 0, color: '#64748B', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4, fontWeight: 600 }}
              >
                <CornerDownRight size={13} /> Reply
              </button>
            )}
            {user && Number(c.user_id) !== Number(user.id) && (
              <button
                type="button"
                onClick={() => onReportComment?.({ type: 'comment', id: c.id })}
                style={{ background: 'none', border: 'none', padding: 0, color: '#64748B', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4 }}
              >
                <Flag size={12} /> Report
              </button>
            )}
            {canDelete && (
              <button
                type="button"
                onClick={() => deleteComment(c.id)}
                style={{ background: 'none', border: 'none', padding: 0, color: '#F87171', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4 }}
              >
                <Trash2 size={12} /> Delete
              </button>
            )}
          </div>

          {!isReply && replyTo?.id === c.id && (
            <form onSubmit={(e) => submitComment(e, c.id)} style={{ display: 'flex', gap: 6, marginTop: 8 }}>
              <input
                className="input"
                value={replyBody}
                onChange={(e) => setReplyBody(e.target.value)}
                placeholder={`Reply to ${replyTo.author_name}...`}
                maxLength={1000}
                style={{ flex: 1, padding: '0.42rem 0.7rem', fontSize: '0.84rem' }}
                autoFocus
              />
              <button type="submit" className="btn btn-primary" disabled={posting || !replyBody.trim()} style={{ padding: '0.42rem 0.75rem' }}>
                <ActionAnim name="send" active={sendAnimActive} playKey={sendAnimKey} size={28} filter="brightness(0) invert(1)" />
              </button>
              <button type="button" className="btn btn-outline" onClick={() => setReplyTo(null)} style={{ padding: '0.42rem 0.65rem', fontSize: '0.8rem' }}>
                Cancel
              </button>
            </form>
          )}

          {!isReply && Array.isArray(c.replies) && c.replies.length > 0 && (
            <div style={{ marginLeft: 10, paddingLeft: 12, borderLeft: '2px solid rgba(148,163,184,0.28)', marginTop: 6 }}>
              {c.replies.map((r) => renderComment(r, true))}
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <section className="card" style={{ padding: '1.15rem', borderRadius: 16, marginTop: '1rem' }}>
      <h3 style={{ margin: '0 0 0.85rem', fontSize: '1.02rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: 8 }}>
        <MessageSquare size={18} style={{ color: '#0284C7' }} />
        Comments ({totalCount})
      </h3>

      {user ? (
        <form onSubmit={(e) => submitComment(e, null)} style={{ display: 'flex', gap: 8, marginBottom: '0.9rem' }}>
          <input
            className="input"
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Write a comment..."
            maxLength={1000}
            style={{ flex: 1 }}
          />
          <button type="submit" className="btn btn-primary" disabled={posting || !body.trim()} style={{ whiteSpace: 'nowrap' }}>
            <ActionAnim name="send" active={sendAnimActive} playKey={sendAnimKey} size={28} filter="brightness(0) invert(1)" /> Post
          </button>
        </form>
      ) : (
        <div style={{ marginBottom: '0.9rem', padding: '0.75rem 0.9rem', borderRadius: 12, background: 'rgba(148,163,184,0.08)', border: '1px solid rgba(148,163,184,0.22)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
          <span className="text-muted" style={{ fontSize: '0.86rem' }}>Sign in to join the discussion and post comments.</span>
          <Link to="/auth" className="btn btn-primary" style={{ padding: '0.38rem 0.85rem', fontSize: '0.82rem' }}>Sign In to Comment</Link>
        </div>
      )}

      {loading ? (
        <div className="text-muted" style={{ fontSize: '0.86rem', padding: '0.5rem 0' }}>Loading comments...</div>
      ) : comments.length === 0 ? (
        <div className="text-muted" style={{ fontSize: '0.86rem', padding: '0.5rem 0' }}>No comments yet. Be the first to comment!</div>
      ) : (
        <div>{comments.map((c) => renderComment(c, false))}</div>
      )}
    </section>
  );
}
