import React, { useState } from 'react';
import { X, Flag } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useToast } from '../context/ToastContext';

const REASONS = [
  'Spam / Misleading',
  'Inappropriate Content',
  'Copyright',
  'Broken File / Wrong Info',
  'Harassment / Abuse',
  'Other',
];

export function ReportMediaModal({ target, onClose }) {
  const { addToast } = useToast();
  const [reason, setReason] = useState(REASONS[0]);
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!target) return null;

  const submit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await apiRequest('/media/reports', {
        method: 'POST',
        body: {
          target_type: target.type,
          target_id: target.id,
          reason,
          note: note.trim(),
        },
      });
      if (res?.duplicate) {
        addToast('You already have a pending report for this item.', 'info');
      } else {
        addToast('Report submitted. Thank you for helping keep Article safe.', 'success');
      }
      onClose?.();
    } catch (err) {
      addToast(err?.message || 'Could not submit report.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 95,
        background: 'rgba(2,8,20,0.78)',
        backdropFilter: 'blur(6px)',
        display: 'grid',
        placeItems: 'center',
        padding: '1rem',
      }}
      onClick={onClose}
    >
      <div
        className="card"
        style={{ width: '100%', maxWidth: 440, padding: '1.25rem', borderRadius: 16 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.8rem' }}>
          <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Flag size={18} style={{ color: '#F87171' }} />
            Report {target.type === 'comment' ? 'Comment' : 'Content'}
          </h3>
          <button type="button" className="btn btn-outline" style={{ padding: '0.3rem 0.5rem' }} onClick={onClose}>
            <X size={15} />
          </button>
        </div>

        <form onSubmit={submit} style={{ display: 'grid', gap: 10 }}>
          <div>
            <label className="text-muted" style={{ fontSize: '0.8rem', display: 'block', marginBottom: 4 }}>Reason</label>
            <select className="input" value={reason} onChange={(e) => setReason(e.target.value)}>
              {REASONS.map((r) => <option key={r} value={r}>{r}</option>)}
            </select>
          </div>
          <div>
            <label className="text-muted" style={{ fontSize: '0.8rem', display: 'block', marginBottom: 4 }}>Details (optional)</label>
            <textarea
              className="input"
              rows={3}
              maxLength={500}
              placeholder="Briefly describe the issue..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 4 }}>
            <button type="button" className="btn btn-outline" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" style={{ background: '#DC2626', borderColor: '#DC2626' }} disabled={submitting}>
              {submitting ? 'Sending...' : 'Submit Report'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
