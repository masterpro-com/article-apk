import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Sparkles, X, Send, Zap, Crown, Loader2 } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';

export function AiAssistantOverlay() {
  const { user } = useAuth();
  const [chip, setChip] = useState(null); // { x, y, text }
  const [open, setOpen] = useState(false);
  const [context, setContext] = useState('');
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null); // { cached, answer }
  const [error, setError] = useState('');
  const [needsPremium, setNeedsPremium] = useState(false);

  const openAssistant = useCallback((ctxText) => {
    const clean = (ctxText || '').replace(/\s+/g, ' ').trim().slice(0, 1200);
    if (!clean) return;
    setChip(null);
    setContext(clean);
    setQuestion('');
    setResult(null);
    setError('');
    setNeedsPremium(false);
    setOpen(true);
  }, []);

  useEffect(() => {
    if (!user) return undefined;

    const handleSelection = () => {
      if (open) return;
      const sel = window.getSelection();
      const text = (sel?.toString() || '').trim();
      if (text.length < 3 || text.length > 1200) {
        setChip(null);
        return;
      }
      try {
        const range = sel.getRangeAt(0);
        const rect = range.getBoundingClientRect();
        if (!rect || (rect.width === 0 && rect.height === 0)) {
          setChip(null);
          return;
        }
        const x = Math.min(window.innerWidth - 120, Math.max(12, rect.left + rect.width / 2 - 48));
        const y = Math.max(12, rect.top - 44);
        setChip({ x, y, text });
      } catch {
        setChip(null);
      }
    };

    const handleDblClick = (e) => {
      if (open) return;
      const target = e.target;
      if (!target || typeof target.closest !== 'function') return;
      if (target.closest('input, textarea, select, button, a, [data-no-ai-assist]')) return;

      const selText = (window.getSelection()?.toString() || '').trim();
      if (selText.length >= 3) {
        openAssistant(selText);
        return;
      }

      const block = target.closest('[data-ai-context], .card, p, li, h1, h2, h3, blockquote');
      if (block) {
        const txt = (block.getAttribute?.('data-ai-context') || block.innerText || '').trim();
        if (txt.length >= 8) {
          openAssistant(txt);
        }
      }
    };

    const handleAskEvent = (e) => {
      const txt = e?.detail?.text || '';
      if (txt) openAssistant(txt);
    };
    window.addEventListener('article:ask-ai', handleAskEvent);
    document.addEventListener('dblclick', handleDblClick);
    return () => {
      window.removeEventListener('article:ask-ai', handleAskEvent);
      document.removeEventListener('dblclick', handleDblClick);
    };
  }, [user, open, openAssistant]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!context.trim() && !question.trim()) return;
    setLoading(true);
    setError('');
    setResult(null);
    setNeedsPremium(false);
    try {
      const data = await apiRequest('/ai/assist', {
        method: 'POST',
        body: { context, question },
      });
      setResult(data);
    } catch (err) {
      if (err.code === 'PREMIUM_REQUIRED' || err.status === 403) {
        setNeedsPremium(true);
      } else {
        setError(err.message || 'Could not get an explanation right now.');
      }
    } finally {
      setLoading(false);
    }
  };

  if (!user) return null;

  return (
    <>
      {chip && !open && (
        <button
          type="button"
          data-no-ai-assist
          onMouseDown={(e) => {
            e.preventDefault();
            e.stopPropagation();
            openAssistant(chip.text);
          }}
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            openAssistant(chip.text);
          }}
          style={{
            position: 'fixed',
            left: chip.x,
            top: chip.y,
            zIndex: 1200,
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.35rem',
            padding: '0.4rem 0.75rem',
            borderRadius: '999px',
            border: '1px solid rgba(99, 102, 241, 0.35)',
            background: '#1e1b4b',
            color: '#fff',
            fontSize: '0.8rem',
            fontWeight: 600,
            boxShadow: '0 8px 24px rgba(15, 23, 42, 0.25)',
            cursor: 'pointer',
          }}
        >
          <Sparkles size={14} /> Ask AI
        </button>
      )}

      {open && (
        <div
          data-no-ai-assist
          onClick={() => setOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1300,
            background: 'rgba(15, 23, 42, 0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1rem',
          }}
        >
          <div
            className="card"
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: 520,
              maxHeight: '88vh',
              overflowY: 'auto',
              padding: '1.25rem',
              borderRadius: '1rem',
              boxShadow: '0 20px 50px rgba(15, 23, 42, 0.3)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.85rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Sparkles size={18} style={{ color: 'var(--primary, #4f46e5)' }} />
                <strong style={{ fontSize: '1rem' }}>AI Assistant</strong>
                <span className="badge" style={{ fontSize: '0.68rem', background: '#fef3c7', color: '#92400e', fontWeight: 700 }}>
                  PREMIUM
                </span>
              </div>
              <button
                type="button"
                className="btn btn-sm btn-outline"
                onClick={() => setOpen(false)}
                aria-label="Close AI Assistant"
              >
                <X size={15} />
              </button>
            </div>

            <div
              style={{
                background: 'var(--surface-2, #f8fafc)',
                border: '1px solid var(--border, #e2e8f0)',
                borderRadius: '0.7rem',
                padding: '0.7rem 0.85rem',
                marginBottom: '0.85rem',
                fontSize: '0.86rem',
                lineHeight: 1.5,
                maxHeight: 130,
                overflowY: 'auto',
              }}
            >
              <div style={{ fontSize: '0.72rem', fontWeight: 600, opacity: 0.65, marginBottom: '0.25rem' }}>
                Selected context
              </div>
              <div>{context}</div>
            </div>

            {needsPremium ? (
              <div style={{ textAlign: 'center', padding: '1rem 0.5rem' }}>
                <Crown size={30} style={{ color: '#d97706', marginBottom: '0.5rem' }} />
                <h4 style={{ marginBottom: '0.35rem' }}>Unlock Anywhere AI Assistant</h4>
                <p className="text-muted" style={{ fontSize: '0.88rem', marginBottom: '1rem' }}>
                  Double-click any exercise or highlight text anywhere on Article to get instant AI explanations with Premium.
                </p>
                <Link to="/wallet" className="btn btn-primary" onClick={() => setOpen(false)}>
                  Go to Premium
                </Link>
              </div>
            ) : (
              <form onSubmit={handleSubmit}>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '0.35rem' }}>
                  What is confusing you? (explain in your own words)
                </label>
                <textarea
                  className="input"
                  rows={3}
                  placeholder="e.g., Why is 'has been' used here instead of 'was'?"
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  style={{ width: '100%', resize: 'vertical', marginBottom: '0.75rem' }}
                  maxLength={500}
                />
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => setOpen(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary btn-sm" disabled={loading}>
                    {loading ? <Loader2 size={14} className="spin" /> : <Send size={14} />}
                    <span style={{ marginLeft: '0.35rem' }}>{loading ? 'Thinking...' : 'Submit'}</span>
                  </button>
                </div>
              </form>
            )}

            {error && (
              <div style={{ marginTop: '0.85rem', padding: '0.65rem 0.85rem', borderRadius: '0.65rem', background: '#fef2f2', color: '#991b1b', fontSize: '0.85rem' }}>
                {error}
              </div>
            )}

            {result?.answer && (
              <div
                style={{
                  marginTop: '1rem',
                  padding: '0.85rem',
                  borderRadius: '0.75rem',
                  background: '#eef2ff',
                  border: '1px solid #c7d2fe',
                  fontSize: '0.88rem',
                  lineHeight: 1.55,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.45rem' }}>
                  <strong style={{ color: '#312e81' }}>Explanation</strong>
                  {result.cached && (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.2rem', fontSize: '0.7rem', color: '#4338ca', fontWeight: 600 }}>
                      <Zap size={12} /> Instant Cache
                    </span>
                  )}
                </div>
                <p style={{ margin: '0 0 0.5rem', color: '#1e1b4b' }}>{result.answer.explanation}</p>
                {result.answer.example && (
                  <p style={{ margin: '0 0 0.45rem', color: '#334155', fontSize: '0.84rem' }}>
                    <strong>Example:</strong> {result.answer.example}
                  </p>
                )}
                {result.answer.tip && (
                  <p style={{ margin: 0, color: '#4338ca', fontSize: '0.82rem' }}>
                    <strong>Tip:</strong> {result.answer.tip}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
