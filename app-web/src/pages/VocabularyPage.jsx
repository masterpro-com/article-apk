import React, { useEffect, useState, useCallback } from 'react';
import { Bookmark, Search, Sparkles } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { LoadingState, EmptyState } from '../components/UI';

export function VocabularyPage({ searchQuery = '' }) {
  const { user, refreshUser } = useAuth();
  const { addToast } = useToast();
  const [words, setWords] = useState([]);
  const [filters, setFilters] = useState({ topic: '', difficulty: '', q: '', bookmarked: false });
  const [practiceWord, setPracticeWord] = useState(null);
  const [practiceInput, setPracticeInput] = useState('');
  const [practiceFeedback, setPracticeFeedback] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const p = new URLSearchParams();
      if (filters.topic) p.set('topic', filters.topic);
      if (filters.difficulty) p.set('difficulty', filters.difficulty);
      if (filters.q) p.set('q', filters.q);
      if (filters.bookmarked) p.set('bookmarked', '1');
      const res = await apiRequest(`/vocabulary?${p.toString()}`);
      setWords(res.words || []);
    } catch {
      // handled gracefully
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => { setFilters((f) => ({ ...f, q: searchQuery })); }, [searchQuery]);
  useEffect(() => { load(); }, [load]);

  const toggleBookmark = async (wordId) => {
    if (!user) return addToast('Please sign in to save words.', 'info');
    const res = await apiRequest(`/vocabulary/${wordId}/bookmark`, { method: 'POST' });
    setWords((prev) => prev.map((w) => (w.id === wordId ? { ...w, is_bookmarked: res.is_bookmarked ? 1 : 0 } : w)));
  };

  const submitPractice = async (e) => {
    e.preventDefault();
    if (!user) return addToast('Please sign in to practice.', 'info');
    try {
      const res = await apiRequest(`/vocabulary/${practiceWord.id}/practice`, {
        method: 'POST',
        body: { answer: practiceInput, mode: 'usage' },
      });
      setPracticeFeedback(res);
      refreshUser();
      if (res.progression?.xp_awarded) {
        addToast(`+${res.progression.xp_awarded} XP!`, 'success');
      }
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  return (
    <div className="grid" style={{ gap: '1.25rem' }}>
      <div>
        <h1>Vocabulary Builder</h1>
        <p className="text-muted">Academic IELTS vocabulary with Uzbek translations, synonyms, and AI sentence practice.</p>
      </div>

      <div className="card flex items-center gap-3" style={{ flexWrap: 'wrap' }}>
        <div className="flex items-center gap-2" style={{ flex: '1 1 200px' }}>
          <Search size={16} color="#64748B" />
          <input className="input" placeholder="Search English or Uzbek..." value={filters.q} onChange={(e) => setFilters({ ...filters, q: e.target.value })} />
        </div>
        <select className="select" style={{ width: 'auto' }} value={filters.difficulty} onChange={(e) => setFilters({ ...filters, difficulty: e.target.value })}>
          <option value="">All Levels</option>
          {['A2', 'B1', 'B2', 'C1'].map((d) => <option key={d} value={d}>{d}</option>)}
        </select>
        <button className={`btn btn-sm ${filters.bookmarked ? 'btn-primary' : 'btn-outline'}`} onClick={() => setFilters({ ...filters, bookmarked: !filters.bookmarked })}>
          <Bookmark size={14} /> My Collection
        </button>
      </div>

      {practiceWord && (
        <form onSubmit={submitPractice} className="card" style={{ borderColor: 'var(--blue-500)' }}>
          <div className="flex items-center justify-between mb-2">
            <h3>Practice Sentence with "{practiceWord.word}"</h3>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => { setPracticeWord(null); setPracticeFeedback(null); }}>Close</button>
          </div>
          <p className="text-muted mb-3">{practiceWord.definition} — <strong>{practiceWord.uzbek_translation}</strong></p>
          <div className="flex gap-2">
            <input className="input" required placeholder={`Write an IELTS sentence using "${practiceWord.word}"...`} value={practiceInput} onChange={(e) => setPracticeInput(e.target.value)} />
            <button type="submit" className="btn btn-accent"><Sparkles size={15} /> Check</button>
          </div>
          {practiceFeedback && (
            <div className={`mt-3 badge ${practiceFeedback.is_correct ? 'badge-green' : 'badge-amber'}`} style={{ whiteSpace: 'normal', padding: '0.6rem 0.85rem', borderRadius: 8 }}>
              {practiceFeedback.feedback}
            </div>
          )}
        </form>
      )}

      {loading ? <LoadingState /> : words.length === 0 ? (
        <EmptyState title="No vocabulary words found" />
      ) : (
        <div className="grid grid-3">
          {words.map((w) => (
            <div key={w.id} className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '0.65rem' }}>
              <div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <strong style={{ fontSize: '1.1rem', color: 'var(--navy-900)' }}>{w.word}</strong>
                    <span className="badge badge-blue">{w.difficulty}</span>
                  </div>
                  <button onClick={() => toggleBookmark(w.id)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: Number(w.is_bookmarked) === 1 ? 'var(--blue-600)' : '#94A3B8' }}>
                    <Bookmark size={18} fill={Number(w.is_bookmarked) === 1 ? 'currentColor' : 'none'} />
                  </button>
                </div>
                <div className="text-muted" style={{ fontSize: '0.8rem' }}>{w.phonetic} · {w.part_of_speech} · {w.topic}</div>
                <div style={{ fontWeight: 600, color: 'var(--emerald-600)', marginTop: '0.4rem', fontSize: '0.9rem' }}>{w.uzbek_translation}</div>
                <p className="text-sm mt-2" style={{ marginBottom: '0.4rem' }}>{w.definition}</p>
                <p className="text-muted" style={{ fontStyle: 'italic', margin: 0 }}>"{w.example_sentence}"</p>
              </div>
              <div className="flex items-center justify-between" style={{ paddingTop: '0.5rem', borderTop: '1px solid var(--slate-100)' }}>
                <span className="text-muted" style={{ fontSize: '0.76rem' }}>Synonyms: {w.synonyms?.join(', ') || '—'}</span>
                <button className="btn btn-outline btn-sm" onClick={() => { setPracticeWord(w); setPracticeInput(''); setPracticeFeedback(null); }}>Practice</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
