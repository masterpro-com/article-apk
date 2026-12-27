import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, Trash2, FileText, BookOpen } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useToast } from '../context/ToastContext';
import { LoadingState } from '../components/UI';

const COLOR_MAP = {
  yellow: '#FEF08A',
  green: '#BBF7D0',
  blue: '#BFDBFE',
  pink: '#FBCFE8',
};

export function SavedPage() {
  const { addToast } = useToast();
  const [highlights, setHighlights] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = () => {
    apiRequest('/saved')
      .then((res) => setHighlights(res.highlights || []))
      .catch(() => setHighlights([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const removeHighlight = async (id) => {
    try {
      await apiRequest(`/highlights/${id}`, { method: 'DELETE' });
      setHighlights((prev) => prev.filter((h) => h.id !== id));
      addToast('Highlight removed', 'info');
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  if (loading) return <LoadingState />;

  return (
    <div className="grid" style={{ gap: '1.25rem' }}>
      <div className="card">
        <h1 style={{ fontSize: '1.3rem', display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.2rem' }}>
          <Bookmark size={22} color="var(--blue-600)" /> Saved Highlights
        </h1>
        <p className="muted" style={{ fontSize: '0.86rem', margin: 0 }}>
          All quotes and study notes highlighted across Articles and PDFs.
        </p>
      </div>

      {highlights.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '2rem 1rem' }}>
          <p className="muted" style={{ marginBottom: '0.9rem' }}>
            No saved highlights yet. Highlight any sentence while reading an Article or PDF!
          </p>
          <Link to="/learn" className="btn btn-primary btn-sm">Go to Learn</Link>
        </div>
      ) : (
        <div className="grid" style={{ gap: '0.85rem' }}>
          {highlights.map((h) => (
            <div key={h.id} className="card" style={{ borderLeft: `4px solid ${COLOR_MAP[h.color] || '#FDE047'}` }}>
              <div className="flex items-center justify-between" style={{ marginBottom: '0.45rem', gap: '0.5rem', flexWrap: 'wrap' }}>
                <div className="flex items-center gap-2" style={{ fontSize: '0.82rem', color: 'var(--slate-500)' }}>
                  {h.target_type === 'pdf' ? <FileText size={14} /> : <BookOpen size={14} />}
                  <strong>{h.target_title || (h.target_type === 'pdf' ? 'PDF Material' : 'Article')}</strong>
                  {h.target_type === 'pdf' && <span>· Page {h.page_num}</span>}
                </div>
                <div className="flex items-center gap-2">
                  {h.target_type === 'article' && h.target_slug && (
                    <Link to={`/reading/${h.target_slug}`} className="btn btn-sm btn-outline">Open</Link>
                  )}
                  <button type="button" className="btn btn-sm btn-outline" onClick={() => removeHighlight(h.id)} aria-label="Delete">
                    <Trash2 size={14} color="var(--rose-600)" />
                  </button>
                </div>
              </div>
              <p style={{ margin: 0, background: COLOR_MAP[h.color] || '#FEF08A', padding: '0.5rem 0.7rem', borderRadius: 8, fontSize: '0.92rem' }}>
                {h.selected_text}
              </p>
              {h.note && (
                <p className="muted" style={{ margin: '0.45rem 0 0', fontSize: '0.84rem' }}>
                  <strong>Note:</strong> {h.note}
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
