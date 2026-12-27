import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Disc3, RotateCcw, Sparkles, Volume2, VolumeX, Lightbulb, Trash2, Bot, Send } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { LoadingState } from '../components/UI';
import { isUserPremium } from '../utils/premiumTheme';

const FALLBACK_COLORS = ['#2563EB', '#059669', '#D97706', '#6366F1', '#EC4899', '#0EA5E9', '#8B5CF6', '#14B8A6'];

function polarToCartesian(cx, cy, r, angleDeg) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

function slicePath(cx, cy, r, startAngle, endAngle) {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArc = endAngle - startAngle <= 180 ? '0' : '1';
  return `M ${cx} ${cy} L ${start.x} ${start.y} A ${r} ${r} 0 ${largeArc} 0 ${end.x} ${end.y} Z`;
}

function playWinChime() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    [523.25, 659.25, 783.99].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.08, ctx.currentTime + idx * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.08 + 0.25);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + idx * 0.08);
      osc.stop(ctx.currentTime + idx * 0.08 + 0.28);
    });
  } catch {
    // ignore audio restrictions
  }
}

export function WheelPage() {
  const { user, setUser, isTvMode } = useAuth();
  const { addToast } = useToast();
  const [wheels, setWheels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedWheelId, setSelectedWheelId] = useState(null);
  const [eliminatedIds, setEliminatedIds] = useState([]);
  const [eliminateMode, setEliminateMode] = useState(true);
  const [soundOn, setSoundOn] = useState(true);
  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [landedItem, setLandedItem] = useState(null);
  const [showHint, setShowHint] = useState(false);
  const [answerText, setAnswerText] = useState('');
  const [evaluating, setEvaluating] = useState(false);
  const [aiResult, setAiResult] = useState(null);
  const spinTimerRef = useRef(null);
  const [aiTopic, setAiTopic] = useState('');
  const [generatingWheel, setGeneratingWheel] = useState(false);
  const hasPremium = isUserPremium(user);

  const generateAiWheel = async (e) => {
    e.preventDefault();
    if (!aiTopic.trim() || generatingWheel) return;
    setGeneratingWheel(true);
    try {
      const res = await apiRequest('/wheels/ai-generate', { method: 'POST', body: { topic: aiTopic.trim() } });
      if (res.wheel) {
        setWheels((prev) => [res.wheel, ...prev]);
        setSelectedWheelId(res.wheel.id);
        setEliminatedIds([]);
        setLandedItem(null);
        setAiResult(null);
        setAiTopic('');
        addToast('Custom AI Wheel created!', 'success');
      }
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setGeneratingWheel(false);
    }
  };

  useEffect(() => {
    apiRequest('/wheels')
      .then((res) => {
        const list = res.wheels || [];
        setWheels(list);
        if (list.length > 0) setSelectedWheelId(list[0].id);
      })
      .catch(() => setWheels([]))
      .finally(() => setLoading(false));
    return () => clearTimeout(spinTimerRef.current);
  }, []);

  const activeWheel = useMemo(
    () => wheels.find((w) => w.id === selectedWheelId) || wheels[0] || null,
    [wheels, selectedWheelId]
  );

  const activeItems = useMemo(() => {
    if (!activeWheel?.items) return [];
    return activeWheel.items.filter((it) => !eliminatedIds.includes(it.id));
  }, [activeWheel, eliminatedIds]);

  const selectWheel = (id) => {
    if (spinning) return;
    setSelectedWheelId(id);
    setEliminatedIds([]);
    setLandedItem(null);
    setShowHint(false);
    setAnswerText('');
    setAiResult(null);
    setRotation(0);
  };

  const resetWheel = () => {
    if (spinning) return;
    setEliminatedIds([]);
    setLandedItem(null);
    setShowHint(false);
    setAnswerText('');
    setAiResult(null);
  };

  const spin = () => {
    if (spinning || activeItems.length === 0) return;
    setSpinning(true);
    setLandedItem(null);
    setShowHint(false);
    setAnswerText('');
    setAiResult(null);

    const count = activeItems.length;
    const sliceAngle = 360 / count;
    const pickedIdx = Math.floor(Math.random() * count);
    const targetMod = (360 - (pickedIdx + 0.5) * sliceAngle + 360) % 360;
    const currentMod = ((rotation % 360) + 360) % 360;
    const delta = (targetMod - currentMod + 360) % 360;
    const extraSpins = (5 + Math.floor(Math.random() * 3)) * 360;
    const nextRotation = rotation + extraSpins + delta;

    setRotation(nextRotation);

    spinTimerRef.current = setTimeout(() => {
      setSpinning(false);
      const picked = activeItems[pickedIdx];
      setLandedItem(picked);
      if (soundOn) playWinChime();
    }, 3900);
  };

  const submitForAiCheck = async (e) => {
    e.preventDefault();
    if (!landedItem || !activeWheel || isTvMode) return;
    if (!user) {
      addToast('Please sign in to have AI grade your answer and earn XP.', 'info');
      return;
    }
    if (answerText.trim().length < 3) {
      addToast('Please write a complete answer first.', 'error');
      return;
    }
    setEvaluating(true);
    try {
      const res = await apiRequest(`/wheels/${activeWheel.id}/evaluate`, {
        method: 'POST',
        body: { item_id: landedItem.id, answer: answerText.trim() },
      });
      setAiResult(res);
      if (res.xp_awarded > 0) {
        addToast(`Scored ${res.score}/10 — +${res.xp_awarded} XP earned!`, 'success');
        if (res.total_xp != null) {
          setUser((prev) => (prev ? { ...prev, total_xp: res.total_xp, current_level: res.level || prev.current_level } : prev));
        }
      } else {
        addToast(`Scored ${res.score}/10. Review the feedback and try again!`, 'info');
      }
    } catch (err) {
      addToast(err.message || 'AI evaluation failed.', 'error');
    } finally {
      setEvaluating(false);
    }
  };

  const finishQuestion = () => {
    if (landedItem && eliminateMode && activeItems.length > 1) {
      setEliminatedIds((prev) => [...prev, landedItem.id]);
    }
    setLandedItem(null);
    setShowHint(false);
    setAnswerText('');
    setAiResult(null);
  };

  if (loading) return <LoadingState />;

  return (
    <div className="grid" style={{ gap: '1.25rem' }}>
      {hasPremium && !isTvMode && (
        <form onSubmit={generateAiWheel} className="card flex items-center gap-2" style={{ flexWrap: 'wrap', background: 'linear-gradient(135deg, #EEF2FF, #F8FAFC)', borderColor: '#C7D2FE' }}>
          <span className="badge badge-navy" style={{ background: '#4F46E5' }}><Sparkles size={12} /> Premium AI Wheel</span>
          <input
            className="input"
            style={{ flex: 1, minWidth: 200 }}
            placeholder="Enter any topic (e.g. IELTS Speaking Travel, Conditionals)..."
            value={aiTopic}
            onChange={(e) => setAiTopic(e.target.value)}
            disabled={generatingWheel}
          />
          <button type="submit" className="btn btn-primary btn-sm" disabled={generatingWheel || !aiTopic.trim()}>
            <Sparkles size={14} /> {generatingWheel ? 'Generating...' : 'Generate 6 Questions'}
          </button>
        </form>
      )}
      <div className="card flex items-center justify-between" style={{ flexWrap: 'wrap', gap: '0.75rem' }}>
        <div>
          <h1 style={{ fontSize: '1.35rem', display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.2rem' }}>
            <Disc3 size={24} color="var(--blue-600)" /> Spin the Wheel
          </h1>
          <p className="muted" style={{ fontSize: '0.88rem', margin: 0 }}>
            Spin to get a random question, write your answer, and let AI grade it for XP.
          </p>
        </div>

        <div className="flex items-center gap-2" style={{ flexWrap: 'wrap' }}>
          <button
            type="button"
            className={`btn btn-sm ${eliminateMode ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => setEliminateMode((v) => !v)}
            title="Remove answered questions from this session"
          >
            <Trash2 size={14} /> {eliminateMode ? 'No Repeats: ON' : 'No Repeats: OFF'}
          </button>
          <button
            type="button"
            className="btn btn-sm btn-outline"
            onClick={() => setSoundOn((v) => !v)}
            aria-label="Toggle sound"
          >
            {soundOn ? <Volume2 size={15} /> : <VolumeX size={15} />}
          </button>
          {eliminatedIds.length > 0 && (
            <button type="button" className="btn btn-sm btn-outline" onClick={resetWheel}>
              <RotateCcw size={14} /> Reset ({eliminatedIds.length})
            </button>
          )}
        </div>
      </div>

      {/* Wheel Selector Tabs */}
      {wheels.length > 0 && (
        <div className="flex gap-2" style={{ overflowX: 'auto', paddingBottom: '0.25rem' }}>
          {wheels.map((w) => {
            const active = w.id === activeWheel?.id;
            return (
              <button
                key={w.id}
                type="button"
                onClick={() => selectWheel(w.id)}
                className={`btn btn-sm ${active ? 'btn-accent' : 'btn-outline'}`}
                style={{ whiteSpace: 'nowrap' }}
              >
                {w.title} ({w.items?.length || 0})
              </button>
            );
          })}
        </div>
      )}

      {!activeWheel ? (
        <div className="card">No active wheels available yet.</div>
      ) : (
        <div className="grid grid-2" style={{ alignItems: 'start', gap: '1.25rem' }}>
          {/* SVG Spinning Wheel */}
          <div className="card" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem' }}>
            <div style={{ textAlign: 'center' }}>
              <span className="badge badge-navy" style={{ marginBottom: '0.35rem' }}>{activeWheel.topic}</span>
              <h2 style={{ fontSize: '1.1rem', margin: 0 }}>{activeWheel.title}</h2>
              {activeWheel.description && (
                <p className="muted" style={{ fontSize: '0.82rem', marginTop: '0.25rem' }}>{activeWheel.description}</p>
              )}
            </div>

            <div style={{ position: 'relative', width: 'min(340px, 84vw)', height: 'min(340px, 84vw)' }}>
              {/* Top Pointer */}
              <div
                style={{
                  position: 'absolute',
                  top: -10,
                  left: '50%',
                  transform: 'translateX(-50%)',
                  width: 0,
                  height: 0,
                  borderLeft: '14px solid transparent',
                  borderRight: '14px solid transparent',
                  borderTop: '24px solid var(--navy-900)',
                  zIndex: 5,
                  filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.25))',
                }}
              />

              <svg
                viewBox="0 0 320 320"
                style={{
                  width: '100%',
                  height: '100%',
                  transform: `rotate(${rotation}deg)`,
                  transition: spinning ? 'transform 3.85s cubic-bezier(0.12, 0.85, 0.16, 1)' : 'none',
                  borderRadius: '50%',
                  boxShadow: '0 10px 30px rgba(11,31,58,0.18)',
                }}
              >
                {activeItems.length === 1 ? (
                  <g>
                    <circle cx="160" cy="160" r="154" fill={activeItems[0].slice_color || FALLBACK_COLORS[0]} stroke="#fff" strokeWidth="3" />
                    <text x="160" y="95" fill="#fff" fontSize="13" fontWeight="700" textAnchor="middle">
                      #1
                    </text>
                  </g>
                ) : (
                  activeItems.map((item, idx) => {
                    const count = activeItems.length;
                    const angle = 360 / count;
                    const startAngle = idx * angle;
                    const endAngle = startAngle + angle;
                    const midAngle = startAngle + angle / 2;
                    const fill = item.slice_color || FALLBACK_COLORS[idx % FALLBACK_COLORS.length];
                    const shortLabel = item.prompt_text.length > 16
                      ? item.prompt_text.slice(0, 15) + '…'
                      : item.prompt_text;

                    return (
                      <g key={item.id}>
                        <path
                          d={slicePath(160, 160, 154, startAngle, endAngle)}
                          fill={fill}
                          stroke="#ffffff"
                          strokeWidth="2.5"
                        />
                        <g transform={`rotate(${midAngle} 160 160)`}>
                          <text
                            x="160"
                            y="52"
                            fill="#ffffff"
                            fontSize={count > 10 ? '9.5' : '11'}
                            fontWeight="700"
                            textAnchor="middle"
                            transform={count > 6 ? `rotate(-90 160 88)` : undefined}
                            style={{ pointerEvents: 'none', textShadow: '0 1px 2px rgba(0,0,0,0.35)' }}
                          >
                            {count > 6 ? `#${idx + 1}` : shortLabel}
                          </text>
                        </g>
                      </g>
                    );
                  })
                )}
                <circle cx="160" cy="160" r="28" fill="#0B1F3A" stroke="#fff" strokeWidth="4" />
              </svg>

              <button
                type="button"
                onClick={spin}
                disabled={spinning || activeItems.length === 0}
                style={{
                  position: 'absolute',
                  top: '50%',
                  left: '50%',
                  transform: 'translate(-50%, -50%)',
                  width: 54,
                  height: 54,
                  borderRadius: '50%',
                  border: 'none',
                  background: 'transparent',
                  color: '#fff',
                  fontWeight: 800,
                  fontSize: '0.78rem',
                  cursor: spinning ? 'wait' : 'pointer',
                  zIndex: 6,
                }}
              >
                {spinning ? '...' : 'SPIN'}
              </button>
            </div>

            <button
              type="button"
              className="btn btn-accent"
              onClick={spin}
              disabled={spinning || activeItems.length === 0}
              style={{ width: '100%', maxWidth: 260 }}
            >
              <Disc3 size={18} /> {spinning ? 'Spinning...' : 'Spin the Wheel'}
            </button>
          </div>

          {/* Landed Question + AI Grading */}
          <div className="grid" style={{ gap: '1rem' }}>
            {landedItem ? (
              <div className="card" style={{ borderColor: 'var(--blue-500)', background: 'linear-gradient(180deg, #EFF6FF, #FFFFFF)' }}>
                <div className="flex items-center justify-between" style={{ marginBottom: '0.5rem' }}>
                  <span className="badge badge-navy"><Sparkles size={13} /> Selected Question</span>
                  <span className="badge badge-amber">Up to +{activeWheel.xp_per_spin} XP</span>
                </div>
                <h3 style={{ fontSize: '1.15rem', lineHeight: 1.45, marginBottom: '0.75rem' }}>
                  {landedItem.prompt_text}
                </h3>

                {landedItem.hint_text && (
                  <div style={{ marginBottom: '0.85rem' }}>
                    {!showHint ? (
                      <button type="button" className="btn btn-sm btn-outline" onClick={() => setShowHint(true)}>
                        <Lightbulb size={14} /> Show Hint
                      </button>
                    ) : (
                      <div style={{ background: 'var(--amber-50)', border: '1px solid #FCD34D', borderRadius: 8, padding: '0.65rem 0.8rem', fontSize: '0.88rem', color: '#78350F' }}>
                        <strong>Hint:</strong> {landedItem.hint_text}
                      </div>
                    )}
                  </div>
                )}

                {!isTvMode && (
                  <form onSubmit={submitForAiCheck} className="grid" style={{ gap: '0.65rem', marginBottom: '0.85rem' }}>
                    <textarea
                      className="textarea"
                      rows={3}
                      placeholder="Write your answer in English here for AI grading..."
                      value={answerText}
                      onChange={(e) => setAnswerText(e.target.value)}
                      disabled={evaluating}
                    />
                    <div className="flex gap-2" style={{ flexWrap: 'wrap' }}>
                      <button type="submit" className="btn btn-primary" disabled={evaluating || answerText.trim().length < 3}>
                        <Bot size={16} /> <Send size={14} /> {evaluating ? 'AI is grading...' : 'Check with AI'}
                      </button>
                      <button type="button" className="btn btn-outline" onClick={finishQuestion}>
                        Skip / Next
                      </button>
                    </div>
                  </form>
                )}

                {aiResult && (
                  <div style={{ background: '#FFFFFF', border: '1px solid var(--slate-200)', borderRadius: 10, padding: '0.85rem', display: 'grid', gap: '0.5rem' }}>
                    <div className="flex items-center justify-between">
                      <strong style={{ color: 'var(--navy-900)', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                        <Bot size={16} color="var(--blue-600)" /> AI Evaluation
                      </strong>
                      <div className="flex gap-2">
                        <span className={`badge ${aiResult.score >= 7 ? 'badge-emerald' : aiResult.score >= 4 ? 'badge-amber' : 'badge-navy'}`}>
                          Score: {aiResult.score}/10
                        </span>
                        {aiResult.xp_awarded > 0 && (
                          <span className="badge badge-navy">+{aiResult.xp_awarded} XP</span>
                        )}
                        {aiResult.coins_awarded > 0 && (
                          <span className="badge badge-amber">+{aiResult.coins_awarded} 🪙</span>
                        )}
                      </div>
                    </div>
                    <p style={{ margin: 0, fontSize: '0.9rem', lineHeight: 1.5 }}>{aiResult.feedback}</p>
                    {aiResult.improved_example && (
                      <div style={{ background: 'var(--slate-50)', padding: '0.55rem 0.7rem', borderRadius: 8, fontSize: '0.85rem' }}>
                        <strong>Band 7.5+ Example:</strong> {aiResult.improved_example}
                      </div>
                    )}
                    <div>
                      <button type="button" className="btn btn-sm btn-accent" onClick={finishQuestion}>
                        Done — Spin Next
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="card" style={{ textAlign: 'center', padding: '1.75rem 1rem' }}>
                <p className="muted" style={{ margin: 0 }}>
                  {spinning
                    ? 'Picking a random question...'
                    : 'Click “Spin the Wheel” to draw your next challenge!'}
                </p>
              </div>
            )}

            <div className="card">
              <div className="flex items-center justify-between" style={{ marginBottom: '0.6rem' }}>
                <strong style={{ fontSize: '0.95rem' }}>Remaining Questions ({activeItems.length})</strong>
                {activeWheel.is_system ? (
                  <span className="badge badge-emerald">Standard</span>
                ) : (
                  <span className="badge badge-navy">Custom</span>
                )}
              </div>
              <div className="grid" style={{ gap: '0.4rem', maxHeight: 280, overflowY: 'auto' }}>
                {activeItems.map((it, idx) => (
                  <div
                    key={it.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.5rem',
                      padding: '0.45rem 0.6rem',
                      borderRadius: 8,
                      background: landedItem?.id === it.id ? '#DBEAFE' : 'var(--slate-50)',
                      fontSize: '0.86rem',
                    }}
                  >
                    <span
                      style={{
                        width: 10,
                        height: 10,
                        borderRadius: '50%',
                        flexShrink: 0,
                        background: it.slice_color || FALLBACK_COLORS[idx % FALLBACK_COLORS.length],
                      }}
                    />
                    <span><strong>#{idx + 1}</strong> {it.prompt_text}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
