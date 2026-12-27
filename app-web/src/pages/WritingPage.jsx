import React, { useEffect, useState } from 'react';
import { PenTool, Sparkles, History } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { LoadingState } from '../components/UI';

export function WritingPage({ searchQuery = '' }) {
  const { user, refreshUser } = useAuth();
  const { addToast } = useToast();
  const [prompts, setPrompts] = useState([]);
  const [selectedPrompt, setSelectedPrompt] = useState(null);
  const [essay, setEssay] = useState('');
  const [evaluation, setEvaluation] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    Promise.all([
      apiRequest('/writing/prompts'),
      user ? apiRequest('/writing/submissions') : Promise.resolve({ submissions: [] }),
    ])
      .then(([pRes, hRes]) => {
        setPrompts(pRes.prompts || []);
        if (pRes.prompts?.length) setSelectedPrompt(pRes.prompts[0]);
        setHistory(hRes.submissions || []);
      })
      .catch(() => {}).finally(() => setLoading(false));
  }, [user]);

  if (loading) return <LoadingState />;

  const wordCount = essay.trim() ? essay.trim().split(/\s+/).length : 0;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!user) return addToast('Please sign in to submit an essay.', 'info');
    if (!selectedPrompt) return;
    setSubmitting(true);
    try {
      const res = await apiRequest('/writing/submit', {
        method: 'POST',
        body: { prompt_id: selectedPrompt.id, essay_text: essay },
      });
      setEvaluation(res.submission);
      refreshUser();
      const hRes = await apiRequest('/writing/submissions');
      setHistory(hRes.submissions || []);
      addToast(`Essay evaluated! (+${res.progression?.xp_awarded || 0} XP)`, 'success');
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid" style={{ gap: '1.25rem' }}>
      <div>
        <h1>IELTS Writing Practice</h1>
        <p className="text-muted">Task 1 & Task 2 essays with AI band estimation, grammar analysis, and improvement steps.</p>
      </div>

      <div className="grid grid-2" style={{ alignItems: 'start' }}>
        <div className="card">
          <label className="text-sm" style={{ fontWeight: 600 }}>Select Writing Prompt</label>
          <select
            className="select mt-2 mb-3"
            value={selectedPrompt?.id || ''}
            onChange={(e) => {
              const p = prompts.find((x) => x.id === Number(e.target.value));
              setSelectedPrompt(p || null);
              setEvaluation(null);
            }}
          >
            {prompts.filter((item) => !searchQuery.trim() || `${item.title || ''} ${item.prompt_text || ''} ${item.task_type || ''}`.toLowerCase().includes(searchQuery.trim().toLowerCase())).map((p) => (
              <option key={p.id} value={p.id}>
                [{p.task_type.toUpperCase()} · {p.difficulty}] {p.title}
              </option>
            ))}
          </select>

          {selectedPrompt && (
            <div style={{ background: 'var(--slate-50)', padding: '1rem', borderRadius: 8, marginBottom: '1rem', fontSize: '0.94rem', lineHeight: 1.6 }}>
              <div className="flex items-center justify-between mb-2">
                <span className="badge badge-navy">{selectedPrompt.task_type.toUpperCase()}</span>
                <span className="text-muted">Min {selectedPrompt.min_words} words</span>
              </div>
              {selectedPrompt.prompt_text}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <textarea
              className="textarea"
              style={{ minHeight: 260 }}
              placeholder="Write your IELTS essay here..."
              value={essay}
              onChange={(e) => setEssay(e.target.value)}
            />
            <div className="flex items-center justify-between mt-3">
              <span className={`badge ${selectedPrompt && wordCount >= selectedPrompt.min_words ? 'badge-green' : 'badge-amber'}`}>
                {wordCount} words
              </span>
              <button type="submit" className="btn btn-primary" disabled={submitting}>
                <Sparkles size={16} /> {submitting ? 'Evaluating...' : 'Evaluate with AI'}
              </button>
            </div>
          </form>
        </div>

        <div className="grid" style={{ gap: '1rem' }}>
          {evaluation && (
            <div className="card" style={{ borderColor: 'var(--blue-500)' }}>
              <div className="flex items-center justify-between mb-3">
                <h3>AI Evaluation Result</h3>
                <span className="badge badge-navy" style={{ fontSize: '1rem', padding: '0.35rem 0.85rem' }}>
                  Est. Band {evaluation.estimated_band}
                </span>
              </div>
              <p className="text-muted" style={{ fontSize: '0.8rem', marginBottom: '0.85rem' }}>{evaluation.disclaimer}</p>

              <div className="grid grid-2 mb-3" style={{ gap: '0.5rem' }}>
                <div className="badge badge-blue">Task Response: {evaluation.task_score}</div>
                <div className="badge badge-blue">Coherence: {evaluation.coherence_score}</div>
                <div className="badge badge-blue">Lexical Resource: {evaluation.vocab_score}</div>
                <div className="badge badge-blue">Grammar: {evaluation.grammar_score}</div>
              </div>

              {evaluation.ai_feedback?.coherence_feedback && (
                <p className="text-sm"><strong>Coherence:</strong> {evaluation.ai_feedback.coherence_feedback}</p>
              )}
              {evaluation.ai_feedback?.improvement_plan && (
                <p className="text-sm"><strong>How to Improve:</strong> {evaluation.ai_feedback.improvement_plan}</p>
              )}
              {evaluation.ai_feedback?.model_rewrite && (
                <div style={{ marginTop: '0.85rem', padding: '0.85rem', borderRadius: 10, background: 'linear-gradient(135deg, #EEF2FF, #F5F3FF)', border: '1px solid #C7D2FE' }}>
                  <div className="flex items-center gap-1 mb-1" style={{ fontWeight: 700, color: '#4338CA', fontSize: '0.88rem' }}>
                    <Sparkles size={15} /> Band 8.5–9.0 Model Rewrite (Premium)
                  </div>
                  <div style={{ fontSize: '0.88rem', lineHeight: 1.6, whiteSpace: 'pre-wrap', color: '#1E1B4B' }}>
                    {evaluation.ai_feedback.model_rewrite}
                  </div>
                </div>
              )}
              {evaluation.ai_feedback?.grammar_errors?.length > 0 && (
                <div className="mt-3">
                  <strong className="text-sm">Grammar Corrections:</strong>
                  <ul style={{ paddingLeft: '1.1rem', fontSize: '0.85rem', margin: '0.4rem 0' }}>
                    {evaluation.ai_feedback.grammar_errors.slice(0, 5).map((g, i) => (
                      <li key={i} style={{ marginBottom: 4 }}>
                        <span style={{ color: 'var(--rose-600)', textDecoration: 'line-through' }}>{g.original}</span> →{' '}
                        <span style={{ color: 'var(--emerald-600)', fontWeight: 600 }}>{g.correction}</span> ({g.reason})
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          <div className="card">
            <h3 className="flex items-center gap-2 mb-3"><History size={18} /> Recent Submissions</h3>
            {history.length === 0 ? (
              <p className="text-muted">No essays submitted yet.</p>
            ) : (
              <div className="grid" style={{ gap: '0.6rem' }}>
                {history.slice(0, 6).map((h) => (
                  <div key={h.id} style={{ padding: '0.65rem', background: 'var(--slate-50)', borderRadius: 8, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: '0.88rem' }}>{h.prompt_title}</div>
                      <div className="text-muted" style={{ fontSize: '0.78rem' }}>{h.word_count} words · {h.created_at}</div>
                    </div>
                    <span className="badge badge-navy">Band {h.estimated_band}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
