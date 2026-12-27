import React, { useEffect, useState, useCallback } from 'react';
import { Target, CheckCircle2, Trophy, RotateCcw, Trash2, BookmarkCheck, Plus } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export function DailyQuestsPanel() {
  const { user } = useAuth();
  const { addToast } = useToast();
  const [quests, setQuests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [claiming, setClaiming] = useState('');

  const load = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const data = await apiRequest('/quests/daily');
      setQuests(data.quests || []);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    load();
  }, [load]);

  const handleClaim = async (key) => {
    setClaiming(key);
    try {
      const res = await apiRequest('/quests/claim', {
        method: 'POST',
        body: { quest_key: key },
      });
      addToast(`Claimed +${res.xp_earned} XP & +${res.coins_earned} Coins!`, 'success');
      load();
    } catch (e) {
      addToast(e.message || 'Could not claim quest.', 'error');
    } finally {
      setClaiming('');
    }
  };

  if (!user) {
    return (
      <div className="card" style={{ padding: '1.25rem' }}>
        <h3 style={{ marginBottom: '0.35rem' }}>Daily Quests</h3>
        <p className="text-muted" style={{ margin: 0, fontSize: '0.9rem' }}>
          Sign in to unlock 3 daily quests and earn bonus XP + Coins every day.
        </p>
      </div>
    );
  }

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.4rem' }}>
        <Target size={22} />
        <h2 style={{ margin: 0 }}>Daily Quests</h2>
      </div>
      <p className="text-muted" style={{ marginBottom: '1rem', fontSize: '0.9rem' }}>
        Complete today&apos;s 3 mini-missions to claim bonus XP and Coins.
      </p>

      {loading ? (
        <div className="card" style={{ padding: '1.25rem' }}>Loading daily quests...</div>
      ) : (
        <div style={{ display: 'grid', gap: '0.75rem' }}>
          {quests.map((q) => {
            const pct = Math.min(100, Math.round((q.progress / Math.max(1, q.target)) * 100));
            return (
              <div key={q.key} className="card" style={{ padding: '1rem', display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
                <div style={{ flex: 1, minWidth: 220 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', marginBottom: '0.2rem' }}>
                    {q.claimed ? <CheckCircle2 size={17} style={{ color: '#16a34a' }} /> : <Trophy size={17} style={{ color: '#d97706' }} />}
                    <strong>{q.title}</strong>
                  </div>
                  <div className="text-muted" style={{ fontSize: '0.82rem', marginBottom: '0.45rem' }}>{q.description}</div>
                  <div style={{ height: 7, borderRadius: 999, background: 'var(--border, #e2e8f0)', overflow: 'hidden', maxWidth: 320 }}>
                    <div style={{ width: `${pct}%`, height: '100%', background: q.completed ? '#16a34a' : 'var(--primary, #4f46e5)', transition: 'width 0.3s ease' }} />
                  </div>
                  <div className="text-muted" style={{ fontSize: '0.76rem', marginTop: '0.25rem' }}>
                    {q.progress}/{q.target} · Reward: +{q.xp_reward} XP, +{q.coins_reward} Coins
                  </div>
                </div>

                {q.claimed ? (
                  <span className="badge" style={{ background: '#dcfce7', color: '#166534', fontWeight: 700 }}>Claimed</span>
                ) : q.completed ? (
                  <button className="btn btn-primary btn-sm" onClick={() => handleClaim(q.key)} disabled={claiming === q.key}>
                    {claiming === q.key ? 'Claiming...' : 'Claim Reward'}
                  </button>
                ) : (
                  <span className="badge">In Progress</span>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function MistakeBankPanel() {
  const { user } = useAuth();
  const { addToast } = useToast();
  const [mistakes, setMistakes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [answers, setAnswers] = useState({});
  const [retrying, setRetrying] = useState(0);

  const load = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const data = await apiRequest('/mistakes');
      setMistakes(data.mistakes || []);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    load();
  }, [load]);

  const handleRetry = async (m) => {
    const val = (answers[m.id] || '').trim();
    if (!val) {
      addToast('Select or type your answer first.', 'info');
      return;
    }
    setRetrying(m.id);
    try {
      const res = await apiRequest(`/mistakes/${m.id}/retry`, {
        method: 'POST',
        body: { answer: val },
      });
      if (res.correct) {
        addToast(res.xp_earned ? `Correct! Mistake resolved (+${res.xp_earned} XP)` : 'Correct!', 'success');
        load();
      } else {
        addToast('Not quite right yet — try reviewing the lesson and retry!', 'error');
      }
    } catch (e) {
      addToast(e.message || 'Retry failed.', 'error');
    } finally {
      setRetrying(0);
    }
  };

  const handleDelete = async (id) => {
    try {
      await apiRequest(`/mistakes/${id}`, { method: 'DELETE' });
      setMistakes((prev) => prev.filter((x) => x.id !== id));
    } catch (e) {
      addToast(e.message || 'Could not delete item.', 'error');
    }
  };

  if (!user) {
    return (
      <div className="card" style={{ padding: '1.25rem' }}>
        <h3 style={{ marginBottom: '0.35rem' }}>Mistake Bank</h3>
        <p className="text-muted" style={{ margin: 0, fontSize: '0.9rem' }}>
          Sign in to automatically collect wrong answers and retry them anytime.
        </p>
      </div>
    );
  }

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.4rem' }}>
        <RotateCcw size={22} />
        <h2 style={{ margin: 0 }}>Mistake Bank</h2>
      </div>
      <p className="text-muted" style={{ marginBottom: '1rem', fontSize: '0.9rem' }}>
        Wrong answers from Listening are saved here automatically. Solve them again to earn +5 XP!
      </p>

      {loading ? (
        <div className="card" style={{ padding: '1.25rem' }}>Loading mistakes...</div>
      ) : mistakes.length === 0 ? (
        <div className="card" style={{ padding: '1.25rem' }}>No mistakes saved yet — great job!</div>
      ) : (
        <div style={{ display: 'grid', gap: '0.75rem' }}>
          {mistakes.map((m) => (
            <div key={m.id} className="card" style={{ padding: '1rem', borderColor: m.is_resolved ? '#86efac' : undefined }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', marginBottom: '0.35rem', flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
                  <span className="badge">{m.source_type}</span>
                  {m.lesson_title && <span className="text-muted" style={{ fontSize: '0.78rem' }}>{m.lesson_title}</span>}
                  {m.is_resolved && <span className="badge" style={{ background: '#dcfce7', color: '#166534' }}>Resolved</span>}
                </div>
                <button className="btn btn-outline btn-sm" onClick={() => handleDelete(m.id)} aria-label="Delete mistake">
                  <Trash2 size={14} />
                </button>
              </div>
              <div style={{ fontWeight: 600, marginBottom: '0.55rem' }}>{m.question_text}</div>

              {!m.is_resolved && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center' }}>
                  {Array.isArray(m.options) && m.options.length > 0 ? (
                    <select
                      className="input"
                      value={answers[m.id] || ''}
                      onChange={(e) => setAnswers((p) => ({ ...p, [m.id]: e.target.value }))}
                      style={{ maxWidth: 260 }}
                    >
                      <option value="">Choose an answer...</option>
                      {m.options.map((o) => <option key={o} value={o}>{o}</option>)}
                    </select>
                  ) : (
                    <input
                      className="input"
                      type="text"
                      placeholder="Type corrected answer..."
                      value={answers[m.id] || ''}
                      onChange={(e) => setAnswers((p) => ({ ...p, [m.id]: e.target.value }))}
                      style={{ maxWidth: 240 }}
                    />
                  )}
                  <button className="btn btn-primary btn-sm" onClick={() => handleRetry(m)} disabled={retrying === m.id}>
                    {retrying === m.id ? 'Checking...' : 'Check'}
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function QuickVocabPanel() {
  const { user } = useAuth();
  const { addToast } = useToast();
  const [words, setWords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newWord, setNewWord] = useState('');

  const load = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const data = await apiRequest('/vocab/quick-list');
      setWords(data.words || []);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    load();
  }, [load]);

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!newWord.trim()) return;
    try {
      await apiRequest('/vocab/quick-save', {
        method: 'POST',
        body: { word: newWord.trim(), source: 'Manual' },
      });
      setNewWord('');
      addToast('Word saved!', 'success');
      load();
    } catch (err) {
      addToast(err.message || 'Could not save word.', 'error');
    }
  };

  const handleDelete = async (id) => {
    try {
      await apiRequest(`/vocab/quick/${id}`, { method: 'DELETE' });
      setWords((prev) => prev.filter((w) => w.id !== id));
    } catch (err) {
      addToast(err.message || 'Could not delete word.', 'error');
    }
  };

  if (!user) {
    return (
      <div className="card" style={{ padding: '1.25rem' }}>
        <h3 style={{ marginBottom: '0.35rem' }}>My Words</h3>
        <p className="text-muted" style={{ margin: 0, fontSize: '0.9rem' }}>
          Sign in to save words directly from Listening transcripts with one click.
        </p>
      </div>
    );
  }

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.4rem' }}>
        <BookmarkCheck size={22} />
        <h2 style={{ margin: 0 }}>My Words</h2>
      </div>
      <p className="text-muted" style={{ marginBottom: '1rem', fontSize: '0.9rem' }}>
        Words saved with 1-click from Listening transcripts or added below.
      </p>

      <form onSubmit={handleAdd} style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem', flexWrap: 'wrap' }}>
        <input
          className="input"
          placeholder="Add a new English word..."
          value={newWord}
          onChange={(e) => setNewWord(e.target.value)}
          style={{ maxWidth: 280 }}
        />
        <button className="btn btn-primary btn-sm" type="submit">
          <Plus size={14} /> Add Word
        </button>
      </form>

      {loading ? (
        <div className="card" style={{ padding: '1.25rem' }}>Loading words...</div>
      ) : words.length === 0 ? (
        <div className="card" style={{ padding: '1.25rem' }}>No saved words yet. Click any word inside a Listening transcript to save it!</div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '0.65rem' }}>
          {words.map((w) => (
            <div key={w.id} className="card" style={{ padding: '0.85rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.98rem' }}>{w.word}</div>
                <div className="text-muted" style={{ fontSize: '0.75rem' }}>{w.source_label}{w.context_snippet ? ` · ${w.context_snippet}` : ''}</div>
              </div>
              <button className="btn btn-outline btn-sm" onClick={() => handleDelete(w.id)} aria-label="Remove word">
                <Trash2 size={13} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
