import React, { useEffect, useState } from 'react';
import { CheckCircle2, XCircle, ArrowLeft } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { LoadingState } from '../components/UI';

export function GrammarPage({ searchQuery = '' }) {
  const { user, refreshUser } = useAuth();
  const { addToast } = useToast();
  const [lessons, setLessons] = useState([]);
  const [active, setActive] = useState(null);
  const [answers, setAnswers] = useState({});
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    apiRequest('/grammar/lessons')
      .then((res) => setLessons(res.lessons || []))
      .catch(() => {}).finally(() => setLoading(false));
  }, []);

  const openLesson = async (slug) => {
    setLoading(true);
    setResult(null);
    setAnswers({});
    try {
      const res = await apiRequest(`/grammar/lessons/${slug}`);
      setActive(res);
    } finally {
      setLoading(false);
    }
  };

  const submitExercises = async (e) => {
    e.preventDefault();
    if (!user) return addToast('Please sign in to submit grammar exercises.', 'info');
    setSubmitting(true);
    try {
      const res = await apiRequest(`/grammar/lessons/${active.lesson.id}/submit`, {
        method: 'POST',
        body: { answers },
      });
      setResult(res);
      refreshUser();
      addToast(`Score: ${res.score_percent}% (+${res.progression?.xp_awarded || 0} XP)`, 'success');
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingState />;

  if (active) {
    const { lesson, exercises } = active;
    return (
      <div className="grid" style={{ gap: '1.25rem', maxWidth: 820, margin: '0 auto' }}>
        <div>
          <button className="btn btn-outline btn-sm" onClick={() => setActive(null)}><ArrowLeft size={15} /> All Lessons</button>
        </div>

        <div className="card" style={{ padding: '1.75rem' }}>
          <div className="flex items-center gap-2 mb-2">
            <span className="badge badge-blue">{lesson.category}</span>
            <span className="badge badge-navy">{lesson.difficulty}</span>
          </div>
          <h2>{lesson.title}</h2>
          <p style={{ lineHeight: 1.7, color: 'var(--slate-700)', whiteSpace: 'pre-line' }}>{lesson.explanation_md}</p>
          {lesson.examples?.length > 0 && (
            <div style={{ background: 'var(--slate-50)', padding: '0.85rem 1rem', borderRadius: 8, marginTop: '0.75rem' }}>
              <strong className="text-sm">Examples:</strong>
              <ul style={{ margin: '0.4rem 0 0', paddingLeft: '1.1rem', fontSize: '0.9rem' }}>
                {lesson.examples.map((ex, i) => <li key={i}>{ex}</li>)}
              </ul>
            </div>
          )}
        </div>

        <form onSubmit={submitExercises} className="card" style={{ padding: '1.75rem' }}>
          <h3 className="mb-3">Practice Exercises</h3>
          <div className="grid" style={{ gap: '1rem' }}>
            {exercises.map((ex, idx) => {
              const r = result?.results?.find((x) => x.exercise_id === ex.id);
              return (
                <div key={ex.id} style={{ paddingBottom: '0.85rem', borderBottom: '1px solid var(--slate-100)' }}>
                  <div style={{ fontWeight: 600, marginBottom: '0.5rem' }}>
                    {idx + 1}. [{ex.exercise_type.replace('_', ' ')}] {ex.question_text}
                  </div>
                  {ex.exercise_type === 'mcq' ? (
                    <div className="grid" style={{ gap: '0.4rem' }}>
                      {ex.options.map((opt) => (
                        <label key={opt} className="flex items-center gap-2 text-sm" style={{ cursor: 'pointer' }}>
                          <input type="radio" name={`ex_${ex.id}`} value={opt} checked={answers[ex.id] === opt} onChange={(e) => setAnswers({ ...answers, [ex.id]: e.target.value })} />
                          <span>{opt}</span>
                        </label>
                      ))}
                    </div>
                  ) : (
                    <input className="input" placeholder="Type your answer..." value={answers[ex.id] || ''} onChange={(e) => setAnswers({ ...answers, [ex.id]: e.target.value })} />
                  )}

                  {r && (
                    <div className={`mt-2 badge ${r.is_correct ? 'badge-green' : 'badge-red'}`} style={{ display: 'flex', borderRadius: 8, padding: '0.6rem 0.85rem', whiteSpace: 'normal' }}>
                      {r.is_correct ? <CheckCircle2 size={16} /> : <XCircle size={16} />}
                      <div>
                        <strong>{r.is_correct ? 'Correct' : `Answer: ${r.correct_answer}`}</strong>
                        <div style={{ fontWeight: 400 }}>{r.explanation}</div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          <button type="submit" className="btn btn-primary mt-4" disabled={submitting}>
            {submitting ? 'Checking...' : 'Check Grammar Answers'}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="grid" style={{ gap: '1.25rem' }}>
      <div>
        <h1>Grammar Studio</h1>
        <p className="text-muted">Targeted IELTS grammar rules with MCQ, sentence correction, and transformation drills.</p>
      </div>
      <div className="grid grid-2">
        {lessons.filter((item) => !searchQuery.trim() || `${item.title || ''} ${item.topic || ''} ${item.category || ''}`.toLowerCase().includes(searchQuery.trim().toLowerCase())).map((l) => (
          <div key={l.id} className="card" style={{ cursor: 'pointer' }} onClick={() => openLesson(l.slug)}>
            <div className="flex items-center justify-between mb-2">
              <span className="badge badge-blue">{l.category}</span>
              <span className="badge badge-navy">{l.difficulty}</span>
            </div>
            <h3>{l.title}</h3>
            {Number(l.is_completed) === 1 && (
              <span className="badge badge-green mt-2"><CheckCircle2 size={13} /> Best: {l.best_score}%</span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
