import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.js?url';
import { ChevronLeft, ChevronRight, ZoomIn, ZoomOut, Highlighter, Trash2 } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl;

const HL_COLORS = {
  yellow: { bg: 'rgba(250, 204, 21, 0.45)', dot: '#FACC15', label: 'Yellow' },
  green: { bg: 'rgba(74, 222, 128, 0.42)', dot: '#4ADE80', label: 'Green' },
  blue: { bg: 'rgba(96, 165, 250, 0.42)', dot: '#60A5FA', label: 'Blue' },
  pink: { bg: 'rgba(244, 114, 182, 0.42)', dot: '#F472B6', label: 'Pink' },
};

export function PdfViewer({ pdfId, fileUrl, title, targetType = 'pdf' }) {
  const { user, isTvMode } = useAuth();
  const { addToast } = useToast();
  const canvasRef = useRef(null);
  const textLayerRef = useRef(null);
  const [pdfDoc, setPdfDoc] = useState(null);
  const [pageNum, setPageNum] = useState(1);
  const [numPages, setNumPages] = useState(0);
  const [scale, setScale] = useState(() => (typeof window !== 'undefined' && window.innerWidth < 640 ? 0.95 : 1.25));
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [highlights, setHighlights] = useState([]);
  const [selectedText, setSelectedText] = useState('');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    setPageNum(1);

    (async () => {
      try {
        const res = await fetch(fileUrl, { credentials: 'include' });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const buf = await res.arrayBuffer();
        const doc = await pdfjsLib.getDocument({ data: new Uint8Array(buf) }).promise;
        if (cancelled) return;
        setPdfDoc(doc);
        setNumPages(doc.numPages);
      } catch (err) {
        if (!cancelled) setError(err?.message || 'Could not render PDF inline.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => { cancelled = true; };
  }, [fileUrl]);

  const loadHighlights = useCallback(async () => {
    if (!user || !pdfId) return;
    try {
      const res = await apiRequest(`/highlights?target_type=${targetType}&target_id=${pdfId}`);
      setHighlights(res.highlights || []);
    } catch {
      // ignore if migration not yet run
    }
  }, [user, pdfId, targetType]);

  useEffect(() => { loadHighlights(); }, [loadHighlights]);

  useEffect(() => {
    if (!pdfDoc || !canvasRef.current) return;
    let cancelled = false;

    (async () => {
      const page = await pdfDoc.getPage(pageNum);
      if (cancelled) return;
      const viewport = page.getViewport({ scale });
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      canvas.height = viewport.height;
      canvas.width = viewport.width;

      await page.render({ canvasContext: ctx, viewport }).promise;
      if (cancelled) return;

      if (textLayerRef.current) {
        textLayerRef.current.innerHTML = '';
        textLayerRef.current.style.width = `${viewport.width}px`;
        textLayerRef.current.style.height = `${viewport.height}px`;
        const textContent = await page.getTextContent();
        if (cancelled) return;

        const textLayerTask = pdfjsLib.renderTextLayer({
          textContentSource: textContent,
          container: textLayerRef.current,
          viewport,
          textDivs: [],
        });
        await textLayerTask.promise;

        const pageHls = highlights.filter((h) => Number(h.page_num) === Number(pageNum));
        if (pageHls.length > 0) {
          const spans = textLayerRef.current.querySelectorAll('span');
          spans.forEach((sp) => {
            const txt = (sp.textContent || '').trim().toLowerCase();
            if (!txt) return;
            for (const hl of pageHls) {
              const needle = hl.selected_text.trim().toLowerCase();
              if (needle.includes(txt) && txt.length >= 3) {
                sp.style.backgroundColor = HL_COLORS[hl.color]?.bg || HL_COLORS.yellow.bg;
                sp.style.borderRadius = '2px';
              }
            }
          });
        }
      }
    })();

    return () => { cancelled = true; };
  }, [pdfDoc, pageNum, scale, highlights]);

  const captureSelection = () => {
    const sel = window.getSelection()?.toString().trim() || '';
    if (sel.length >= 2) setSelectedText(sel);
  };

  const saveHighlight = async (color) => {
    if (isTvMode) return;
    if (!user) return addToast('Please sign in to save highlights.', 'info');
    const txt = (window.getSelection()?.toString().trim() || selectedText).trim();
    if (!txt) return addToast('Select text on the page first, then tap a color.', 'info');
    try {
      const res = await apiRequest('/highlights', {
        method: 'POST',
        body: { target_type: targetType, target_id: pdfId, page_num: pageNum, selected_text: txt, color },
      });
      setHighlights((prev) => [...prev, res.highlight]);
      setSelectedText('');
      window.getSelection()?.removeAllRanges();
      addToast('Highlight saved!', 'success');
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const removeHighlight = async (id) => {
    try {
      await apiRequest(`/highlights/${id}`, { method: 'DELETE' });
      setHighlights((prev) => prev.filter((h) => h.id !== id));
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  return (
    <div className="grid" style={{ gap: '0.75rem' }}>
      <div className="flex items-center justify-between gap-2" style={{ flexWrap: 'wrap', background: 'var(--slate-100)', padding: '0.55rem 0.75rem', borderRadius: 10 }}>
        <div className="flex items-center gap-2">
          <button type="button" className="btn btn-outline btn-sm" disabled={pageNum <= 1} onClick={() => setPageNum((p) => Math.max(1, p - 1))}>
            <ChevronLeft size={15} />
          </button>
          <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>
            Page {pageNum} / {numPages || '—'}
          </span>
          <button type="button" className="btn btn-outline btn-sm" disabled={pageNum >= numPages} onClick={() => setPageNum((p) => Math.min(numPages, p + 1))}>
            <ChevronRight size={15} />
          </button>
          <button type="button" className="btn btn-outline btn-sm" onClick={() => setScale((s) => Math.max(0.6, +(s - 0.15).toFixed(2)))}>
            <ZoomOut size={15} />
          </button>
          <button type="button" className="btn btn-outline btn-sm" onClick={() => setScale((s) => Math.min(2.2, +(s + 0.15).toFixed(2)))}>
            <ZoomIn size={15} />
          </button>
        </div>

        {!isTvMode && (
          <div className="flex items-center gap-2" style={{ flexWrap: 'wrap' }}>
            <span className="flex items-center gap-1 text-muted" style={{ fontSize: '0.78rem' }}>
              <Highlighter size={14} /> Highlight:
            </span>
            {Object.entries(HL_COLORS).map(([key, c]) => (
              <button
                key={key}
                type="button"
                title={`Highlight ${c.label}`}
                onClick={() => saveHighlight(key)}
                style={{
                  width: 22, height: 22, borderRadius: '50%', border: '2px solid #fff',
                  boxShadow: '0 0 0 1px #cbd5e1', background: c.dot, cursor: 'pointer',
                }}
              />
            ))}
          </div>
        )}
      </div>

      {selectedText && !isTvMode && (
        <div className="flex items-center justify-between gap-2" style={{ background: '#FEF9C3', padding: '0.45rem 0.75rem', borderRadius: 8, fontSize: '0.82rem' }}>
          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            Selected: &ldquo;{selectedText}&rdquo;
          </span>
          <div className="flex items-center gap-1">
            {Object.entries(HL_COLORS).map(([key, c]) => (
              <button key={key} type="button" className="btn btn-outline btn-sm" style={{ padding: '0.2rem 0.45rem', background: c.dot }} onClick={() => saveHighlight(key)}>
                {c.label}
              </button>
            ))}
          </div>
        </div>
      )}

      <div
        onMouseUp={captureSelection}
        onTouchEnd={captureSelection}
        style={{
          overflow: 'auto',
          maxHeight: '72vh',
          background: '#e2e8f0',
          borderRadius: 10,
          padding: '0.75rem',
          display: 'flex',
          justifyContent: 'center',
        }}
      >
        {loading ? (
          <div style={{ padding: '3rem', color: 'var(--slate-600)' }}>Loading PDF inline...</div>
        ) : error ? (
          <div style={{ padding: '1rem', width: '100%' }}>
            <p className="text-muted mb-2" style={{ fontSize: '0.84rem' }}>Inline canvas fallback ({error}):</p>
            <object data={fileUrl} type="application/pdf" style={{ width: '100%', height: '65vh', borderRadius: 8 }}>
              <iframe src={fileUrl} title={title} style={{ width: '100%', height: '65vh', border: 'none' }} />
            </object>
          </div>
        ) : (
          <div style={{ position: 'relative', boxShadow: '0 4px 14px rgba(0,0,0,0.12)', background: '#fff' }}>
            <canvas ref={canvasRef} style={{ display: 'block' }} />
            <div
              ref={textLayerRef}
              className="pdf-text-layer"
              style={{
                position: 'absolute', inset: 0, overflow: 'hidden',
                lineHeight: 1, userSelect: 'text', WebkitUserSelect: 'text',
              }}
            />
          </div>
        )}
      </div>

      {highlights.length > 0 && (
        <div className="card" style={{ padding: '0.85rem', background: 'var(--slate-50)' }}>
          <strong style={{ fontSize: '0.88rem' }}>Saved Highlights ({highlights.length})</strong>
          <div className="grid" style={{ gap: '0.4rem', marginTop: '0.5rem' }}>
            {highlights.map((h) => (
              <div key={h.id} className="flex items-center justify-between gap-2" style={{ background: '#fff', padding: '0.45rem 0.65rem', borderRadius: 8, borderLeft: `4px solid ${HL_COLORS[h.color]?.dot || '#FACC15'}` }}>
                <button
                  type="button"
                  onClick={() => setPageNum(Number(h.page_num) || 1)}
                  style={{ background: 'none', border: 'none', textAlign: 'left', cursor: 'pointer', flex: 1, fontSize: '0.84rem' }}
                >
                  <span className="text-muted" style={{ marginRight: 6 }}>p.{h.page_num}:</span>
                  <span>{h.selected_text}</span>
                </button>
                {!isTvMode && (
                  <button type="button" onClick={() => removeHighlight(h.id)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#94A3B8' }}>
                    <Trash2 size={14} />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
