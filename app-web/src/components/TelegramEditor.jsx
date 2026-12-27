import React, { useRef, useState } from 'react';
import { Bold, Italic, Underline, Strikethrough, Code, EyeOff, Link as LinkIcon, Quote } from 'lucide-react';
import { FormattedMessage } from '../utils/formatMessage';

export function TelegramEditor({ value, onChange, placeholder = 'Write your announcement... Select text to format like Telegram!' }) {
  const textareaRef = useRef(null);
  const [showPopup, setShowPopup] = useState(false);
  const [preview, setPreview] = useState(false);

  const checkSelection = () => {
    const el = textareaRef.current;
    if (!el) return;
    setShowPopup(el.selectionEnd > el.selectionStart);
  };

  const wrapSelection = (openTag, closeTag) => {
    const el = textareaRef.current;
    if (!el) return;
    const start = el.selectionStart ?? 0;
    const end = el.selectionEnd ?? 0;
    const selected = value.slice(start, end);

    if (openTag === 'LINK') {
      const url = window.prompt('Enter URL (https://...):', 'https://');
      if (!url) return;
      const label = selected || 'Link';
      const replacement = `<a href="${url}">${label}</a>`;
      onChange(value.slice(0, start) + replacement + value.slice(end));
      setShowPopup(false);
      return;
    }

    const inner = selected || 'text';
    const next = value.slice(0, start) + openTag + inner + closeTag + value.slice(end);
    onChange(next);
    setShowPopup(false);
    setTimeout(() => {
      el.focus();
      el.setSelectionRange(start + openTag.length, start + openTag.length + inner.length);
    }, 10);
  };

  const tools = [
    { label: 'Bold', icon: Bold, open: '<b>', close: '</b>' },
    { label: 'Italic', icon: Italic, open: '<i>', close: '</i>' },
    { label: 'Underline', icon: Underline, open: '<u>', close: '</u>' },
    { label: 'Strike', icon: Strikethrough, open: '<s>', close: '</s>' },
    { label: 'Mono', icon: Code, open: '<code>', close: '</code>' },
    { label: 'Spoiler', icon: EyeOff, open: '<tg-spoiler>', close: '</tg-spoiler>' },
    { label: 'Quote', icon: Quote, open: '<blockquote>', close: '</blockquote>' },
    { label: 'Link', icon: LinkIcon, open: 'LINK', close: '' },
  ];

  return (
    <div style={{ position: 'relative' }}>
      {/* Floating Telegram-style Popup when text is selected */}
      {showPopup && !preview && (
        <div
          style={{
            position: 'absolute',
            top: -42,
            left: 8,
            zIndex: 30,
            background: '#0f172a',
            color: '#fff',
            borderRadius: 10,
            padding: '0.3rem 0.45rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.2rem',
            boxShadow: '0 8px 24px rgba(15,23,42,0.28)',
          }}
        >
          {tools.map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.label}
                type="button"
                title={t.label}
                onMouseDown={(e) => { e.preventDefault(); wrapSelection(t.open, t.close); }}
                onClick={() => wrapSelection(t.open, t.close)}
                style={{ background: 'transparent', border: 'none', color: '#fff', padding: '0.3rem 0.4rem', borderRadius: 6, cursor: 'pointer', display: 'flex', alignItems: 'center' }}
              >
                <Icon size={14} />
              </button>
            );
          })}
        </div>
      )}

      {/* Permanent Compact Toolbar + Preview Toggle */}
      <div className="flex items-center justify-between gap-2 mb-2" style={{ flexWrap: 'wrap', background: 'var(--slate-100)', padding: '0.35rem 0.55rem', borderRadius: 8 }}>
        <div className="flex items-center gap-1" style={{ flexWrap: 'wrap' }}>
          {tools.map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.label}
                type="button"
                title={t.label}
                onClick={() => wrapSelection(t.open, t.close)}
                className="btn btn-outline btn-sm"
                style={{ padding: '0.25rem 0.45rem' }}
              >
                <Icon size={13} />
              </button>
            );
          })}
        </div>
        <button type="button" className="btn btn-outline btn-sm" onClick={() => setPreview((p) => !p)}>
          {preview ? 'Edit' : 'Preview'}
        </button>
      </div>

      {preview ? (
        <div style={{ minHeight: 150, padding: '0.85rem', borderRadius: 10, border: '1px solid var(--slate-200)', background: 'var(--slate-50)' }}>
          <FormattedMessage content={value || '_Empty message_'} />
        </div>
      ) : (
        <textarea
          ref={textareaRef}
          className="textarea"
          rows={6}
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onSelect={checkSelection}
          onKeyUp={checkSelection}
          onMouseUp={checkSelection}
          onTouchEnd={checkSelection}
        />
      )}
    </div>
  );
}
