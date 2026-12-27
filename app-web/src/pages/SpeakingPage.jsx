import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Mic, Square, Sparkles, RefreshCw, AlertCircle, CheckCircle2,
  ArrowRight, Clock, History, Trash2, Loader2
} from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { HelpPopover } from '../components/HelpPopover';

const PROMPTS = {
  'Part 1': [
    'Do you enjoy reading books in your free time? Why or why not?',
    'What kind of weather do you like most in your hometown?',
    'How do you usually spend your weekends?',
    'Do you prefer studying in the morning or at night?',
  ],
  'Part 2': [
    'Describe a memorable journey you have taken. Say where you went, who you went with, what happened, and why it was memorable.',
    'Describe a useful skill you learned recently. Say what it is, how you learned it, and how it helps you.',
    'Describe a teacher who influenced you positively. Say who they were, what they taught, and why they inspired you.',
  ],
  'Part 3': [
    'How has technology changed the way young people learn languages today?',
    'Should governments invest more in public transport than in building new roads?',
    'Do you think working from home will remain popular in the future?',
  ],
};

function formatTime(s) {
  const sec = Math.max(0, Math.floor(s));
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
}

export function SpeakingPage() {
  const { user } = useAuth();
  const { addToast } = useToast();
  const [part, setPart] = useState('Part 1');
  const [promptIdx, setPromptIdx] = useState(0);
  const [transcript, setTranscript] = useState('');
  const [liveCaption, setLiveCaption] = useState('');
  const [listening, setListening] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [error, setError] = useState('');
  const [whisperAvailable, setWhisperAvailable] = useState(false);
  const [micLevel, setMicLevel] = useState(0);
  const [recSeconds, setRecSeconds] = useState(0);

  const recognitionRef = useRef(null);
  const wantListeningRef = useRef(false);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const liveTimerRef = useRef(null);
  const liveBusyRef = useRef(false);
  const browserGotResultRef = useRef(false);
  const mediaStreamRef = useRef(null);
  const analyserRafRef = useRef(null);
  const audioCtxRef = useRef(null);
  const baseTextRef = useRef('');

  // Part 2 Cue Card Timer
  const [timerPhase, setTimerPhase] = useState(''); // '' | 'prep' | 'speak' | 'done'
  const [timerLeft, setTimerLeft] = useState(0);

  // History
  const [showHistory, setShowHistory] = useState(false);
  const [history, setHistory] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  const SpeechRecognition =
    typeof window !== 'undefined'
      ? window.SpeechRecognition || window.webkitSpeechRecognition
      : null;

  useEffect(() => {
    apiRequest('/speaking/status')
      .then((res) => setWhisperAvailable(Boolean(res?.whisper_enabled)))
      .catch(() => setWhisperAvailable(false));
  }, []);

  const loadHistory = useCallback(async () => {
    if (!user) return;
    setLoadingHistory(true);
    try {
      const data = await apiRequest('/speaking/history');
      setHistory(data.attempts || []);
    } catch {
      // ignore
    } finally {
      setLoadingHistory(false);
    }
  }, [user]);

  useEffect(() => {
    if (showHistory) loadHistory();
  }, [showHistory, loadHistory]);

  // Cue Card timer
  useEffect(() => {
    if (!timerPhase || timerPhase === 'done' || timerLeft <= 0) return undefined;
    const t = window.setInterval(() => {
      setTimerLeft((prev) => {
        if (prev <= 1) {
          setTimerPhase('done');
          addToast(timerPhase === 'prep' ? 'Prep time is up! Start speaking.' : '2-minute speaking time finished!', 'info');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(t);
  }, [timerPhase, timerLeft, addToast]);

  // Recording duration timer
  useEffect(() => {
    if (!listening) {
      setRecSeconds(0);
      return undefined;
    }
    const id = window.setInterval(() => setRecSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [listening]);

  const stopMicMeter = useCallback(() => {
    if (analyserRafRef.current) {
      cancelAnimationFrame(analyserRafRef.current);
      analyserRafRef.current = null;
    }
    if (audioCtxRef.current) {
      try { audioCtxRef.current.close(); } catch {}
      audioCtxRef.current = null;
    }
    setMicLevel(0);
  }, []);

  const startMicMeter = useCallback((stream) => {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      audioCtxRef.current = ctx;
      const data = new Uint8Array(analyser.frequencyBinCount);
      const tick = () => {
        analyser.getByteFrequencyData(data);
        let sum = 0;
        for (let i = 0; i < data.length; i++) sum += data[i];
        const avg = sum / data.length;
        setMicLevel(Math.min(100, Math.round((avg / 75) * 100)));
        analyserRafRef.current = requestAnimationFrame(tick);
      };
      tick();
    } catch {
      // meter optional
    }
  }, []);

  const stopAllStreams = useCallback(() => {
    if (liveTimerRef.current) {
      clearInterval(liveTimerRef.current);
      liveTimerRef.current = null;
    }
    liveBusyRef.current = false;
    stopMicMeter();
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((tr) => tr.stop());
      mediaStreamRef.current = null;
    }
  }, [stopMicMeter]);

  useEffect(() => () => {
    wantListeningRef.current = false;
    try { recognitionRef.current?.stop(); } catch {}
    try { mediaRecorderRef.current?.stop(); } catch {}
    stopAllStreams();
  }, [stopAllStreams]);

  const startTimer = (phase, seconds) => {
    setTimerPhase(phase);
    setTimerLeft(seconds);
  };

  const currentPrompt = PROMPTS[part][promptIdx % PROMPTS[part].length];

  const stopRecording = () => {
    wantListeningRef.current = false;
    if (recognitionRef.current) {
      try { recognitionRef.current.stop(); } catch {}
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try { mediaRecorderRef.current.stop(); } catch {}
    } else {
      stopAllStreams();
    }
    setListening(false);
  };

  const startBrowserCaptions = () => {
    if (!SpeechRecognition) return;

    const spawnRec = () => {
      if (!wantListeningRef.current) return;
      try {
        const rec = new SpeechRecognition();
        rec.lang = 'en-US';
        rec.interimResults = true;
        rec.continuous = false; // avoids Android Chrome duplicate phrases

        rec.onresult = (event) => {
          let chunk = '';
          for (let i = 0; i < event.results.length; i++) {
            chunk += event.results[i][0].transcript;
          }
          const cleaned = chunk.trim();
          if (cleaned) {
            browserGotResultRef.current = true;
            const combined = (baseTextRef.current + cleaned).trim();
            setTranscript(combined);
            setLiveCaption(combined);
            const last = event.results[event.results.length - 1];
            if (last?.isFinal) {
              baseTextRef.current = (baseTextRef.current + cleaned + ' ').replace(/\s+/g, ' ');
            }
          }
        };

        rec.onerror = (ev) => {
          if (ev.error === 'no-speech' || ev.error === 'aborted') return;
          if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') {
            if (!mediaRecorderRef.current) {
              wantListeningRef.current = false;
              setError('Microphone permission denied. Please allow mic access in your browser settings.');
              stopAllStreams();
              setListening(false);
            }
          }
        };

        rec.onend = () => {
          if (wantListeningRef.current) {
            setTimeout(() => {
              if (wantListeningRef.current) spawnRec();
            }, 140);
          }
        };

        recognitionRef.current = rec;
        rec.start();
      } catch {
        // Silent fallback if browser blocks simultaneous rec + MediaRecorder
      }
    };

    spawnRec();
  };

  const startRecording = async () => {
    setError('');
    setLiveCaption('');
    baseTextRef.current = transcript.trim() ? transcript.trim() + ' ' : '';
    browserGotResultRef.current = false;
    wantListeningRef.current = true;

    const canRecordWhisper = Boolean(user && whisperAvailable && typeof window.MediaRecorder !== 'undefined');

    if (canRecordWhisper || navigator.mediaDevices?.getUserMedia) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        mediaStreamRef.current = stream;
        startMicMeter(stream);

        if (canRecordWhisper) {
          const mimeCandidates = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'];
          const mimeType = mimeCandidates.find((m) => window.MediaRecorder?.isTypeSupported?.(m)) || '';
          const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
          audioChunksRef.current = [];

          recorder.ondataavailable = (ev) => {
            if (ev.data && ev.data.size > 0) audioChunksRef.current.push(ev.data);
          };

          recorder.onstop = async () => {
            stopAllStreams();
            setListening(false);
            const chunks = audioChunksRef.current;
            if (!chunks.length) return;
            const blob = new Blob(chunks, { type: recorder.mimeType || 'audio/webm' });
            if (blob.size < 1000) return;

            const ext = blob.type.includes('mp4') ? 'm4a' : blob.type.includes('ogg') ? 'ogg' : 'webm';
            const fd = new FormData();
            fd.append('audio', blob, `speaking.${ext}`);
            fd.append('language', 'en');

            setTranscribing(true);
            try {
              const res = await apiRequest('/speaking/transcribe', { method: 'POST', body: fd });
              const text = (res.text || '').trim();
              if (text) {
                const prefix = baseTextRef.current.trim();
                // Replace with high-accuracy Whisper result for this session
                const merged = transcript.trim().length > 0 && !SpeechRecognition
                  ? (prefix ? `${prefix} ${text}` : text)
                  : text;
                setTranscript(merged);
                setLiveCaption(merged);
                baseTextRef.current = merged + ' ';
              }
            } catch (err) {
              if (!transcript.trim()) {
                setError(err.message || 'Could not transcribe audio. Try speaking again or type below.');
              }
            } finally {
              setTranscribing(false);
            }
          };

          mediaRecorderRef.current = recorder;
          recorder.start(1000);

          // Live rolling captions powered by Whisper (Cloudflare/Groq/OpenAI)
          // Automatically activates when browser SpeechRecognition is blocked (e.g. Android Chrome + MediaRecorder)
          const startedAt = Date.now();
          liveTimerRef.current = setInterval(async () => {
            if (!wantListeningRef.current) return;
            if (browserGotResultRef.current) return;
            if (liveBusyRef.current) return;
            if (Date.now() - startedAt > 55000) return;
            const snapChunks = [...audioChunksRef.current];
            if (snapChunks.length < 2) return;
            const snapBlob = new Blob(snapChunks, { type: recorder.mimeType || 'audio/webm' });
            if (snapBlob.size < 4000) return;

            liveBusyRef.current = true;
            try {
              const ext = snapBlob.type.includes('mp4') ? 'm4a' : snapBlob.type.includes('ogg') ? 'ogg' : 'webm';
              const fd = new FormData();
              fd.append('audio', snapBlob, `live.${ext}`);
              fd.append('language', 'en');
              const res = await apiRequest('/speaking/transcribe', { method: 'POST', body: fd });
              const liveText = (res.text || '').trim();
              if (liveText && wantListeningRef.current) {
                setLiveCaption(liveText);
                setTranscript(liveText);
              }
            } catch {
              // Silent retry on next tick while still recording
            } finally {
              liveBusyRef.current = false;
            }
          }, 3500);
        }
      } catch {
        if (!SpeechRecognition) {
          wantListeningRef.current = false;
          stopAllStreams();
          setError('Microphone permission denied. Please allow mic access in your browser settings.');
          return;
        }
      }
    }

    setListening(true);
    // Start instant YouTube-style live captions immediately
    startBrowserCaptions();
  };

  const toggleRecording = () => {
    if (listening) {
      stopRecording();
    } else {
      startRecording();
    }
  };

  const nextPrompt = () => {
    stopRecording();
    setPromptIdx((i) => i + 1);
    setTranscript('');
    setLiveCaption('');
    baseTextRef.current = '';
    setFeedback(null);
    setError('');
    setTimerPhase('');
    setTimerLeft(0);
  };

  const handleEvaluate = async () => {
    if (!user) {
      addToast('Please sign in to get AI Speaking feedback.', 'info');
      return;
    }
    if (transcript.trim().length < 12) {
      setError('Please record or type at least a short answer (12+ characters).');
      return;
    }
    stopRecording();
    setSubmitting(true);
    setError('');
    setFeedback(null);
    try {
      const data = await apiRequest('/speaking/evaluate', {
        method: 'POST',
        body: { part, prompt: currentPrompt, transcript: transcript.trim() },
      });
      setFeedback(data.feedback);
      addToast(`Evaluated! +${data.xp_earned} XP, +${data.coins_earned} Coins`, 'success');
      if (showHistory) loadHistory();
    } catch (e) {
      setError(e.message || 'Could not evaluate your speaking response.');
    } finally {
      setSubmitting(false);
    }
  };

  const wordCount = transcript.trim() ? transcript.trim().split(/\s+/).length : 0;
  // YouTube-style rolling caption: last 8 words
  const allCaptionWords = (liveCaption || transcript).trim().split(/\s+/).filter(Boolean);
  const rollingWords = allCaptionWords.slice(-8);

  const ringScale1 = listening ? 1 + (micLevel / 100) * 0.38 : 1;
  const ringScale2 = listening ? 1 + (micLevel / 100) * 0.68 : 1;
  const ringScale3 = listening ? 1 + (micLevel / 100) * 0.98 : 1;

  return (
    <div className="article-page-enter" style={{ maxWidth: 820, margin: '0 auto' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.4rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', flexWrap: 'wrap' }}>
          <Mic size={22} />
          <h2 style={{ margin: 0 }}>IELTS Speaking Simulator</h2>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
          <button className="btn btn-outline btn-sm" onClick={() => setShowHistory((v) => !v)}>
            <History size={14} /> {showHistory ? 'Hide History' : 'My History'}
          </button>
          <HelpPopover
            title="Speaking Simulator"
            description="Practice IELTS Speaking Parts 1, 2, and 3 out loud with live captions and instant AI band feedback."
            steps={[
              'Pick a Part (1, 2, or 3) and read the prompt.',
              'Tap the microphone orb and speak naturally — the last 8 words roll live.',
              'Stop recording and submit for AI Band scoring and grammar tips.',
            ]}
            tip="Tip: Speak for at least 30–60 seconds so the AI can accurately evaluate fluency and coherence."
            aiPrompt="How can I get the highest band score using the Article Speaking Simulator?"
          />
        </div>
      </div>
      <p className="text-muted" style={{ marginBottom: '1rem', fontSize: '0.9rem' }}>
        Tap the microphone and just start speaking — live captions appear as you talk, followed by AI Band feedback.
      </p>

      {showHistory && (
        <div className="card article-pop-in" style={{ padding: '1rem', marginBottom: '1rem' }}>
          <h3 style={{ marginBottom: '0.6rem', fontSize: '1rem' }}>Recent Speaking Attempts</h3>
          {loadingHistory ? (
            <div className="text-muted" style={{ fontSize: '0.86rem' }}>Loading history...</div>
          ) : history.length === 0 ? (
            <div className="text-muted" style={{ fontSize: '0.86rem' }}>No saved attempts yet. Submit your first answer below!</div>
          ) : (
            <div style={{ display: 'grid', gap: '0.5rem', maxHeight: 260, overflowY: 'auto' }}>
              {history.map((h) => (
                <div key={h.id} style={{ padding: '0.65rem 0.8rem', borderRadius: '0.65rem', border: '1px solid var(--border, #e2e8f0)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.6rem', flexWrap: 'wrap' }}>
                  <div style={{ flex: 1, minWidth: 200 }}>
                    <div style={{ fontSize: '0.76rem', opacity: 0.7 }}>{h.part} · {h.created_at?.slice(0, 10)}</div>
                    <div style={{ fontSize: '0.88rem', fontWeight: 600 }}>{h.prompt}</div>
                  </div>
                  <span className="badge badge-primary" style={{ fontWeight: 700 }}>
                    Band {h.estimated_band}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
        {Object.keys(PROMPTS).map((p) => (
          <button
            key={p}
            className={`btn btn-sm ${part === p ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => {
              stopRecording();
              setPart(p);
              setPromptIdx(0);
              setTranscript('');
              setLiveCaption('');
              baseTextRef.current = '';
              setFeedback(null);
              setTimerPhase('');
              setTimerLeft(0);
            }}
          >
            {p}
          </button>
        ))}
      </div>

      <div className="card" style={{ padding: '1.35rem', marginBottom: '1rem' }} data-ai-context={`IELTS Speaking ${part}: ${currentPrompt}`}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.5rem' }}>
          <span className="badge badge-primary">{part}</span>
          <button className="btn btn-outline btn-sm" onClick={nextPrompt}>
            <RefreshCw size={14} /> New Question
          </button>
        </div>
        <h3 style={{ fontSize: '1.12rem', lineHeight: 1.45, marginBottom: '0.9rem' }}>{currentPrompt}</h3>

        {part === 'Part 2' && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center', padding: '0.65rem 0.85rem', borderRadius: '0.7rem', background: '#fffbeb', border: '1px solid #fde68a', marginBottom: '1rem' }}>
            <Clock size={16} style={{ color: '#92400e' }} />
            <span style={{ fontSize: '0.84rem', fontWeight: 600, color: '#92400e' }}>Cue Card Timer:</span>
            <button className="btn btn-outline btn-sm" onClick={() => startTimer('prep', 60)}>1:00 Prep</button>
            <button className="btn btn-outline btn-sm" onClick={() => startTimer('speak', 120)}>2:00 Speak</button>
            {timerPhase && (
              <span className="badge" style={{ marginLeft: 'auto', background: timerPhase === 'prep' ? '#dbeafe' : timerPhase === 'speak' ? '#dcfce7' : '#fee2e2', color: '#1e293b', fontWeight: 700, fontSize: '0.85rem' }}>
                {timerPhase === 'prep' ? 'PREP ' : timerPhase === 'speak' ? 'SPEAK ' : 'DONE '}
                {formatTime(timerLeft)}
              </span>
            )}
          </div>
        )}

        {/* Voice Orb Centerpiece */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1.6rem 1rem 1.15rem',
            marginBottom: '1rem',
            borderRadius: 18,
            background: listening
              ? 'linear-gradient(180deg, #eff6ff 0%, #f8fafc 100%)'
              : 'linear-gradient(180deg, #f8fafc 0%, #f1f5f9 100%)',
            border: listening ? '1px solid #bfdbfe' : '1px solid #e2e8f0',
            transition: 'background 0.25s ease, border-color 0.25s ease',
          }}
        >
          <div style={{ position: 'relative', width: 126, height: 126, display: 'grid', placeItems: 'center' }}>
            {/* Concentric reactive voice wave rings */}
            <div
              className={listening ? 'voice-ring' : ''}
              style={{
                position: 'absolute',
                width: 84,
                height: 84,
                borderRadius: '50%',
                background: listening ? 'rgba(37, 99, 235, 0.14)' : 'transparent',
                transform: `scale(${ringScale3})`,
                transition: 'transform 90ms ease-out',
                pointerEvents: 'none',
              }}
            />
            <div
              style={{
                position: 'absolute',
                width: 84,
                height: 84,
                borderRadius: '50%',
                background: listening ? 'rgba(37, 99, 235, 0.22)' : 'transparent',
                transform: `scale(${ringScale2})`,
                transition: 'transform 80ms ease-out',
                pointerEvents: 'none',
              }}
            />
            <div
              style={{
                position: 'absolute',
                width: 84,
                height: 84,
                borderRadius: '50%',
                border: listening ? '2px solid rgba(59, 130, 246, 0.45)' : '2px solid rgba(148, 163, 184, 0.25)',
                transform: `scale(${ringScale1})`,
                transition: 'transform 70ms ease-out',
                pointerEvents: 'none',
              }}
            />

            <button
              type="button"
              onClick={toggleRecording}
              disabled={transcribing}
              aria-label={listening ? 'Stop recording' : 'Start speaking'}
              style={{
                position: 'relative',
                zIndex: 2,
                width: 84,
                height: 84,
                borderRadius: '50%',
                border: 'none',
                cursor: transcribing ? 'wait' : 'pointer',
                display: 'grid',
                placeItems: 'center',
                color: '#ffffff',
                background: listening
                  ? 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)'
                  : transcribing
                    ? 'linear-gradient(135deg, #475569 0%, #334155 100%)'
                    : 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)',
                boxShadow: listening
                  ? '0 10px 28px rgba(220, 38, 38, 0.38)'
                  : '0 10px 28px rgba(37, 99, 235, 0.32)',
                transition: 'transform 0.16s ease, box-shadow 0.2s ease, background 0.2s ease',
              }}
            >
              {transcribing ? (
                <Loader2 size={32} className="spin-icon" />
              ) : listening ? (
                <Square size={26} fill="#ffffff" />
              ) : (
                <Mic size={34} />
              )}
            </button>
          </div>

          <div style={{ marginTop: 10, fontSize: '0.84rem', fontWeight: 600, color: listening ? '#dc2626' : '#475569', display: 'flex', alignItems: 'center', gap: 6 }}>
            {transcribing ? (
              'Refining transcript with AI...'
            ) : listening ? (
              <>
                <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#ef4444', display: 'inline-block' }} />
                Listening · {formatTime(recSeconds)} · Tap to stop
              </>
            ) : (
              'Tap microphone & start speaking'
            )}
          </div>

          {/* YouTube-style rolling live caption bar (latest ~8 words) */}
          <div
            style={{
              marginTop: 14,
              width: '100%',
              maxWidth: 620,
              minHeight: 46,
              padding: '10px 16px',
              borderRadius: 12,
              background: 'rgba(15, 23, 42, 0.9)',
              color: '#f8fafc',
              fontSize: '0.98rem',
              fontWeight: 500,
              letterSpacing: '0.01em',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              textAlign: 'center',
              overflow: 'hidden',
              boxShadow: '0 6px 20px rgba(15, 23, 42, 0.16)',
            }}
          >
            {rollingWords.length > 0 ? (
              <div
                style={{
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  maxWidth: '100%',
                  maskImage: rollingWords.length >= 6 ? 'linear-gradient(to right, transparent 0%, black 18%, black 100%)' : 'none',
                  WebkitMaskImage: rollingWords.length >= 6 ? 'linear-gradient(to right, transparent 0%, black 18%, black 100%)' : 'none',
                }}
              >
                {rollingWords.map((w, idx) => (
                  <span
                    key={`${allCaptionWords.length - rollingWords.length + idx}-${w}`}
                    className="caption-word"
                    style={{
                      display: 'inline-block',
                      marginRight: 5,
                      opacity: idx === rollingWords.length - 1 && listening ? 1 : 0.88,
                      fontWeight: idx === rollingWords.length - 1 && listening ? 700 : 500,
                    }}
                  >
                    {w}
                  </span>
                ))}
              </div>
            ) : (
              <span style={{ color: 'rgba(203, 213, 225, 0.72)', fontSize: '0.88rem' }}>
                {listening
                  ? 'Listening — live captions appear as you speak...'
                  : 'Live captions will appear here as you speak'}
              </span>
            )}
          </div>
        </div>

        <textarea
          className="input"
          rows={4}
          placeholder="Your full transcript appears here (you can also edit or type directly)..."
          value={transcript}
          onChange={(e) => {
            setTranscript(e.target.value);
            setLiveCaption(e.target.value);
          }}
          style={{ width: '100%', resize: 'vertical', marginBottom: '0.45rem' }}
        />
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
          <span className="text-muted" style={{ fontSize: '0.78rem' }}>{wordCount} words</span>
          {transcript && (
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => { setTranscript(''); setLiveCaption(''); baseTextRef.current = ''; }}
              disabled={listening}
            >
              <Trash2 size={13} /> Clear
            </button>
          )}
        </div>

        {error && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.65rem 0.85rem', borderRadius: '0.65rem', background: '#fef2f2', color: '#991b1b', fontSize: '0.85rem', marginBottom: '0.75rem' }}>
            <AlertCircle size={15} /> {error}
          </div>
        )}

        <button className="btn btn-primary" onClick={handleEvaluate} disabled={submitting || transcribing}>
          <Sparkles size={15} /> {submitting ? 'Evaluating...' : 'Evaluate with AI'}
        </button>
      </div>

      {feedback && (
        <div className="card article-pop-in" style={{ padding: '1.25rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.85rem' }}>
            <h3 style={{ margin: 0 }}>AI Examiner Feedback</h3>
            <span className="badge badge-primary" style={{ fontSize: '0.95rem', fontWeight: 700, padding: '0.35rem 0.75rem' }}>
              Est. Band {feedback.estimated_band || '6.0'}
            </span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.75rem', marginBottom: '0.9rem' }}>
            <div style={{ padding: '0.75rem', borderRadius: '0.7rem', background: 'var(--surface-2, #f8fafc)', border: '1px solid var(--border, #e2e8f0)' }}>
              <strong>Fluency</strong>
              <p className="text-muted" style={{ fontSize: '0.86rem', margin: '0.3rem 0 0' }}>{feedback.fluency}</p>
            </div>
            <div style={{ padding: '0.75rem', borderRadius: '0.7rem', background: 'var(--surface-2, #f8fafc)', border: '1px solid var(--border, #e2e8f0)' }}>
              <strong>Vocabulary</strong>
              <p className="text-muted" style={{ fontSize: '0.86rem', margin: '0.3rem 0 0' }}>{feedback.vocabulary}</p>
            </div>
            <div style={{ padding: '0.75rem', borderRadius: '0.7rem', background: 'var(--surface-2, #f8fafc)', border: '1px solid var(--border, #e2e8f0)' }}>
              <strong>Grammar</strong>
              <p className="text-muted" style={{ fontSize: '0.86rem', margin: '0.3rem 0 0' }}>{feedback.grammar}</p>
            </div>
          </div>

          {feedback.pronunciation_tip && (
            <div style={{ padding: '0.7rem 0.85rem', borderRadius: '0.7rem', background: '#eef2ff', color: '#312e81', fontSize: '0.86rem', marginBottom: '0.8rem' }}>
              <strong>Pronunciation Tip:</strong> {feedback.pronunciation_tip}
            </div>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.75rem', marginBottom: '0.8rem' }}>
            <div>
              <strong style={{ color: '#166534', fontSize: '0.9rem' }}>Strengths</strong>
              <ul style={{ margin: '0.35rem 0 0', paddingLeft: '1.1rem', fontSize: '0.86rem' }}>
                {(feedback.strengths || []).map((s, i) => (
                  <li key={i} style={{ marginBottom: '0.2rem' }}><CheckCircle2 size={12} style={{ marginRight: 4, color: '#16a34a' }} />{s}</li>
                ))}
              </ul>
            </div>
            <div>
              <strong style={{ color: '#9a3412', fontSize: '0.9rem' }}>Improvements</strong>
              <ul style={{ margin: '0.35rem 0 0', paddingLeft: '1.1rem', fontSize: '0.86rem' }}>
                {(feedback.improvements || []).map((s, i) => (
                  <li key={i} style={{ marginBottom: '0.2rem' }}><ArrowRight size={12} style={{ marginRight: 4, color: '#ea580c' }} />{s}</li>
                ))}
              </ul>
            </div>
          </div>

          {feedback.sample_upgrade && (
            <div style={{ padding: '0.85rem', borderRadius: '0.75rem', background: '#f0fdf4', border: '1px solid #bbf7d0', fontSize: '0.88rem' }}>
              <strong style={{ color: '#166534' }}>Band 8.0 Sample Upgrade:</strong>
              <p style={{ margin: '0.35rem 0 0', lineHeight: 1.55 }}>{feedback.sample_upgrade}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
