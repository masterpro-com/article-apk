import React, { useEffect, useState } from 'react';
import { FileText, X } from 'lucide-react';
import { apiRequest } from '../api/client';
import { LoadingState, EmptyState } from '../components/UI';
import { PdfViewer } from '../components/PdfViewer';

export function PdfLibraryPage({ searchQuery = '' }) {
  const [pdfs, setPdfs] = useState([]);
  const [activePdf, setActivePdf] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest('/pdfs')
      .then((res) => setPdfs(res.pdfs || []))
      .catch(() => {}).finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingState />;

  return (
    <div className="grid" style={{ gap: '1.25rem' }}>
      <div>
        <h1>PDF Study Materials</h1>
        <p className="text-muted">Read IELTS guides, worksheets, and study materials directly inside Article — highlight and save key lines without downloading.</p>
      </div>

      {activePdf && (
        <div className="card" style={{ padding: '1rem' }}>
          <div className="flex items-center justify-between mb-3" style={{ flexWrap: 'wrap', gap: '0.5rem' }}>
            <div>
              <h3 style={{ margin: 0 }}>{activePdf.title}</h3>
              <span className="text-muted">{activePdf.category} · {activePdf.difficulty}</span>
            </div>
            <button className="btn btn-outline btn-sm" onClick={() => setActivePdf(null)}>
              <X size={15} /> Close Reader
            </button>
          </div>
          <PdfViewer pdfId={activePdf.id} fileUrl={activePdf.file_url} title={activePdf.title} targetType="pdf" />
        </div>
      )}

      {pdfs.length === 0 ? (
        <EmptyState title="No PDF materials uploaded yet" description="Admins and Teachers can upload PDF study materials from the Studio." />
      ) : (
        <div className="grid grid-3">
          {pdfs.filter((item) => !searchQuery.trim() || `${item.title} ${item.description || ''} ${item.category || ''}`.toLowerCase().includes(searchQuery.trim().toLowerCase())).map((p) => (
            <div key={p.id} className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '0.75rem' }}>
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="badge badge-blue">{p.category}</span>
                  <span className="badge badge-navy">{p.difficulty}</span>
                </div>
                <h3>{p.title}</h3>
                {p.description && <p className="text-muted">{p.description}</p>}
              </div>
              <div className="flex items-center justify-between" style={{ paddingTop: '0.5rem', borderTop: '1px solid var(--slate-100)' }}>
                <span className="text-muted">{p.file_size_kb} KB</span>
                <button className="btn btn-primary btn-sm" onClick={() => setActivePdf(p)}>
                  <FileText size={14} /> Read on Site
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
