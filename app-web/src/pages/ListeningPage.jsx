import React, { useEffect, useState, useRef, useCallback } from 'react';
import {
  Headphones, Play, Pause, Square, ArrowLeft, CheckCircle2, XCircle,
  Eye, EyeOff, Trophy, Lock, BookmarkPlus, ShieldCheck
} from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const LIMIT_SECONDS = 60;

function formatTimer(sec) {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${String(r).padStart(2, '0')}`;
}

function lsKey(userId, lessonId) {
  return `article_lt_used_${userId || 'guest'}_${lessonId}`;
}

export function ListeningPage() {
  const { user } = useAuth();
  const { addToast } = useToast();
  const [lessons, setLessons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [active, setActive] = useState(null);
  const [mode, setMode] = useState('practice'); // 'practice' | 'exam'
  const [answers, setAnswers] = useState({});
  const [result, setResult] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // Audio playback
  const [playing, setPlaying] = useState(false);
  const [paused, setPaused] = useState(false);
  const [speed, setSpeed] = useState(1.0);
  const [examPlayed, setExamPlayed] = useState(false);
  const audioRef = useRef(null);

  // Transcript 60s cumulative timer
  const [showTranscript, setShowTranscript] = useState(false);
  const [usedSeconds, setUsedSeconds] = useState(0);
  const usedRef = useRef(0);
  const lastSyncRef = useRef(0);
  const [savingWord, setSavingWord] = useState('');

  const syncTranscriptTime = useCallback(async (lessonId, secs) => {
    if (!user || !lessonId) return;
    const clamped = Math.min(LIMIT_SECONDS, Math.max(0, Math.floor(secs)));
    if (clamped <= lastSyncRef.current && clamped < LIMIT_SECONDS) return;
    lastSyncRef.current = clamped;
    try {
      await apiRequest(`/listening/lessons/${lessonId}/transcript-time`, {
        method: 'POST',
        body: { seconds_used: clamped },
      });
    } catch {
      // ignore network blip; localStorage still holds it
    }
  }, [user]);

  const stopAudio = useCallback(() => {
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    setPlaying(false);
    setPaused(false);
  }, []);

  const loadLessons = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiRequest('/listening/lessons');
      setLessons(data.lessons || []);
    } catch (e) {
      addToast(e.message || 'Could not load listening lessons.', 'error');
    } finally {
      setLoading(false);
    }
  }, [addToast]);

  useEffect(() => {
    loadLessons();
    return () => stopAudio();
  }, [loadLessons, stopAudio]);

  // Cumulative 60s countdown tick when transcript is visible (and before review unlock)
  const reviewUnlocked = Boolean(result?.review_unlocked);
  const remaining = Math.max(0, LIMIT_SECONDS - usedSeconds);
  const transcriptLocked = !reviewUnlocked && (mode === 'exam' || remaining <= 0);

  useEffect(() => {
    if (!active || !showTranscript || reviewUnlocked || mode === 'exam') return undefined;
    if (usedRef.current >= LIMIT_SECONDS) {
      setShowTranscript(false);
      return undefined;
    }

    const tick = () => {
      if (document.hidden) return;
      const next = Math.min(LIMIT_SECONDS, usedRef.current + 1);
      usedRef.current = next;
      setUsedSeconds(next);
      try {
        localStorage.setItem(lsKey(user?.id, active.id), String(next));
      } catch {}
      if (next % 5 === 0 || next >= LIMIT_SECONDS) {
        syncTranscriptTime(active.id, next);
      }
      if (next >= LIMIT_SECONDS) {
        setShowTranscript(false);
        addToast('Transcript limit (1:00) reached. Submit to unlock full review!', 'info');
      }
    };

    const timer = window.setInterval(tick, 1000);
    return () => {
      window.clearInterval(timer);
      syncTranscriptTime(active.id, usedRef.current);
    };
  }, [active, showTranscript, reviewUnlocked, mode, user?.id, syncTranscriptTime, addToast]);

  const openLesson = (lesson, chosenMode = 'practice') => {
    stopAudio();
    const serverUsed = Number(lesson.transcript_seconds_used || 0);
    let localUsed = 0;
    try {
      localUsed = Number(localStorage.getItem(lsKey(user?.id, lesson.id)) || 0);
    } catch {}
    const initialUsed = Math.min(LIMIT_SECONDS, Math.max(serverUsed, localUsed));
    usedRef.current = initialUsed;
    lastSyncRef.current = serverUsed;

    setActive(lesson);
    setMode(chosenMode);
    setAnswers({});
    setResult(null);
    setExamPlayed(false);
    setShowTranscript(false);
    setUsedSeconds(initialUsed);
  };

  const toggleTranscript = () => {
    if (reviewUnlocked) {
      setShowTranscript((v) => !v);
      return;
    }
    if (mode === 'exam') {
      addToast('Transcript is locked during Exam mode.', 'info');
      return;
    }
    if (!showTranscript && usedRef.current >= LIMIT_SECONDS) {
      addToast('You have used your 1-minute transcript peek. Submit to unlock full review.', 'info');
      return;
    }
    setShowTranscript((v) => {
      const next = !v;
      if (!next && active) {
        syncTranscriptTime(active.id, usedRef.current);
      }
      return next;
    });
  };

  const handlePlay = () => {
    if (!active) return;
    if (mode === 'exam' && examPlayed && !playing && !paused) {
      addToast('Exam mode allows only 1 audio play.', 'info');
      return;
    }

    if (active.audio_url && audioRef.current) {
      audioRef.current.playbackRate = speed;
      if (paused) {
        audioRef.current.play();
        setPaused(false);
        setPlaying(true);
        return;
      }
      audioRef.current.play();
      setPlaying(true);
      setPaused(false);
      if (mode === 'exam') setExamPlayed(true);
      return;
    }

    if (typeof window === 'undefined' || !window.speechSynthesis) {
      addToast('Audio synthesis is not supported in this browser.', 'error');
      return;
    }
    if (paused) {
      window.speechSynthesis.resume();
      setPaused(false);
      setPlaying(true);
      return;
    }
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(active.transcript);
    utter.lang = 'en-GB';
    utter.rate = speed;
    utter.onend = () => {
      setPlaying(false);
      setPaused(false);
    };
    utter.onerror = () => {
      setPlaying(false);
      setPaused(false);
    };
    window.speechSynthesis.speak(utter);
    setPlaying(true);
    setPaused(false);
    if (mode === 'exam') setExamPlayed(true);
  };

  const handlePause = () => {
    if (active?.audio_url && audioRef.current) {
      audioRef.current.pause();
      setPaused(true);
      setPlaying(false);
      return;
    }
    if (window.speechSynthesis && playing) {
      window.speechSynthesis.pause();
      setPaused(true);
      setPlaying(false);
    }
  };

  const handleSubmit = async () => {
    if (!user) {
      addToast('Please sign in to submit answers and earn XP.', 'info');
      return;
    }
    setSubmitting(true);
    stopAudio();
    try {
      const data = await apiRequest(`/listening/lessons/${active.id}/submit`, {
        method: 'POST',
        body: { answers, mode },
      });
      setResult(data);
      setShowTranscript(true); // Auto-unlock full transcript for Review!
      addToast(`Score: ${data.score}/${data.total} (+${data.xp_earned} XP, +${data.coins_earned} Coins)`, 'success');
      loadLessons();
    } catch (e) {
      addToast(e.message || 'Could not grade your answers.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveWord = async (rawWord) => {
    if (!user) {
      addToast('Sign in to save words to your list.', 'info');
      return;
    }
    const cleaned = rawWord.replace(/^[^a-zA-Z0-9'-]+|[^a-zA-Z0-9'-]+$/g, '');
    if (cleaned.length < 2) return;
    setSavingWord(cleaned);
    try {
      await apiRequest('/vocab/quick-save', {
        method: 'POST',
        body: {
          word: cleaned,
          context: active?.title || 'Listening',
          source: 'Listening',
        },
      });
      addToast(`Saved "${cleaned.toLowerCase()}" to My Words!`, 'success');
    } catch (e) {
      addToast(e.message || 'Could not save word.', 'error');
    } finally {
      setSavingWord('');
    }
  };

  if (active) {
    const detailMap = {};
    if (result?.details) {
      result.details.forEach((d) => {
        detailMap[String(d.id)] = d;
      });
    }
    const transcriptText = result?.transcript || active.transcript || '';

    return (
      <div style={{ maxWidth: 820, margin: '0 auto' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
          <button
            className="btn btn-outline btn-sm"
            onClick={() => {
              stopAudio();
              syncTranscriptTime(active.id, usedRef.current);
              setActive(null);
            }}
          >
            <ArrowLeft size={15} /> Back to Listening
          </button>

          <div style={{ display: 'flex', gap: '0.35rem' }}>
            <button
              className={`btn btn-sm ${mode === 'practice' ? 'btn-primary' : 'btn-outline'}`}
              onClick={() => {
                if (result) return;
                setMode('practice');
                setExamPlayed(false);
              }}
              disabled={Boolean(result)}
            >
              Practice Mode
            </button>
            <button
              className={`btn btn-sm ${mode === 'exam' ? 'btn-primary' : 'btn-outline'}`}
              onClick={() => {
                if (result) return;
                setMode('exam');
                setShowTranscript(false);
                stopAudio();
                setExamPlayed(false);
              }}
              disabled={Boolean(result)}
            >
              <ShieldCheck size={14} /> Exam Mode (+50% XP)
            </button>
          </div>
        </div>

        <div className="card" style={{ padding: '1.25rem', marginBottom: '1rem' }} data-ai-context={`Listening Lesson: ${active.title} (${active.level})`}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.4rem' }}>
            <span className="badge badge-primary">{active.level}</span>
            <span className="badge">{active.category}</span>
            <span className="text-muted" style={{ fontSize: '0.82rem' }}>{active.duration_label}</span>
            {mode === 'exam' && (
              <span className="badge" style={{ background: '#fee2e2', color: '#991b1b', fontWeight: 700 }}>
                EXAM · 1 PLAY
              </span>
            )}
          </div>
          <h2 style={{ marginBottom: '0.75rem' }}>{active.title}</h2>

          {active.audio_url && (
            <audio
              ref={audioRef}
              src={active.audio_url}
              onEnded={() => { setPlaying(false); setPaused(false); }}
              style={{ display: 'none' }}
            />
          )}

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center', background: 'var(--surface-2, #f8fafc)', padding: '0.85rem', borderRadius: '0.75rem', border: '1px solid var(--border, #e2e8f0)' }}>
            {!playing ? (
              <button
                className="btn btn-primary btn-sm"
                onClick={handlePlay}
                disabled={mode === 'exam' && examPlayed && !paused}
              >
                <Play size={15} /> {paused ? 'Resume' : (mode === 'exam' && examPlayed ? 'Played (1/1)' : 'Play Audio')}
              </button>
            ) : (
              <button className="btn btn-outline btn-sm" onClick={handlePause}>
                <Pause size={15} /> Pause
              </button>
            )}
            <button className="btn btn-outline btn-sm" onClick={stopAudio} disabled={!playing && !paused}>
              <Square size={14} /> Stop
            </button>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', marginLeft: '0.4rem' }}>
              <span className="text-muted" style={{ fontSize: '0.78rem' }}>Speed:</span>
              {[0.85, 1.0, 1.15].map((r) => (
                <button
                  key={r}
                  className={`btn btn-sm ${speed === r ? 'btn-primary' : 'btn-outline'}`}
                  style={{ padding: '0.2rem 0.45rem', fontSize: '0.76rem' }}
                  onClick={() => setSpeed(r)}
                >
                  {r}x
                </button>
              ))}
            </div>

            <button
              className="btn btn-outline btn-sm"
              style={{ marginLeft: 'auto', opacity: transcriptLocked ? 0.65 : 1 }}
              onClick={toggleTranscript}
            >
              {reviewUnlocked ? (
                showTranscript ? <><EyeOff size={14} /> Hide Review</> : <><Eye size={14} /> Review Transcript</>
              ) : mode === 'exam' ? (
                <><Lock size={14} /> Locked (Exam)</>
              ) : remaining <= 0 ? (
                <><Lock size={14} /> 0:00 left</>
              ) : showTranscript ? (
                <><EyeOff size={14} /> Hide · {formatTimer(remaining)}</>
              ) : (
                <><Eye size={14} /> Transcript · {formatTimer(remaining)}</>
              )}
            </button>
          </div>

          {!active.audio_url && (
            <div className="text-muted" style={{ fontSize: '0.76rem', marginTop: '0.45rem' }}>
              Playing with free built-in browser voice. Admins can upload studio MP3 recordings from Admin Panel.
            </div>
          )}

          {showTranscript && (reviewUnlocked || (mode === 'practice' && remaining > 0)) && (
            <div
              style={{
                marginTop: '0.85rem',
                padding: '0.9rem',
                background: reviewUnlocked ? '#f0fdf4' : '#fffbeb',
                border: `1px solid ${reviewUnlocked ? '#bbf7d0' : '#fde68a'}`,
                borderRadius: '0.75rem',
                fontSize: '0.92rem',
                lineHeight: 1.65,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.4rem', fontSize: '0.76rem', fontWeight: 600 }}>
                <span style={{ color: reviewUnlocked ? '#166534' : '#92400e' }}>
                  {reviewUnlocked ? 'Full Review Unlocked — click any word to save it!' : `Peek mode — ${formatTimer(remaining)} left`}
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', opacity: 0.75 }}>
                  <BookmarkPlus size={12} /> 1-click Vocab
                </span>
              </div>
              <div>
                {transcriptText.split(/\s+/).map((w, idx) => (
                  <span
                    key={idx}
                    data-no-ai-assist
                    title="Click to save word to My Words"
                    onClick={() => handleSaveWord(w)}
                    style={{
                      cursor: 'pointer',
                      borderRadius: '3px',
                      padding: '0 2px',
                      background: savingWord && w.includes(savingWord) ? '#c7d2fe' : 'transparent',
                    }}
                  >
                    {w}{' '}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="card" style={{ padding: '1.25rem' }}>
          <h3 style={{ marginBottom: '0.85rem' }}>Questions</h3>
          {(active.questions || []).map((q, idx) => {
            const qid = String(q.id);
            const det = detailMap[qid];
            return (
              <div
                key={qid}
                style={{
                  padding: '0.9rem',
                  marginBottom: '0.75rem',
                  borderRadius: '0.75rem',
                  border: det ? `1px solid ${det.correct ? '#86efac' : '#fca5a5'}` : '1px solid var(--border, #e2e8f0)',
                  background: det ? (det.correct ? '#f0fdf4' : '#fef2f2') : 'transparent',
                }}
              >
                <div style={{ fontWeight: 600, marginBottom: '0.55rem' }}>
                  {idx + 1}. {q.question}
                </div>
                {q.type === 'mcq' && Array.isArray(q.options) ? (
                  <div style={{ display: 'grid', gap: '0.4rem' }}>
                    {q.options.map((opt) => (
                      <label key={opt} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: result ? 'default' : 'pointer', fontSize: '0.9rem' }}>
                        <input
                          type="radio"
                          name={`q_${qid}`}
                          checked={answers[qid] === opt}
                          disabled={Boolean(result)}
                          onChange={() => setAnswers((prev) => ({ ...prev, [qid]: opt }))}
                        />
                        <span>{opt}</span>
                      </label>
                    ))}
                  </div>
                ) : (
                  <input
                    className="input"
                    type="text"
                    placeholder="Type your answer..."
                    value={answers[qid] || ''}
                    disabled={Boolean(result)}
                    onChange={(e) => setAnswers((prev) => ({ ...prev, [qid]: e.target.value }))}
                    style={{ maxWidth: 280 }}
                  />
                )}
                {det && (
                  <div style={{ marginTop: '0.5rem', fontSize: '0.84rem', display: 'flex', alignItems: 'center', gap: '0.35rem', color: det.correct ? '#166534' : '#991b1b' }}>
                    {det.correct ? <CheckCircle2 size={15} /> : <XCircle size={15} />}
                    {det.correct ? 'Correct!' : `Expected: ${det.expected} (saved to Mistake Bank)`}
                  </div>
                )}
              </div>
            );
          })}

          {!result ? (
            <button className="btn btn-primary" onClick={handleSubmit} disabled={submitting}>
              {submitting ? 'Grading...' : (mode === 'exam' ? 'Submit Exam (+50% Bonus)' : 'Check Answers')}
            </button>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.6rem', padding: '0.85rem', borderRadius: '0.75rem', background: '#eef2ff' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 700, color: '#312e81' }}>
                <Trophy size={18} />
                Score: {result.score}/{result.total} · +{result.xp_earned} XP · +{result.coins_earned} Coins
              </div>
              <button className="btn btn-outline btn-sm" onClick={() => openLesson(active, mode)}>
                Try Again
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', marginBottom: '0.4rem' }}>
        <Headphones size={22} />
        <h2 style={{ margin: 0 }}>IELTS Listening Practice</h2>
      </div>
      <p className="text-muted" style={{ marginBottom: '1rem', fontSize: '0.9rem' }}>
        Choose Practice mode (60s transcript peek) or Exam mode (1 audio play, +50% XP). Full transcript unlocks for review after submit!
      </p>

      {loading ? (
        <div className="card" style={{ padding: '1.5rem' }}>Loading lessons...</div>
      ) : lessons.length === 0 ? (
        <div className="card" style={{ padding: '1.5rem' }}>No listening lessons available yet.</div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '0.85rem' }}>
          {lessons.map((l) => {
            const left = Math.max(0, (l.transcript_limit_seconds || LIMIT_SECONDS) - (l.transcript_seconds_used || 0));
            return (
              <div key={l.id} className="card" style={{ padding: '1.1rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center', flexWrap: 'wrap' }}>
                  <span className="badge badge-primary">{l.level}</span>
                  <span className="badge">{l.duration_label}</span>
                  {l.audio_url && <span className="badge" style={{ background: '#dcfce7', color: '#166534' }}>Studio Audio</span>}
                </div>
                <h3 style={{ margin: '0.2rem 0 0', fontSize: '1.05rem' }}>{l.title}</h3>
                <div className="text-muted" style={{ fontSize: '0.8rem' }}>
                  {l.category} · {(l.questions || []).length} questions · Peek: {formatTimer(left)}
                </div>
                {l.best_score && (
                  <div style={{ fontSize: '0.8rem', color: '#15803d', fontWeight: 600 }}>
                    Best: {l.best_score.best_score}/{l.best_score.total_q}
                  </div>
                )}
                <div style={{ display: 'flex', gap: '0.45rem', marginTop: 'auto', paddingTop: '0.4rem' }}>
                  <button className="btn btn-primary btn-sm" style={{ flex: 1 }} onClick={() => openLesson(l, 'practice')}>
                    Practice
                  </button>
                  <button className="btn btn-outline btn-sm" onClick={() => openLesson(l, 'exam')}>
                    Exam
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
