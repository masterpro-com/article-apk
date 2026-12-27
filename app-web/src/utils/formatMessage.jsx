import React, { useState } from 'react';

function Spoiler({ children }) {
  const [revealed, setRevealed] = useState(false);
  return (
    <span
      onClick={() => setRevealed((r) => !r)}
      title={revealed ? 'Spoiler' : 'Tap to reveal spoiler'}
      style={{
        background: revealed ? 'rgba(148,163,184,0.22)' : '#334155',
        color: revealed ? 'inherit' : 'transparent',
        borderRadius: 4,
        padding: '0 4px',
        cursor: 'pointer',
        userSelect: revealed ? 'text' : 'none',
        transition: 'all 0.15s ease',
      }}
    >
      {children}
    </span>
  );
}

function renderInline(text, keyPrefix = 'il') {
  if (!text) return null;
  const pattern = /(<tg-spoiler>[\s\S]*?<\/tg-spoiler>|\|\|[\s\S]*?\|\||<b>[\s\S]*?<\/b>|<strong>[\s\S]*?<\/strong>|<i>[\s\S]*?<\/i>|<em>[\s\S]*?<\/em>|<u>[\s\S]*?<\/u>|<s>[\s\S]*?<\/s>|<code>[\s\S]*?<\/code>|<a\s+href="(https?:\/\/[^"]+)"[^>]*>[\s\S]*?<\/a>|\*\*[^*\n]+\*\*|\*[^*\n]+\*|~~[^~\n]+~~|`[^`\n]+`|\[[^\]]+\]\(https?:\/\/[^)]+\))/gi;

  const nodes = [];
  let lastIndex = 0;
  let match;
  let idx = 0;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    const k = `${keyPrefix}-${idx++}`;

    if (/^<tg-spoiler>/i.test(token)) {
      nodes.push(<Spoiler key={k}>{renderInline(token.slice(12, -13), k)}</Spoiler>);
    } else if (/^\|\|/.test(token)) {
      nodes.push(<Spoiler key={k}>{renderInline(token.slice(2, -2), k)}</Spoiler>);
    } else if (/^<b>/i.test(token)) {
      nodes.push(<strong key={k}>{renderInline(token.slice(3, -4), k)}</strong>);
    } else if (/^<strong>/i.test(token)) {
      nodes.push(<strong key={k}>{renderInline(token.slice(8, -9), k)}</strong>);
    } else if (/^\*\*/.test(token)) {
      nodes.push(<strong key={k}>{renderInline(token.slice(2, -2), k)}</strong>);
    } else if (/^<i>/i.test(token)) {
      nodes.push(<em key={k}>{renderInline(token.slice(3, -4), k)}</em>);
    } else if (/^<em>/i.test(token)) {
      nodes.push(<em key={k}>{renderInline(token.slice(4, -5), k)}</em>);
    } else if (/^\*/.test(token)) {
      nodes.push(<em key={k}>{renderInline(token.slice(1, -1), k)}</em>);
    } else if (/^<u>/i.test(token)) {
      nodes.push(<u key={k}>{renderInline(token.slice(3, -4), k)}</u>);
    } else if (/^<s>/i.test(token)) {
      nodes.push(<s key={k}>{renderInline(token.slice(3, -4), k)}</s>);
    } else if (/^~~/.test(token)) {
      nodes.push(<s key={k}>{renderInline(token.slice(2, -2), k)}</s>);
    } else if (/^<code>/i.test(token)) {
      nodes.push(<code key={k} style={{ background: 'rgba(15,23,42,0.08)', padding: '0.1rem 0.35rem', borderRadius: 4, fontSize: '0.86em' }}>{token.slice(6, -7)}</code>);
    } else if (/^`/.test(token)) {
      nodes.push(<code key={k} style={{ background: 'rgba(15,23,42,0.08)', padding: '0.1rem 0.35rem', borderRadius: 4, fontSize: '0.86em' }}>{token.slice(1, -1)}</code>);
    } else if (/^<a\s/i.test(token)) {
      const hrefMatch = token.match(/href="(https?:\/\/[^"]+)"/i);
      const inner = token.replace(/^<a[^>]*>/i, '').replace(/<\/a>$/i, '');
      nodes.push(
        <a key={k} href={hrefMatch?.[1] || '#'} target="_blank" rel="noopener noreferrer" style={{ color: '#2563EB', textDecoration: 'underline' }}>
          {inner}
        </a>
      );
    } else if (/^\[/.test(token)) {
      const m = token.match(/^\[([^\]]+)\]\((https?:\/\/[^)]+)\)$/);
      if (m) {
        nodes.push(
          <a key={k} href={m[2]} target="_blank" rel="noopener noreferrer" style={{ color: '#2563EB', textDecoration: 'underline' }}>
            {m[1]}
          </a>
        );
      } else {
        nodes.push(token);
      }
    } else {
      nodes.push(token);
    }
    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }
  return nodes;
}


function AiPollCard({ data, onPick }) {
  const [picked, setPicked] = useState(null);
  if (!data || !Array.isArray(data.options)) return null;
  const hasCorrect = typeof data.correct === 'number';

  return (
    <div style={{ background: '#fff', border: '1px solid #cbd5e1', borderRadius: 10, padding: '0.75rem', margin: '0.35rem 0', color: 'var(--slate-900)' }}>
      <div style={{ fontWeight: 700, fontSize: '0.88rem', marginBottom: '0.5rem' }}>{data.question}</div>
      <div style={{ display: 'grid', gap: '0.35rem' }}>
        {data.options.map((opt, idx) => {
          const isPicked = picked === idx;
          const isRight = hasCorrect && picked !== null && idx === data.correct;
          const isWrong = hasCorrect && isPicked && idx !== data.correct;
          return (
            <button
              key={idx}
              type="button"
              onClick={() => {
                setPicked(idx);
                if (onPick) onPick(opt);
              }}
              style={{
                textAlign: 'left',
                padding: '0.45rem 0.65rem',
                borderRadius: 8,
                cursor: 'pointer',
                fontSize: '0.84rem',
                border: `1px solid ${isRight ? '#16a34a' : isWrong ? '#dc2626' : isPicked ? '#2563eb' : '#e2e8f0'}`,
                background: isRight ? '#dcfce7' : isWrong ? '#fee2e2' : isPicked ? '#dbeafe' : '#f8fafc',
                fontWeight: isPicked ? 600 : 400,
              }}
            >
              {opt}
            </button>
          );
        })}
      </div>
      {picked !== null && data.explanation && (
        <div style={{ marginTop: '0.45rem', fontSize: '0.8rem', color: '#475569' }}>
          {data.explanation}
        </div>
      )}
    </div>
  );
}

export function FormattedMessage({ content, onPollPick }) {
  if (!content) return null;
  const normalized = String(content)
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<blockquote>([\s\S]*?)<\/blockquote>/gi, (_, q) =>
      q.split('\n').map((l) => `> ${l}`).join('\n')
    );

  // Split code blocks first
  const blocks = normalized.split(/(\[POLL\][\s\S]*?\[\/POLL\]|```[\s\S]*?```|<pre>[\s\S]*?<\/pre>)/gi);

  return (
    <div style={{ display: 'grid', gap: '0.35rem', lineHeight: 1.55, wordBreak: 'break-word' }}>
      {blocks.map((block, bIdx) => {
        if (!block) return null;
        if (/^\[POLL\]/i.test(block)) {
          try {
            const jsonStr = block.replace(/^\[POLL\]/i, '').replace(/\[\/POLL\]$/i, '').trim();
            const parsed = JSON.parse(jsonStr);
            return <AiPollCard key={bIdx} data={parsed} onPick={onPollPick} />;
          } catch {
            return <div key={bIdx}>{block}</div>;
          }
        }
        if (/^```/.test(block)) {
          const code = block.replace(/^```[a-zA-Z0-9]*\n?/, '').replace(/```$/, '');
          return (
            <pre key={bIdx} style={{ background: '#0f172a', color: '#e2e8f0', padding: '0.65rem 0.85rem', borderRadius: 8, overflowX: 'auto', fontSize: '0.82rem', margin: '0.2rem 0' }}>
              <code>{code}</code>
            </pre>
          );
        }
        if (/^<pre>/i.test(block)) {
          const code = block.replace(/^<pre>/i, '').replace(/<\/pre>$/i, '');
          return (
            <pre key={bIdx} style={{ background: '#0f172a', color: '#e2e8f0', padding: '0.65rem 0.85rem', borderRadius: 8, overflowX: 'auto', fontSize: '0.82rem', margin: '0.2rem 0' }}>
              <code>{code}</code>
            </pre>
          );
        }

        const lines = block.split('\n');
        return lines.map((line, lIdx) => {
          const key = `${bIdx}-${lIdx}`;
          if (line.trim() === '') return <div key={key} style={{ height: '0.25rem' }} />;
          if (/^###\s+/.test(line)) {
            return <div key={key} style={{ fontWeight: 700, fontSize: '0.96rem', marginTop: '0.2rem' }}>{renderInline(line.replace(/^###\s+/, ''), key)}</div>;
          }
          if (/^##\s+/.test(line)) {
            return <div key={key} style={{ fontWeight: 700, fontSize: '1.02rem', marginTop: '0.25rem' }}>{renderInline(line.replace(/^##\s+/, ''), key)}</div>;
          }
          if (/^#\s+/.test(line)) {
            return <div key={key} style={{ fontWeight: 800, fontSize: '1.08rem', marginTop: '0.25rem' }}>{renderInline(line.replace(/^#\s+/, ''), key)}</div>;
          }
          if (/^>\s?/.test(line)) {
            return (
              <div key={key} style={{ borderLeft: '3px solid #3B82F6', paddingLeft: '0.6rem', color: 'var(--slate-600)', fontStyle: 'italic' }}>
                {renderInline(line.replace(/^>\s?/, ''), key)}
              </div>
            );
          }
          if (/^[-•]\s+/.test(line)) {
            return (
              <div key={key} style={{ paddingLeft: '0.75rem', display: 'flex', gap: '0.4rem' }}>
                <span>•</span>
                <span>{renderInline(line.replace(/^[-•]\s+/, ''), key)}</span>
              </div>
            );
          }
          return <div key={key}>{renderInline(line, key)}</div>;
        });
      })}
    </div>
  );
}
