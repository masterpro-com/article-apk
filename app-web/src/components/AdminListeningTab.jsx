import React, { useEffect, useState, useCallback } from 'react';
import { Headphones, Upload, Copy, Plus, Trash2, Check } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useToast } from '../context/ToastContext';

export function AdminListeningTab() {
  const { addToast } = useToast();
  const [lessons, setLessons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [copiedId, setCopiedId] = useState(0);

  const [form, setForm] = useState({
    title: '',
    level: 'B2',
    category: 'IELTS Section 1',
    duration_label: '1.5 min',
    audio_url: '',
    transcript: '',
  });
  const [questions, setQuestions] = useState([
    { type: 'mcq', question: '', options: ['', '', '', ''], answer: '' },
  ]);

  const loadLessons = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiRequest('/listening/lessons');
      setLessons(data.lessons || []);
    } catch (e) {
      addToast(e.message || 'Could not load lessons.', 'error');
    } finally {
      setLoading(false);
    }
  }, [addToast]);

  useEffect(() => {
    loadLessons();
  }, [loadLessons]);

  const handleAudioUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 8 * 1024 * 1024) {
      addToast('Audio file must be 8 MB or smaller.', 'error');
      return;
    }
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('audio', file);
      const res = await apiRequest('/admin/listening/upload-audio', {
        method: 'POST',
        body: fd,
      });
      setForm((prev) => ({ ...prev, audio_url: res.audio_url }));
      addToast('Audio uploaded successfully!', 'success');
    } catch (err) {
      addToast(err.message || 'Audio upload failed.', 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleCopyText = async (text, id) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      addToast('Transcript copied! Record your expressive reading and upload MP3.', 'success');
      setTimeout(() => setCopiedId(0), 2000);
    } catch {
      addToast('Could not copy automatically.', 'error');
    }
  };

  const updateQuestion = (idx, patch) => {
    setQuestions((prev) => prev.map((q, i) => (i === idx ? { ...q, ...patch } : q)));
  };

  const updateOption = (qIdx, oIdx, value) => {
    setQuestions((prev) =>
      prev.map((q, i) => {
        if (i !== qIdx) return q;
        const nextOpts = [...(q.options || ['', '', '', ''])];
        nextOpts[oIdx] = value;
        return { ...q, options: nextOpts };
      })
    );
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.transcript.trim()) {
      addToast('Title and transcript are required.', 'error');
      return;
    }
    setSaving(true);
    try {
      await apiRequest('/admin/listening/lessons', {
        method: 'POST',
        body: {
          ...form,
          questions,
        },
      });
      addToast('Listening lesson published!', 'success');
      setForm({ title: '', level: 'B2', category: 'IELTS Section 1', duration_label: '1.5 min', audio_url: '', transcript: '' });
      setQuestions([{ type: 'mcq', question: '', options: ['', '', '', ''], answer: '' }]);
      loadLessons();
    } catch (err) {
      addToast(err.message || 'Could not create lesson.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this listening lesson and any uploaded audio?')) return;
    try {
      await apiRequest(`/admin/listening/lessons/${id}`, { method: 'DELETE' });
      addToast('Lesson deleted.', 'success');
      loadLessons();
    } catch (err) {
      addToast(err.message || 'Could not delete lesson.', 'error');
    }
  };

  return (
    <div style={{ display: 'grid', gap: '1rem' }}>
      <div className="card" style={{ padding: '1.25rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
          <Headphones size={20} />
          <h3 style={{ margin: 0 }}>Create Listening Lesson + Upload Audio</h3>
        </div>

        <form onSubmit={handleCreate} style={{ display: 'grid', gap: '0.75rem' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.6rem' }}>
            <input className="input" placeholder="Lesson title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
            <select className="input" value={form.level} onChange={(e) => setForm({ ...form, level: e.target.value })}>
              {['A2', 'B1', 'B2', 'C1', 'C2'].map((lv) => <option key={lv} value={lv}>{lv}</option>)}
            </select>
            <input className="input" placeholder="Category (e.g. IELTS Section 1)" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} />
            <input className="input" placeholder="Duration (e.g. 1.5 min)" value={form.duration_label} onChange={(e) => setForm({ ...form, duration_label: e.target.value })} />
          </div>

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.3rem' }}>
              <label style={{ fontSize: '0.84rem', fontWeight: 600 }}>Transcript Text</label>
              {form.transcript.trim() && (
                <button type="button" className="btn btn-outline btn-sm" onClick={() => handleCopyText(form.transcript, -1)}>
                  {copiedId === -1 ? <Check size={13} /> : <Copy size={13} />} Copy Text
                </button>
              )}
            </div>
            <textarea className="input" rows={4} placeholder="Paste the listening script here..." value={form.transcript} onChange={(e) => setForm({ ...form, transcript: e.target.value })} required style={{ width: '100%' }} />
          </div>

          <div style={{ padding: '0.85rem', borderRadius: '0.75rem', background: 'var(--surface-2, #f8fafc)', border: '1px solid var(--border, #e2e8f0)', display: 'grid', gap: '0.55rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
              <label className="btn btn-outline btn-sm" style={{ cursor: uploading ? 'wait' : 'pointer' }}>
                <Upload size={14} /> {uploading ? 'Uploading...' : 'Upload Audio (MP3/M4A/OGG, max 8MB)'}
                <input type="file" accept=".mp3,.m4a,.ogg,.wav,.webm,audio/*" onChange={handleAudioUpload} style={{ display: 'none' }} disabled={uploading} />
              </label>
              <span className="text-muted" style={{ fontSize: '0.78rem' }}>or paste external audio URL below (optional — empty uses free browser voice)</span>
            </div>
            <input className="input" placeholder="Audio URL (auto-filled after upload, e.g. /uploads/listening/...)" value={form.audio_url} onChange={(e) => setForm({ ...form, audio_url: e.target.value })} />
            {form.audio_url && (
              <audio controls src={form.audio_url} style={{ width: '100%', maxHeight: 40 }} />
            )}
          </div>

          <div style={{ display: 'grid', gap: '0.6rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <strong style={{ fontSize: '0.9rem' }}>Questions</strong>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => setQuestions((prev) => [...prev, { type: 'mcq', question: '', options: ['', '', '', ''], answer: '' }])}
              >
                <Plus size={14} /> Add Question
              </button>
            </div>
            {questions.map((q, idx) => (
              <div key={idx} style={{ padding: '0.75rem', borderRadius: '0.65rem', border: '1px solid var(--border, #e2e8f0)', display: 'grid', gap: '0.5rem' }}>
                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
                  <select className="input" value={q.type} onChange={(e) => updateQuestion(idx, { type: e.target.value })} style={{ width: 120 }}>
                    <option value="mcq">MCQ</option>
                    <option value="gap">Gap Fill</option>
                  </select>
                  <input className="input" placeholder={`Question ${idx + 1}`} value={q.question} onChange={(e) => updateQuestion(idx, { question: e.target.value })} style={{ flex: 1, minWidth: 200 }} />
                  {questions.length > 1 && (
                    <button type="button" className="btn btn-outline btn-sm" onClick={() => setQuestions((prev) => prev.filter((_, i) => i !== idx))}>
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
                {q.type === 'mcq' && (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '0.4rem' }}>
                    {(q.options || ['', '', '', '']).map((opt, oIdx) => (
                      <input key={oIdx} className="input" placeholder={`Option ${oIdx + 1}`} value={opt} onChange={(e) => updateOption(idx, oIdx, e.target.value)} />
                    ))}
                  </div>
                )}
                <input className="input" placeholder="Exact correct answer" value={q.answer} onChange={(e) => updateQuestion(idx, { answer: e.target.value })} />
              </div>
            ))}
          </div>

          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving...' : 'Publish Listening Lesson'}
          </button>
        </form>
      </div>

      <div className="card" style={{ padding: '1.25rem' }}>
        <h3 style={{ marginBottom: '0.75rem' }}>Existing Listening Lessons</h3>
        {loading ? (
          <div className="text-muted">Loading...</div>
        ) : lessons.length === 0 ? (
          <div className="text-muted">No lessons yet.</div>
        ) : (
          <div style={{ display: 'grid', gap: '0.65rem' }}>
            {lessons.map((l) => (
              <div key={l.id} style={{ padding: '0.8rem', borderRadius: '0.7rem', border: '1px solid var(--border, #e2e8f0)', display: 'grid', gap: '0.45rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                  <div>
                    <span className="badge badge-primary" style={{ marginRight: 6 }}>{l.level}</span>
                    <strong>{l.title}</strong>
                    {l.audio_url && <span className="badge" style={{ marginLeft: 6, background: '#dcfce7', color: '#166534' }}>MP3 Uploaded</span>}
                  </div>
                  <div style={{ display: 'flex', gap: '0.4rem' }}>
                    <button type="button" className="btn btn-outline btn-sm" onClick={() => handleCopyText(l.transcript, l.id)}>
                      {copiedId === l.id ? <Check size={13} /> : <Copy size={13} />} Copy Script
                    </button>
                    <button type="button" className="btn btn-outline btn-sm" onClick={() => handleDelete(l.id)}>
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
                {l.audio_url && <audio controls src={l.audio_url} style={{ width: '100%', maxHeight: 36 }} />}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
