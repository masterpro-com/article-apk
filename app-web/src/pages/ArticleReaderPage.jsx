import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Bookmark, Clock, ArrowLeft, CheckCircle2, XCircle, Highlighter, Trash2, Sparkles, Volume2, Square, MessageCircleQuestion, FileText } from 'lucide-react';
import { PdfViewer } from '../components/PdfViewer';
import { isUserPremium } from '../utils/premiumTheme';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { LoadingState } from '../components/UI';

export function ArticleReaderPage() {
  const { slug } = useParams();
  const { user, isTvMode, refreshUser } = useAuth();
  const { addToast } = useToast();
  const [data, setData] = useState(null);
  const [answers, setAnswers] = useState({});
  const [result, setResult] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [wordExplain, setWordExplain] = useState(null);
  const [explainingWord, setExplainingWord] = useState(false);
  const [quota, setQuota] = useState({ is_premium: false, article_ai_used: 0, article_ai_limit: 2, explain_used: 0, explain_limit: 3 });
  const [aiResult, setAiResult] = useState(null);
  const [aiBusy, setAiBusy] = useState(false);
  const [askOpen, setAskOpen] = useState(false);
  const [askInput, setAskInput] = useState('');
  const [speaking, setSpeaking] = useState(false);
  const [audioRate, setAudioRate] = useState(1.0);
  const hasPremium = isUserPremium(user);

  useEffect(() => {
    if (user) {
      apiRequest('/reading/ai-quota').then((q) => setQuota(q)).catch(() => {});
    }
    return () => {
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    };
  }, [user]);

  const runArticleAi = async (mode, lang = 'en', question = '') => {
    if (!user) return addToast('Please sign in to use Article AI tools.', 'info');
    if (!article?.id) return;
    setAiBusy(true);
    try {
      const res = await apiRequest(`/reading/articles/${article.id}/ai-helper`, {
        method: 'POST',
        body: { mode, lang, question },
      });
      setAiResult(res);
      setQuota((q) => ({ ...q, article_ai_used: res.article_ai_used, article_ai_limit: res.article_ai_limit, is_premium: res.is_premium }));
      if (mode === 'ask') setAskInput('');
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setAiBusy(false);
    }
  };

  const toggleReadAloud = () => {
    if (typeof window === 'undefined' || !window.speechSynthesis) {
      return addToast('Speech synthesis is not supported in this browser.', 'info');
    }
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    const text = `${article?.title || ''}. ${article?.content || ''}`;
    const utter = new SpeechSynthesisUtterance(text.slice(0, 6000));
    utter.lang = 'en-US';
    utter.rate = hasPremium ? audioRate : 1.0;
    utter.onend = () => setSpeaking(false);
    utter.onerror = () => setSpeaking(false);
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utter);
    setSpeaking(true);
  };

  const explainSelectedWord = async () => {
    const sel = (window.getSelection?.()?.toString() || selectedText || '').trim();
    if (!sel) return addToast('Please select a word or phrase first.', 'info');
    if (!user) return addToast('Please sign in to use Explain & Save.', 'info');
    setExplainingWord(true);
    try {
      const res = await apiRequest('/reading/explain-word', {
        method: 'POST',
        body: { word: sel.slice(0, 120), context: article?.title || '', save_flashcard: true },
      });
      setWordExplain(res);
      setQuota((q) => ({ ...q, explain_used: res.explain_used ?? q.explain_used, explain_limit: res.explain_limit ?? q.explain_limit }));
      if (res.saved) addToast(`"${res.word}" saved to Flashcards!`, 'success');
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setExplainingWord(false);
    }
  };
  const [highlights, setHighlights] = useState([]);
  const [selectedText, setSelectedText] = useState('');

  useEffect(() => {
    apiRequest(`/reading/articles/${slug}`)
      .then((res) => {
        setData(res);
        if (user && res?.article?.id) {
          apiRequest(`/highlights?target_type=article&target_id=${res.article.id}`)
            .then((h) => setHighlights(h.highlights || []))
            .catch(() => {});
        }
      })
      .catch((e) => addToast(e.message, 'error'));
  }, [slug, user, addToast]);

  if (!data) return <LoadingState />;

  const { article, questions, progress } = data;

  const HL_BG = { yellow: '#FEF08A', green: '#BBF7D0', blue: '#BFDBFE', pink: '#FBCFE8' };
  const captureSelection = () => {
    const sel = window.getSelection()?.toString().trim() || '';
    if (sel.length >= 2) setSelectedText(sel);
  };
  const saveHighlight = async (color) => {
    if (isTvMode) return;
    if (!user) return addToast('Please sign in to save highlights.', 'info');
    const txt = (window.getSelection()?.toString().trim() || selectedText).trim();
    if (!txt) return addToast('Select text in the article first, then tap a color.', 'info');
    try {
      const res = await apiRequest('/highlights', {
        method: 'POST',
        body: { target_type: 'article', target_id: article.id, page_num: 1, selected_text: txt, color },
      });
      setHighlights((prev) => [...prev, res.highlight]);
      setSelectedText('');
      window.getSelection()?.removeAllRanges();
      addToast('Highlight saved!', 'success');
    } catch (err) {
      addToast(err.message, 'error');
    }
  };
  const removeHighlight = async (id) => {
    try {
      await apiRequest(`/highlights/${id}`, { method: 'DELETE' });
      setHighlights((prev) => prev.filter((h) => h.id !== id));
    } catch (err) {
      addToast(err.message, 'error');
    }
  };
  const renderHighlightedPara = (para) => {
    if (!highlights.length) return para;
    let parts = [para];
    for (const h of highlights) {
      const next = [];
      for (const seg of parts) {
        if (typeof seg !== 'string') { next.push(seg); continue; }
        const idx = seg.toLowerCase().indexOf(h.selected_text.toLowerCase());
        if (idx === -1) { next.push(seg); continue; }
        if (idx > 0) next.push(seg.slice(0, idx));
        next.push(
          <mark
            key={`${h.id}-${idx}`}
            onClick={() => !isTvMode && window.confirm('Remove this highlight?') && removeHighlight(h.id)}
            title="Click to remove highlight"
            style={{ background: HL_BG[h.color] || HL_BG.yellow, padding: '0 2px', borderRadius: 3, cursor: isTvMode ? 'default' : 'pointer' }}
          >
            {seg.slice(idx, idx + h.selected_text.length)}
          </mark>
        );
        if (idx + h.selected_text.length < seg.length) next.push(seg.slice(idx + h.selected_text.length));
      }
      parts = next;
    }
    return parts;
  };

  const toggleBookmark = async () => {
    if (isTvMode) return;
    if (!user) return addToast('Please sign in to bookmark articles.', 'info');
    try {
      const res = await apiRequest(`/reading/articles/${article.id}/bookmark`, { method: 'POST' });
      setData({ ...data, progress: { ...progress, is_bookmarked: res.is_bookmarked ? 1 : 0 } });
      addToast(res.is_bookmarked ? 'Article saved!' : 'Removed from saved.', 'success');
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isTvMode) return;
    if (!user) return addToast('Please sign in to submit answers and earn XP.', 'info');
    setSubmitting(true);
    try {
      const res = await apiRequest(`/reading/articles/${article.id}/submit`, {
        method: 'POST',
        body: { answers },
      });
      setResult(res);
      refreshUser();
      addToast(`Completed! Score: ${res.score_percent}% (+${res.progression?.xp_awarded || 0} XP)`, 'success');
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid" style={{ gap: '1.25rem', maxWidth: 860, margin: '0 auto' }}>
      <div className="flex items-center justify-between">
        <Link to="/reading" className="btn btn-outline btn-sm"><ArrowLeft size={15} /> Back to Library</Link>
        {!isTvMode && (
          <button className="btn btn-outline btn-sm" onClick={toggleBookmark}>
            <Bookmark size={15} fill={Number(progress?.is_bookmarked) === 1 ? 'currentColor' : 'none'} />
            {Number(progress?.is_bookmarked) === 1 ? 'Saved' : 'Save'}
          </button>
        )}
      </div>

      <article className="card" style={{ padding: '2rem' }}>
        <div className="flex items-center gap-2 mb-3">
          <span className="badge badge-blue">{article.category_name}</span>
          <span className="badge badge-navy">{article.difficulty}</span>
          <span className="text-muted flex items-center gap-2"><Clock size={14} /> {article.reading_time_min} min read</span>
        </div>

        <h1 style={{ fontSize: '1.75rem', lineHeight: 1.25 }}>{article.title}</h1>
        {article.cover_image_url && (
          <img src={article.cover_image_url} alt={article.title} style={{ width: '100%', maxHeight: 320, objectFit: 'cover', borderRadius: 10, margin: '1rem 0' }} />
        )}

        {!isTvMode && (
          <div style={{ marginTop: '1rem', padding: '0.75rem 0.9rem', borderRadius: 12, background: 'linear-gradient(135deg, #F8FAFC, #EEF2FF)', border: '1px solid #C7D2FE' }}>
            <div className="flex items-center justify-between gap-2" style={{ flexWrap: 'wrap' }}>
              <div className="flex items-center gap-2" style={{ flexWrap: 'wrap' }}>
                <button type="button" className="btn btn-outline btn-sm" disabled={aiBusy} onClick={() => runArticleAi('tldr', 'en')}>
                  <FileText size={13} /> TL;DR (EN)
                </button>
                <button type="button" className="btn btn-outline btn-sm" disabled={aiBusy} onClick={() => runArticleAi('tldr', 'uz')}>
                  <FileText size={13} /> Qisqacha (UZ)
                </button>
                <button type="button" className="btn btn-outline btn-sm" disabled={aiBusy} onClick={() => runArticleAi('simplify', 'en')}>
                  <Sparkles size={13} /> Simplify (B1)
                </button>
                <button type="button" className={`btn btn-sm ${askOpen ? 'btn-primary' : 'btn-outline'}`} onClick={() => setAskOpen((o) => !o)}>
                  <MessageCircleQuestion size={13} /> Ask AI
                </button>
                <button type="button" className={`btn btn-sm ${speaking ? 'btn-accent' : 'btn-outline'}`} onClick={toggleReadAloud}>
                  {speaking ? <><Square size={12} /> Stop Audio</> : <><Volume2 size={14} /> Read Aloud</>}
                </button>
                {hasPremium && (
                  <select
                    className="select"
                    style={{ width: 'auto', padding: '0.22rem 0.5rem', fontSize: '0.78rem' }}
                    value={audioRate}
                    onChange={(e) => setAudioRate(Number(e.target.value))}
                  >
                    {[0.8, 1.0, 1.2, 1.5].map((r) => <option key={r} value={r}>{r}x</option>)}
                  </select>
                )}
              </div>
              {!hasPremium && user && (
                <span className="text-muted" style={{ fontSize: '0.78rem' }}>
                  Free AI: {Math.max(0, (quota.article_ai_limit || 2) - (quota.article_ai_used || 0))}/{quota.article_ai_limit || 2} left today
                  {!user.trial_used_at && <> · <Link to="/wallet" style={{ color: 'var(--blue-600)', fontWeight: 600 }}>3-Day Free Trial</Link></>}
                </span>
              )}
            </div>

            {askOpen && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (askInput.trim()) runArticleAi('ask', 'en', askInput.trim());
                }}
                className="flex gap-2 mt-2"
              >
                <input
                  className="input"
                  placeholder="Ask anything about this article (EN or UZ)..."
                  value={askInput}
                  onChange={(e) => setAskInput(e.target.value)}
                />
                <button type="submit" className="btn btn-primary btn-sm" disabled={aiBusy || !askInput.trim()}>
                  {aiBusy ? '...' : 'Ask'}
                </button>
              </form>
            )}

            {aiResult && (
              <div style={{ marginTop: '0.75rem', padding: '0.75rem', borderRadius: 10, background: '#fff', border: '1px solid #E2E8F0', fontSize: '0.9rem', lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>
                <div className="flex items-center justify-between mb-1">
                  <strong style={{ fontSize: '0.8rem', color: '#4338CA', textTransform: 'uppercase' }}>
                    ✨ AI {aiResult.mode === 'tldr' ? `Summary (${aiResult.lang?.toUpperCase()})` : aiResult.mode === 'simplify' ? 'Simplified B1 Version' : 'Article Answer'}
                  </strong>
                  <button type="button" onClick={() => setAiResult(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#94A3B8', fontSize: '0.8rem' }}>✕</button>
                </div>
                {aiResult.result}
              </div>
            )}
          </div>
        )}


        {!isTvMode && (
          <div className="flex items-center justify-between gap-2" style={{ background: 'var(--slate-50)', padding: '0.5rem 0.75rem', borderRadius: 10, marginTop: '1rem', flexWrap: 'wrap' }}>
            <span className="flex items-center gap-1 text-muted" style={{ fontSize: '0.8rem' }}>
              <Highlighter size={14} /> Select text &amp; tap color to highlight:
            </span>
            <div className="flex items-center gap-2">
              {Object.entries(HL_BG).map(([k, bg]) => (
                <button
                  key={k}
                  type="button"
                  title={`Highlight ${k}`}
                  onClick={() => saveHighlight(k)}
                  style={{ width: 22, height: 22, borderRadius: '50%', border: '2px solid #fff', boxShadow: '0 0 0 1px #cbd5e1', background: bg, cursor: 'pointer' }}
                />
              ))}
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={explainSelectedWord}
                disabled={explainingWord}
                style={{ marginLeft: 4 }}
                title={hasPremium ? 'Unlimited Explain & Save' : `${Math.max(0, (quota.explain_limit || 3) - (quota.explain_used || 0))}/${quota.explain_limit || 3} free left today`}
              >
                <Sparkles size={13} /> {explainingWord ? 'Explaining...' : 'Explain & Save'}
              </button>
            </div>
          </div>
        )}
        {wordExplain && (
          <div style={{ marginTop: '0.75rem', padding: '0.85rem', borderRadius: 10, background: '#EEF2FF', border: '1px solid #C7D2FE', fontSize: '0.88rem' }}>
            <div className="flex items-center justify-between">
              <strong>✨ {wordExplain.word} — {wordExplain.uzbek_meaning}</strong>
              {wordExplain.saved && <span className="badge badge-green">Saved to Flashcards</span>}
            </div>
            {wordExplain.explanation && <div style={{ marginTop: 4 }}>{wordExplain.explanation}</div>}
            {wordExplain.example && <div className="text-muted" style={{ marginTop: 4, fontStyle: 'italic' }}>Ex: {wordExplain.example}</div>}
          </div>
        )}

        <div
          onMouseUp={captureSelection}
          onTouchEnd={captureSelection}
          style={{ lineHeight: 1.8, fontSize: '1.03rem', color: 'var(--slate-700)', marginTop: '1.25rem' }}
        >
          {(article.content || '').split('\n\n').map((para, i) => <p key={i} style={{ marginBottom: '1rem' }}>{renderHighlightedPara(para)}</p>)}
        </div>

        {highlights.length > 0 && (
          <div style={{ marginTop: '1.25rem', padding: '0.85rem', background: 'var(--slate-50)', borderRadius: 10 }}>
            <strong style={{ fontSize: '0.86rem' }}>Your Saved Highlights ({highlights.length})</strong>
            <div className="grid" style={{ gap: '0.35rem', marginTop: '0.5rem' }}>
              {highlights.map((h) => (
                <div key={h.id} className="flex items-center justify-between gap-2" style={{ background: '#fff', padding: '0.4rem 0.65rem', borderRadius: 6, borderLeft: `4px solid ${HL_BG[h.color] || HL_BG.yellow}` }}>
                  <span style={{ fontSize: '0.84rem' }}>{h.selected_text}</span>
                  {!isTvMode && (
                    <button type="button" onClick={() => removeHighlight(h.id)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#94A3B8' }}>
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {article.pdf_url && (
          <div style={{ marginTop: '1.5rem' }}>
            <h3 className="mb-2">Attached PDF Material</h3>
            <PdfViewer pdfId={article.id} fileUrl={article.pdf_url} title={article.title} targetType="article" />
          </div>
        )}

        {article.highlighted_vocab?.length > 0 && (
          <div style={{ marginTop: '1.5rem', paddingTop: '1rem', borderTop: '1px solid var(--slate-200)' }}>
            <div className="text-sm" style={{ fontWeight: 600, marginBottom: '0.5rem' }}>Key Vocabulary in This Article:</div>
            <div className="flex gap-2" style={{ flexWrap: 'wrap' }}>
              {article.highlighted_vocab.map((w) => <span key={w} className="badge badge-blue">{w}</span>)}
            </div>
          </div>
        )}
      </article>

      {(questions || []).length > 0 && (
        <form onSubmit={handleSubmit} className="card" style={{ padding: '1.75rem' }}>
          <h2 className="mb-4">Comprehension Check</h2>
          <div className="grid" style={{ gap: '1.25rem' }}>
            {questions.map((q, idx) => {
              const qResult = result?.results?.find((r) => r.question_id === q.id);
              return (
                <div key={q.id} style={{ paddingBottom: '1rem', borderBottom: '1px solid var(--slate-100)' }}>
                  <div style={{ fontWeight: 600, marginBottom: '0.6rem' }}>
                    {idx + 1}. {q.question_text}
                  </div>

                  {(q.question_type === 'mcq' || q.question_type === 'tfng') ? (
                    <div className="grid" style={{ gap: '0.45rem' }}>
                      {(q.options || []).map((opt) => (
                        <label key={opt} className="flex items-center gap-2 text-sm" style={{ cursor: isTvMode ? 'default' : 'pointer', padding: '0.4rem 0.6rem', borderRadius: 6, background: answers[q.id] === opt ? 'var(--sky-100)' : 'var(--slate-50)' }}>
                          <input
                            type="radio"
                            disabled={isTvMode}
                            name={`q_${q.id}`}
                            value={opt}
                            checked={answers[q.id] === opt}
                            onChange={(e) => setAnswers({ ...answers, [q.id]: e.target.value })}
                          />
                          <span>{opt}</span>
                        </label>
                      ))}
                    </div>
                  ) : q.question_type === 'open_ended' ? (
                    <textarea
                      className="textarea"
                      disabled={isTvMode}
                      style={{ minHeight: 90 }}
                      placeholder="Write your answer in your own words (evaluated by AI)..."
                      value={answers[q.id] || ''}
                      onChange={(e) => setAnswers({ ...answers, [q.id]: e.target.value })}
                    />
                  ) : (
                    <input
                      className="input"
                      disabled={isTvMode}
                      placeholder="Type a short answer..."
                      value={answers[q.id] || ''}
                      onChange={(e) => setAnswers({ ...answers, [q.id]: e.target.value })}
                    />
                  )}

                  {qResult && (
                    <div className={`mt-2 badge ${qResult.is_correct ? 'badge-green' : 'badge-red'}`} style={{ display: 'flex', borderRadius: 8, padding: '0.6rem 0.85rem', whiteSpace: 'normal', alignItems: 'flex-start' }}>
                      {qResult.is_correct ? <CheckCircle2 size={16} /> : <XCircle size={16} />}
                      <div>
                        <strong>{qResult.is_correct ? 'Correct' : `Incorrect (Answer: ${qResult.correct_answer})`}</strong>
                        <div style={{ fontWeight: 400, marginTop: 2 }}>{qResult.explanation}</div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {!isTvMode && (
            <button type="submit" className="btn btn-primary mt-4" disabled={submitting}>
              {submitting ? 'Checking with AI...' : 'Submit Answers'}
            </button>
          )}
        </form>
      )}
    </div>
  );
}
