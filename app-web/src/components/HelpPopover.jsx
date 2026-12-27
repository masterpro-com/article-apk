import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { HelpCircle, X, Sparkles } from 'lucide-react';

/**
 * Reusable circular '?' Help button that smoothly morph-expands from its top-right circle
 * into a rich formatted explanation card with a "Learn more with AI" button (@uzfps).
 */
export function HelpPopover({
  title,
  badge,
  description,
  steps = [],
  points = [],
  tip,
  aiPrompt,
  className = '',
  style = {},
}) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (!open) return;
    const onDocClick = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('touchstart', onDocClick);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('touchstart', onDocClick);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const handleLearnMore = () => {
    setOpen(false);
    const prompt = aiPrompt || `Explain how "${title}" works on Article and give me practical tips.`;
    navigate(`/suhbat?to=uzfps&prompt=${encodeURIComponent(prompt)}`);
  };

  return (
    <div ref={wrapRef} className={`help-pop-wrap ${className}`} style={style}>
      <button
        type="button"
        className={`help-pop-trigger ${open ? 'is-open' : ''}`}
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? 'Close help' : `How does ${title} work?`}
        aria-expanded={open}
        title={title}
      >
        {open ? <X size={16} /> : <span style={{ fontWeight: 800, fontSize: '0.92rem', lineHeight: 1 }}>?</span>}
      </button>

      <div className={`help-pop-card ${open ? 'is-open' : ''}`} role="dialog" aria-hidden={!open}>
        <div className="help-pop-head">
          <div className="flex items-center gap-2" style={{ minWidth: 0 }}>
            <span className="help-pop-icon"><HelpCircle size={15} /></span>
            <strong style={{ fontSize: '0.94rem', color: '#0F172A' }}>{title}</strong>
          </div>
          {badge && <span className="badge badge-blue" style={{ fontSize: '0.68rem', flexShrink: 0 }}>{badge}</span>}
        </div>

        {description && <p className="help-pop-desc">{description}</p>}

        {steps.length > 0 && (
          <ol className="help-pop-steps">
            {steps.map((s, idx) => (
              <li key={idx}>{s}</li>
            ))}
          </ol>
        )}

        {points.length > 0 && (
          <ul className="help-pop-points">
            {points.map((pt, idx) => (
              <li key={idx}>{pt}</li>
            ))}
          </ul>
        )}

        {tip && <div className="help-pop-tip">{tip}</div>}

        <button type="button" className="help-pop-ai-btn" onClick={handleLearnMore}>
          <Sparkles size={14} />
          <span>Learn more with AI</span>
        </button>
      </div>
    </div>
  );
}
