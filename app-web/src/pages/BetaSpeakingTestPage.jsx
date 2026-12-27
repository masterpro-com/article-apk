import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Mic,
  Square,
  Download,
  Cpu,
  Zap,
  Trash2,
  ArrowLeft,
  AlertCircle,
  CheckCircle2,
  Loader2,
  Clock,
  Activity,
} from 'lucide-react';

const MODELS = [
  {
    id: 'onnx-community/whisper-tiny.en',
    label: 'Whisper Tiny (EN) — ~40 MB (Fastest)',
    short: 'tiny.en',
  },
  {
    id: 'onnx-community/whisper-base.en',
    label: 'Whisper Base (EN) — ~78 MB (More Accurate)',
    short: 'base.en',
  },
];

// Inline ES-module Web Worker so Transformers.js runs completely off the main thread
// and zero extra npm packages are needed in Termux builds.
function createWhisperWorker() {
  const code = `
    let transcriber = null;
    let activeModel = null;
    let activeDevice = 'wasm';

    self.addEventListener('message', async (ev) => {
      const msg = ev.data || {};
      if (msg.type === 'load') {
        const modelId = msg.model || 'onnx-community/whisper-tiny.en';
        try {
          const t0 = performance.now();
          const { pipeline, env } = await import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.5.1');
          env.allowLocalModels = false;
          env.useBrowserCache = true;

          // Auto-detect WebGPU vs WASM CPU fallback
          let device = 'wasm';
          if (typeof navigator !== 'undefined' && navigator.gpu) {
            try {
              const adapter = await navigator.gpu.requestAdapter();
              if (adapter) device = 'webgpu';
            } catch {}
          }
          activeDevice = device;

          const opts = {
            device,
            dtype: device === 'webgpu' ? 'fp32' : 'q8',
            progress_callback: (p) => {
              self.postMessage({ type: 'progress', progress: p });
            },
          };

          try {
            transcriber = await pipeline('automatic-speech-recognition', modelId, opts);
          } catch (gpuErr) {
            if (device === 'webgpu') {
              activeDevice = 'wasm';
              transcriber = await pipeline('automatic-speech-recognition', modelId, {
                device: 'wasm',
                dtype: 'q8',
                progress_callback: (p) => {
                  self.postMessage({ type: 'progress', progress: p });
                },
              });
            } else {
              throw gpuErr;
            }
          }

          activeModel = modelId;
          const loadMs = Math.round(performance.now() - t0);
          self.postMessage({
            type: 'ready',
            model: activeModel,
            device: activeDevice,
            loadMs,
          });
        } catch (err) {
          self.postMessage({
            type: 'error',
            error: err?.message || String(err),
          });
        }
      } else if (msg.type === 'transcribe') {
        if (!transcriber) {
          self.postMessage({ type: 'transcript_error', error: 'Model not loaded yet.' });
          return;
        }
        try {
          const t0 = performance.now();
          const output = await transcriber(msg.audio, {
            chunk_length_s: 30,
            stride_length_s: 5,
            return_timestamps: false,
          });
          const latencyMs = Math.round(performance.now() - t0);
          const text = (output?.text || '').trim();
          self.postMessage({
            type: 'transcript',
            text,
            latencyMs,
            isFinal: Boolean(msg.isFinal),
            audioSec: msg.audioSec || 0,
          });
        } catch (err) {
          self.postMessage({
            type: 'transcript_error',
            error: err?.message || String(err),
          });
        }
      }
    });
  `;
  const blob = new Blob([code], { type: 'application/javascript' });
  const url = URL.createObjectURL(blob);
  const worker = new Worker(url, { type: 'module' });
  return { worker, url };
}

function downsampleTo16k(input, inputSampleRate) {
  if (inputSampleRate === 16000) return input;
  const ratio = inputSampleRate / 16000;
  const outLength = Math.round(input.length / ratio);
  const result = new Float32Array(outLength);
  let offsetResult = 0;
  let offsetBuffer = 0;
  while (offsetResult < result.length) {
    const nextOffsetBuffer = Math.round((offsetResult + 1) * ratio);
    let accum = 0;
    let count = 0;
    for (let i = offsetBuffer; i < nextOffsetBuffer && i < input.length; i++) {
      accum += input[i];
      count++;
    }
    result[offsetResult] = count > 0 ? accum / count : 0;
    offsetResult++;
    offsetBuffer = nextOffsetBuffer;
  }
  return result;
}

