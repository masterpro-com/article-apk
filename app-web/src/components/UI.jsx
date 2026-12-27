import React from 'react';
import { Loader2, Inbox } from 'lucide-react';

export function LoadingState({ text = 'Loading...' }) {
  return (
    <div className="card flex items-center justify-between" style={{ justifyContent: 'center', padding: '2.5rem', gap: '0.75rem' }}>
      <Loader2 size={20} style={{ animation: 'spin 1s linear infinite' }} />
      <span className="text-muted">{text}</span>
      <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}

export function EmptyState({ title, description, action }) {
  return (
    <div className="card" style={{ textAlign: 'center', padding: '2.5rem 1.5rem' }}>
      <Inbox size={36} color="#94A3B8" style={{ marginBottom: '0.75rem' }} />
      <h3 style={{ marginBottom: '0.35rem' }}>{title}</h3>
      {description && <p className="text-muted" style={{ marginBottom: '1rem' }}>{description}</p>}
      {action}
    </div>
  );
}