export function BetaSpeakingTestPage() {
  const [selectedModel, setSelectedModel] = useState(MODELS[0].id);
  const [modelStatus, setModelStatus] = useState('idle'); // idle | loading | ready | error
  const [engine, setEngine] = useState('');
  const [loadTimeMs, setLoadTimeMs] = useState(null);
  const [progressText, setProgressText] = useState('');
  const [progressPct, setProgressPct] = useState(0);
  const [error, setError] = useState('');

  const [listening, setListening] = useState(false);
  const [micLevel, setMicLevel] = useState(0);
  const [transcript, setTranscript] = useState('');
  const [displayedWords, setDisplayedWords] = useState([]);
  const revealTimerRef = useRef(null);
  const [liveLatencyMs, setLiveLatencyMs] = useState(null);
  const [audioSeconds, setAudioSeconds] = useState(0);
  const [busyTranscribe, setBusyTranscribe] = useState(false);

  const workerRef = useRef(null);
  const workerUrlRef = useRef('');
  const streamRef = useRef(null);
  const audioCtxRef = useRef(null);
  const processorRef = useRef(null);
  const pcmChunksRef = useRef([]);
  const liveTimerRef = useRef(null);
  const transcribingRef = useRef(false);
  const sampleRateRef = useRef(16000);

  // Set noindex meta while on hidden beta lab page
  useEffect(() => {
    const meta = document.createElement('meta');
    meta.name = 'robots';
    meta.content = 'noindex, nofollow';
    document.head.appendChild(meta);
    return () => {
      document.head.removeChild(meta);
    };
  }, []);

  const stopAudio = useCallback((sendFinal = false) => {
    if (liveTimerRef.current) {
      clearInterval(liveTimerRef.current);
      liveTimerRef.current = null;
    }
    if (revealTimerRef.current) {
      clearInterval(revealTimerRef.current);
      revealTimerRef.current = null;
    }
    if (processorRef.current) {
      try { processorRef.current.disconnect(); } catch {}
      processorRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (audioCtxRef.current) {
      try { audioCtxRef.current.close(); } catch {}
      audioCtxRef.current = null;
    }
    setListening(false);
    setMicLevel(0);

    if (sendFinal && workerRef.current && pcmChunksRef.current.length > 0) {
      const merged = mergeChunks(pcmChunksRef.current);
      const audio16k = downsampleTo16k(merged, sampleRateRef.current);
      if (audio16k.length > 3200) {
        setBusyTranscribe(true);
        transcribingRef.current = true;
        workerRef.current.postMessage(
          {
            type: 'transcribe',
            audio: audio16k,
            isFinal: true,
            audioSec: Number((audio16k.length / 16000).toFixed(1)),
          },
          [audio16k.buffer]
        );
      }
    }
  }, []);

  useEffect(() => {
    return () => {
      stopAudio(false);
      if (workerRef.current) workerRef.current.terminate();
      if (workerUrlRef.current) URL.revokeObjectURL(workerUrlRef.current);
    };
  }, [stopAudio]);

  const mergeChunks = (chunks) => {
    let total = 0;
    for (const c of chunks) total += c.length;
    const out = new Float32Array(total);
    let offset = 0;
    for (const c of chunks) {
      out.set(c, offset);
      offset += c.length;
    }
    return out;
  };

  const handleLoadModel = () => {
    setError('');
    setModelStatus('loading');
    setProgressPct(0);
    setProgressText('Initializing Web Worker & Transformers.js...');

    if (workerRef.current) {
      workerRef.current.terminate();
      workerRef.current = null;
    }
    if (workerUrlRef.current) {
      URL.revokeObjectURL(workerUrlRef.current);
      workerUrlRef.current = '';
    }

    try {
      const { worker, url } = createWhisperWorker();
      workerRef.current = worker;
      workerUrlRef.current = url;

      worker.onmessage = (ev) => {
        const msg = ev.data || {};
        if (msg.type === 'progress') {
          const p = msg.progress || {};
          if (typeof p.progress === 'number') {
            setProgressPct(Math.round(p.progress));
          }
          if (p.file) {
            const mb = typeof p.loaded === 'number' && typeof p.total === 'number'
              ? ` (${(p.loaded / 1048576).toFixed(1)} / ${(p.total / 1048576).toFixed(1)} MB)`
              : '';
            setProgressText(`${p.status || 'Downloading'}: ${p.file}${mb}`);
          } else if (p.status) {
            setProgressText(String(p.status));
          }
        } else if (msg.type === 'ready') {
          setModelStatus('ready');
          setEngine(msg.device === 'webgpu' ? 'WebGPU (GPU)' : 'WASM (CPU)');
          setLoadTimeMs(msg.loadMs);
          setProgressPct(100);
          setProgressText('Model cached and ready!');
        } else if (msg.type === 'transcript') {
          transcribingRef.current = false;
          setBusyTranscribe(false);
          setLiveLatencyMs(msg.latencyMs);
          if (msg.text) {
            setTranscript(msg.text);
            const allWords = msg.text.split(/\s+/).filter(Boolean);
            const target = allWords.slice(-8);
            if (revealTimerRef.current) {
              clearInterval(revealTimerRef.current);
              revealTimerRef.current = null;
            }
            if (msg.isFinal) {
              setDisplayedWords(target);
            } else {
              // Reveal newly arrived words one by one (word-by-word sliding window of max 8)
              setDisplayedWords((prev) => {
                if (allWords.length <= prev.length) return target;
                const nextCount = allWords.length;
                const startIdx = Math.max(0, nextCount - Math.max(1, target.length));
                const firstSlice = allWords.slice(startIdx, Math.min(nextCount, prev.length + 1)).slice(-8);
                if (firstSlice.length === target.length && firstSlice.every((w, i) => w === target[i])) {
                  return target;
                }
                let step = Math.max(prev.length + 1, 1);
                revealTimerRef.current = setInterval(() => {
                  if (step >= allWords.length) {
                    setDisplayedWords(allWords.slice(-8));
                    clearInterval(revealTimerRef.current);
                    revealTimerRef.current = null;
                    return;
                  }
                  setDisplayedWords(allWords.slice(0, step).slice(-8));
                  step += 1;
                }, 90);
                return firstSlice;
              });
            }
          }
        } else if (msg.type === 'transcript_error') {
          transcribingRef.current = false;
          setBusyTranscribe(false);
          setError(msg.error || 'Transcription error.');
        } else if (msg.type === 'error') {
          setModelStatus('error');
          setError(msg.error || 'Failed to load local Whisper model.');
        }
      };

      worker.postMessage({ type: 'load', model: selectedModel });
    } catch (err) {
      setModelStatus('error');
      setError(err?.message || 'Your browser does not support module Web Workers.');
    }
  };

  const handleStartMic = async () => {
    setError('');
    if (modelStatus !== 'ready' || !workerRef.current) {
      setError('Please download & load the model first.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      const ctx = new AudioCtx();
      audioCtxRef.current = ctx;
      sampleRateRef.current = ctx.sampleRate || 48000;

      const source = ctx.createMediaStreamSource(stream);
      const processor = ctx.createScriptProcessor(4096, 1, 1);
      processorRef.current = processor;

      pcmChunksRef.current = [];
      setAudioSeconds(0);

      processor.onaudioprocess = (e) => {
        const input = e.inputBuffer.getChannelData(0);
        // Copy buffer since Web Audio reuses it
        pcmChunksRef.current.push(new Float32Array(input));
        // Simple RMS meter
        let sum = 0;
        for (let i = 0; i < input.length; i++) sum += input[i] * input[i];
        const rms = Math.sqrt(sum / input.length);
        setMicLevel(Math.min(100, Math.round(rms * 420)));
      };

      source.connect(processor);
      processor.connect(ctx.destination);
      setListening(true);

      // Live rolling inference every 2.4s in Web Worker
      liveTimerRef.current = setInterval(() => {
        if (!workerRef.current || pcmChunksRef.current.length === 0) return;
        const merged = mergeChunks(pcmChunksRef.current);
        const dur = merged.length / (sampleRateRef.current || 16000);
        setAudioSeconds(Number(dur.toFixed(1)));

        if (transcribingRef.current) return;
        if (dur < 0.6) return;

        // Keep rolling window capped at 28s so Whisper stays fast & crisp
        const maxSamples = Math.floor(28 * (sampleRateRef.current || 16000));
        const slice = merged.length > maxSamples ? merged.subarray(merged.length - maxSamples) : merged;
        const audio16k = downsampleTo16k(slice, sampleRateRef.current);

        transcribingRef.current = true;
        setBusyTranscribe(true);
        workerRef.current.postMessage(
          {
            type: 'transcribe',
            audio: audio16k,
            isFinal: false,
            audioSec: Number((audio16k.length / 16000).toFixed(1)),
          },
          [audio16k.buffer]
        );
      }, 1000);
    } catch {
      setError('Microphone permission denied or unavailable.');
    }
  };

  const toggleMic = () => {
    if (listening) {
      stopAudio(true);
    } else {
      handleStartMic();
    }
  };

  const rollingWords = displayedWords.slice(-8);
  const wordCount = transcript.trim() ? transcript.trim().split(/\s+/).length : 0;
  const ringScale = listening ? 1 + (micLevel / 100) * 0.45 : 1;

  return (
    <div className="article-page-enter" style={{ maxWidth: 820, margin: '0 auto', paddingBottom: '2.5rem' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.6rem', marginBottom: '0.6rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', flexWrap: 'wrap' }}>
          <Link to="/learn" className="btn btn-outline btn-sm" style={{ padding: '0.35rem 0.6rem' }}>
            <ArrowLeft size={15} /> Back
          </Link>
          <h2 style={{ margin: 0, fontSize: '1.25rem' }}>Local Whisper Lab</h2>
          <span className="badge" style={{ background: '#fef3c7', color: '#92400e', fontWeight: 700, fontSize: '0.7rem' }}>
            HIDDEN BETA
          </span>
        </div>
        <Link to="/learn?tab=speaking" className="btn btn-outline btn-sm">
          Compare with Cloudflare Whisper
        </Link>
      </div>

      <p className="text-muted" style={{ fontSize: '0.88rem', marginBottom: '1rem' }}>
        Experimental on-device English Speech-to-Text test. Runs <strong>100% inside your browser</strong> (no API key, no server cost, cached after first download).
      </p>

      {/* Model Loader Card */}
      <div className="card" style={{ padding: '1.1rem', marginBottom: '1rem' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.65rem', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ flex: '1 1 260px' }}>
            <label className="text-sm" style={{ fontWeight: 600 }}>Select On-Device Model</label>
            <select
              className="select mt-2"
              value={selectedModel}
              disabled={modelStatus === 'loading' || listening}
              onChange={(e) => {
                setSelectedModel(e.target.value);
                setModelStatus('idle');
                setProgressPct(0);
                setProgressText('');
              }}
            >
              {MODELS.map((m) => (
                <option key={m.id} value={m.id}>{m.label}</option>
              ))}
            </select>
          </div>
          <button
            type="button"
            className="btn btn-primary"
            disabled={modelStatus === 'loading' || listening}
            onClick={handleLoadModel}
            style={{ marginTop: 22 }}
          >
            {modelStatus === 'loading' ? (
              <><Loader2 size={16} className="spin" /> Loading...</>
            ) : modelStatus === 'ready' ? (
              <><CheckCircle2 size={16} /> Model Ready</>
            ) : (
              <><Download size={16} /> Download &amp; Load</>
            )}
          </button>
        </div>

        {modelStatus === 'loading' && (
          <div style={{ marginTop: '0.9rem' }}>
            <div style={{ height: 8, background: '#E2E8F0', borderRadius: 999, overflow: 'hidden' }}>
              <div
                style={{
                  width: `${Math.max(4, progressPct)}%`,
                  height: '100%',
                  background: 'linear-gradient(90deg, #2563EB, #0EA5E9)',
                  transition: 'width 0.2s ease',
                }}
              />
            </div>
            <div className="text-muted" style={{ fontSize: '0.78rem', marginTop: 5 }}>
              {progressText} ({progressPct}%)
            </div>
          </div>
        )}

        {modelStatus === 'ready' && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginTop: '0.85rem' }}>
            <span className="badge badge-green" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <Cpu size={13} /> {engine}
            </span>
            <span className="badge badge-blue" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <Clock size={13} /> Load: {loadTimeMs ? `${(loadTimeMs / 1000).toFixed(1)}s` : '—'}
            </span>
            <span className="badge badge-navy" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <Zap size={13} /> Latency: {liveLatencyMs ? `${liveLatencyMs} ms` : '—'}
            </span>
            <span className="badge" style={{ background: '#F1F5F9', color: '#334155', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <Activity size={13} /> Audio: {audioSeconds}s · {wordCount} words
            </span>
          </div>
        )}
      </div>

      {error && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            padding: '0.75rem 0.95rem',
            borderRadius: 12,
            background: '#FEF2F2',
            border: '1px solid #FECACA',
            color: '#991B1B',
            fontSize: '0.85rem',
            marginBottom: '1rem',
          }}
        >
          <AlertCircle size={16} style={{ flexShrink: 0 }} />
          <span>{error}</span>
        </div>
      )}

      {/* Voice Orb + Live Rolling Captions */}
      <div className="card" style={{ padding: '1.5rem 1.15rem', textAlign: 'center', marginBottom: '1rem' }}>
        <div style={{ display: 'grid', placeItems: 'center', height: 150, marginBottom: '0.85rem', position: 'relative' }}>
          <div
            style={{
              position: 'absolute',
              width: 112,
              height: 112,
              borderRadius: '50%',
              background: listening ? 'rgba(37, 99, 235, 0.16)' : 'rgba(148, 163, 184, 0.14)',
              transform: `scale(${ringScale})`,
              transition: 'transform 0.1s ease-out',
            }}
          />
          <button
            type="button"
            onClick={toggleMic}
            disabled={modelStatus !== 'ready'}
            style={{
              position: 'relative',
              zIndex: 2,
              width: 82,
              height: 82,
              borderRadius: '50%',
              border: 'none',
              cursor: modelStatus === 'ready' ? 'pointer' : 'not-allowed',
              background: listening
                ? 'linear-gradient(135deg, #DC2626 0%, #EF4444 100%)'
                : modelStatus === 'ready'
                  ? 'linear-gradient(135deg, #0B1F3A 0%, #2563EB 100%)'
                  : '#94A3B8',
              color: '#FFFFFF',
              display: 'grid',
              placeItems: 'center',
              boxShadow: '0 10px 24px rgba(15,23,42,0.2)',
            }}
            aria-label={listening ? 'Stop recording' : 'Start speaking'}
          >
            {listening ? <Square size={26} fill="#FFFFFF" /> : <Mic size={30} />}
          </button>
        </div>

        <div style={{ fontSize: '0.84rem', color: '#475569', marginBottom: '0.75rem', fontWeight: 600 }}>
          {listening
            ? (busyTranscribe ? 'Listening · Transcribing locally...' : 'Listening — speak naturally in English...')
            : modelStatus === 'ready'
              ? 'Tap the microphone and start speaking'
              : 'Download the model above to unlock the microphone'}
        </div>

        {/* Rolling 8-word live caption box */}
        <div
          style={{
            minHeight: 54,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexWrap: 'wrap',
            gap: '0.35rem',
            padding: '0.75rem 1rem',
            borderRadius: 14,
            background: '#0F172A',
            color: '#F8FAFC',
            fontSize: '1.08rem',
            fontWeight: 600,
            letterSpacing: '0.01em',
          }}
        >
          {rollingWords.length > 0 ? (
            rollingWords.map((w, i) => (
              <span
                key={`${w}-${i}`}
                style={{ opacity: 0.55 + (i / Math.max(1, rollingWords.length)) * 0.45 }}
              >
                {w}
              </span>
            ))
          ) : (
            <span style={{ opacity: 0.5, fontSize: '0.92rem', fontWeight: 500 }}>
              Live captions appear here...
            </span>
          )}
        </div>
      </div>

      {/* Full Transcript Output */}
      <div className="card" style={{ padding: '1rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
          <strong style={{ fontSize: '0.92rem' }}>Full Local Transcript</strong>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => {
              setTranscript('');
              setDisplayedWords([]);
              pcmChunksRef.current = [];
              setAudioSeconds(0);
              setLiveLatencyMs(null);
            }}
          >
            <Trash2 size={14} /> Clear
          </button>
        </div>
        <textarea
          className="textarea"
          style={{ minHeight: 110, width: '100%' }}
          value={transcript}
          onChange={(e) => setTranscript(e.target.value)}
          placeholder="Your full locally transcribed English text will appear here..."
        />
        <div className="text-muted" style={{ fontSize: '0.76rem', marginTop: 6 }}>
          Model stays cached in your browser after the first download. Tested best on Chrome / Edge (WebGPU) and modern phones.
        </div>
      </div>
    </div>
  );
}
