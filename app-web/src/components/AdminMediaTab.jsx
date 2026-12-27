import React, { useEffect, useState, useCallback } from 'react';
import {
  Plus,
  Upload,
  Trash2,
  Edit3,
  Copy,
  ListMusic,
  Settings,
  Film,
  Headphones,
  FileText,
  X,
  Flag,
  Users,
  ShieldAlert,
  EyeOff,
  CheckCircle2,
  Search,
  Play,
} from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { LoadingState } from './UI';
import { VerifiedBadge } from './VerifiedBadge';

const LEVELS = ['All Levels', 'A2', 'B1', 'B2', 'C1', 'IELTS 7.0+', 'IELTS 8.0+', 'IELTS 8.5+'];

export function AdminMediaTab() {
  const { user } = useAuth();
  const role = String(user?.role || '');
  const isOwner = role === 'super_admin';
  const isAdmin = role === 'admin' || isOwner;
  const isMod = role === 'moderator' || isAdmin;
  const { addToast } = useToast();

  const [subTab, setSubTab] = useState('library'); // library | reports | creators | playlists | settings
  const [loading, setLoading] = useState(true);

  const [items, setItems] = useState([]);
  const [playlists, setPlaylists] = useState([]);
  const [pendingReports, setPendingReports] = useState(0);
  const [libSearch, setLibSearch] = useState('');
  const [libType, setLibType] = useState('');

  // Reports
  const [reports, setReports] = useState([]);
  const [reportFilter, setReportFilter] = useState('pending');

  // Creators & Permissions
  const [creators, setCreators] = useState([]);
  const [creatorQuery, setCreatorQuery] = useState('');
  const [editingNoteId, setEditingNoteId] = useState(null);
  const [noteDraft, setNoteDraft] = useState('');

  // Upload/Edit modal
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [form, setForm] = useState({
    title: '',
    description: '',
    media_type: 'podcast',
    media_url: '',
    poster_url: '',
    level: 'All Levels',
    playlist_id: '',
    playlist_order: 0,
    status: 'published',
  });

  // Owner Settings
  const [settings, setSettings] = useState({
    worker_url: 'https://media.uzarticle.online',
    upload_secret: '',
    has_upload_secret: false,
    upload_secret_preview: '',
    teacher_can_publish: true,
  });
  const [testing, setTesting] = useState(false);

  const loadLibrary = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest('/admin/media');
      setItems(res?.items || []);
      setPlaylists(res?.playlists || []);
      setPendingReports(Number(res?.pending_reports || 0));
      if (isOwner) {
        const s = await apiRequest('/admin/media/settings');
        if (s) {
          setSettings((prev) => ({
            ...prev,
            worker_url: s.worker_url || prev.worker_url,
            has_upload_secret: Boolean(s.has_upload_secret),
            upload_secret_preview: s.upload_secret_preview || '',
            teacher_can_publish: Boolean(s.teacher_can_publish),
          }));
        }
      }
    } catch (err) {
      addToast(err?.message || 'Could not load media library.', 'error');
    } finally {
      setLoading(false);
    }
  }, [isOwner, addToast]);

  const loadReports = useCallback(async () => {
    if (!isMod) return;
    try {
      const res = await apiRequest(`/admin/media/reports?status=${encodeURIComponent(reportFilter)}`);
      setReports(res?.reports || []);
      setPendingReports(Number(res?.pending_count || 0));
    } catch (err) {
      addToast(err?.message || 'Could not load reports.', 'error');
    }
  }, [isMod, reportFilter, addToast]);

  const loadCreators = useCallback(async () => {
    if (!isAdmin) return;
    try {
      const res = await apiRequest(`/admin/media/creators?q=${encodeURIComponent(creatorQuery.trim())}`);
      setCreators(res?.creators || []);
    } catch (err) {
      addToast(err?.message || 'Could not load creators.', 'error');
    }
  }, [isAdmin, creatorQuery, addToast]);

  useEffect(() => { loadLibrary(); }, [loadLibrary]);
  useEffect(() => { if (subTab === 'reports') loadReports(); }, [subTab, loadReports]);
  useEffect(() => { if (subTab === 'creators') loadCreators(); }, [subTab, loadCreators]);

  const openNew = () => {
    setEditingId(null);
    setForm({
      title: '',
      description: '',
      media_type: 'podcast',
      media_url: '',
      poster_url: '',
      level: 'All Levels',
      playlist_id: '',
      playlist_order: 0,
      status: 'published',
    });
    setShowModal(true);
  };

  const openEdit = (item) => {
    setEditingId(item.id);
    setForm({
      title: item.title || '',
      description: item.description || '',
      media_type: item.media_type === 'audio' ? 'podcast' : (item.media_type || 'podcast'),
      media_url: item.media_url || '',
      poster_url: item.poster_url || '',
      level: item.level || 'All Levels',
      playlist_id: item.playlist_id ? String(item.playlist_id) : '',
      playlist_order: Number(item.playlist_order || 0),
      status: item.status || 'published',
    });
    setShowModal(true);
  };

  const handleFileUpload = async (file, isPoster = false) => {
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('folder', isPoster ? 'posters' : form.media_type === 'pdf' ? 'docs' : form.media_type === 'video' ? 'video' : 'podcast');
      const data = await apiRequest('/admin/media/upload', {
        method: 'POST',
        body: fd,
      });
      const uploadedUrl = data?.url || '';
      if (!uploadedUrl) {
        throw new Error('Upload completed, but no file URL was returned.');
      }
      if (isPoster) {
        setForm((f) => ({ ...f, poster_url: uploadedUrl }));
        addToast('Cover uploaded.', 'success');
      } else {
        setForm((f) => ({ ...f, media_url: uploadedUrl }));
        addToast('File uploaded to R2.', 'success');
      }
    } catch (err) {
      addToast(err?.message || 'Upload failed.', 'error');
    } finally {
      setUploading(false);
    }
  };

  const saveMedia = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = { ...form, playlist_id: form.playlist_id ? Number(form.playlist_id) : null };
      if (editingId) {
        await apiRequest(`/admin/media/${editingId}`, { method: 'PATCH', body: payload });
        addToast('Media updated.', 'success');
      } else {
        await apiRequest('/admin/media', { method: 'POST', body: payload });
        addToast('Media published.', 'success');
      }
      setShowModal(false);
      await loadLibrary();
    } catch (err) {
      addToast(err?.message || 'Failed to save media.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const deleteMedia = async (id) => {
    if (!window.confirm('Delete this media item permanently?')) return;
    try {
      await apiRequest(`/admin/media/${id}`, { method: 'DELETE' });
      addToast('Deleted.', 'success');
      await loadLibrary();
    } catch (err) {
      addToast(err?.message || 'Delete failed.', 'error');
    }
  };

  const togglePublish = async (item) => {
    const next = item.status === 'published' ? 'draft' : 'published';
    try {
      await apiRequest(`/admin/media/${item.id}`, { method: 'PATCH', body: { status: next } });
      addToast(next === 'published' ? 'Published.' : 'Hidden as draft.', 'success');
      await loadLibrary();
    } catch (err) {
      addToast(err?.message || 'Update failed.', 'error');
    }
  };

  const deletePlaylist = async (id) => {
    if (!window.confirm('Remove this playlist? Its lessons will stay intact.')) return;
    try {
      await apiRequest(`/admin/media/playlists/${id}`, { method: 'DELETE' });
      addToast('Playlist removed.', 'success');
      await loadLibrary();
    } catch (err) {
      addToast(err?.message || 'Failed.', 'error');
    }
  };

  const resolveReport = async (reportId, action) => {
    try {
      await apiRequest(`/admin/media/reports/${reportId}/resolve`, { method: 'POST', body: { action } });
      addToast('Report updated.', 'success');
      await loadReports();
      if (action !== 'dismiss') await loadLibrary();
    } catch (err) {
      addToast(err?.message || 'Action failed.', 'error');
    }
  };

  const updatePerm = async (userId, patch) => {
    try {
      await apiRequest(`/admin/media/creators/${userId}/permissions`, { method: 'PATCH', body: patch });
      addToast('Permissions updated.', 'success');
      await loadCreators();
    } catch (err) {
      addToast(err?.message || 'Failed to update permissions.', 'error');
    }
  };

  const saveSettings = async (e) => {
    e.preventDefault();
    try {
      const res = await apiRequest('/admin/media/settings', { method: 'POST', body: settings });
      setSettings((prev) => ({
        ...prev,
        upload_secret: '',
        worker_url: res?.worker_url || prev.worker_url,
        has_upload_secret: Boolean(res?.has_upload_secret),
        upload_secret_preview: res?.upload_secret_preview || '',
        teacher_can_publish: Boolean(res?.teacher_can_publish),
      }));
      addToast('Settings saved.', 'success');
    } catch (err) {
      addToast(err?.message || 'Failed to save settings.', 'error');
    }
  };

  const testWorker = async () => {
    setTesting(true);
    try {
      const res = await apiRequest('/admin/media/test-connection', { method: 'POST' });
      addToast(res?.has_upload_secret ? 'Worker connected & secret ready!' : 'Worker reachable (set secret to upload).', 'success');
    } catch (err) {
      addToast(err?.message || 'Connection test failed.', 'error');
    } finally {
      setTesting(false);
    }
  };

  const filteredItems = items.filter((it) => {
    if (libType && (libType === 'podcast' ? !['podcast', 'audio'].includes(it.media_type) : it.media_type !== libType)) return false;
    if (libSearch.trim()) {
      const q = libSearch.trim().toLowerCase();
      return String(it.title || '').toLowerCase().includes(q)
        || String(it.author_username || '').toLowerCase().includes(q)
        || String(it.author_name || '').toLowerCase().includes(q);
    }
    return true;
  });

  if (loading) return <LoadingState message="Loading Media Studio..." />;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      {/* Clean Header Bar */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {[
            { key: 'library', label: `Library (${items.length})`, icon: Film, show: true },
            { key: 'reports', label: 'Reports', icon: Flag, badge: pendingReports, show: isMod },
            { key: 'creators', label: 'Creators & Rules', icon: Users, show: isAdmin },
            { key: 'playlists', label: `Playlists (${playlists.length})`, icon: ListMusic, show: isMod },
            { key: 'settings', label: 'Settings', icon: Settings, show: isOwner },
          ].filter((t) => t.show).map((t) => {
            const Icon = t.icon;
            const active = subTab === t.key;
            return (
              <button
                key={t.key}
                type="button"
                className={`btn ${active ? 'btn-primary' : 'btn-outline'}`}
                onClick={() => setSubTab(t.key)}
                style={{ padding: '0.42rem 0.85rem', fontSize: '0.82rem', display: 'inline-flex', alignItems: 'center', gap: 6 }}
              >
                <Icon size={14} />
                {t.label}
                {t.badge > 0 && (
                  <span style={{ background: '#EF4444', color: '#fff', borderRadius: 999, fontSize: 10, fontWeight: 800, padding: '1px 6px' }}>
                    {t.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <button type="button" className="btn btn-primary" onClick={openNew} style={{ padding: '0.45rem 0.95rem', fontSize: '0.84rem' }}>
          <Plus size={15} /> Upload Media
        </button>
      </div>

      {/* 1. LIBRARY */}
      {subTab === 'library' && (
        <div className="card" style={{ padding: '1rem', borderRadius: 14 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 12, alignItems: 'center' }}>
            <div style={{ position: 'relative', flex: '1 1 220px', maxWidth: 320 }}>
              <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', opacity: 0.6 }} />
              <input
                className="input"
                placeholder="Search title or @creator..."
                value={libSearch}
                onChange={(e) => setLibSearch(e.target.value)}
                style={{ width: '100%', paddingLeft: 32, paddingTop: '0.38rem', paddingBottom: '0.38rem', fontSize: '0.83rem' }}
              />
            </div>
            <select className="input" value={libType} onChange={(e) => setLibType(e.target.value)} style={{ width: 130, padding: '0.38rem 0.55rem', fontSize: '0.83rem' }}>
              <option value="">All Types</option>
              <option value="video">Videos</option>
              <option value="podcast">Podcasts</option>
              <option value="pdf">PDFs</option>
            </select>
          </div>

          {filteredItems.length === 0 ? (
            <div className="text-muted" style={{ textAlign: 'center', padding: '2rem 0', fontSize: '0.88rem' }}>No media items match.</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {filteredItems.map((it) => (
                <div
                  key={it.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                    padding: '0.65rem 0.85rem',
                    borderRadius: 10,
                    background: 'rgba(255,255,255,0.03)',
                    border: '1px solid rgba(255,255,255,0.06)',
                    flexWrap: 'wrap',
                  }}
                >
                  <div style={{ minWidth: 200, flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
                      <span style={{ fontWeight: 700, fontSize: '0.9rem' }}>{it.title}</span>
                      <span style={{ fontSize: 10, fontWeight: 800, padding: '2px 6px', borderRadius: 6, background: it.status === 'published' ? 'rgba(16,185,129,0.16)' : 'rgba(245,158,11,0.16)', color: it.status === 'published' ? '#6EE7B7' : '#FCD34D' }}>
                        {it.status === 'published' ? 'PUBLISHED' : 'DRAFT'}
                      </span>
                    </div>
                    <div className="text-muted" style={{ fontSize: '0.76rem', display: 'flex', gap: 8, marginTop: 2, flexWrap: 'wrap' }}>
                      <span>{String(it.media_type).toUpperCase()}</span>
                      <span>· {it.author_username ? `@${it.author_username}` : it.author_name}</span>
                      <span>· <Play size={10} style={{ verticalAlign: 'middle' }} /> {it.views_count || 0}</span>
                      {it.playlist_title && <span style={{ color: '#7dd3fc' }}>· {it.playlist_title}</span>}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 5 }}>
                    <button type="button" className="btn btn-outline" style={{ padding: '0.32rem 0.5rem' }} title="Copy link" onClick={() => { navigator.clipboard.writeText(`${window.location.origin}/media/${it.id}`); addToast('Link copied!', 'success'); }}>
                      <Copy size={13} />
                    </button>
                    <button type="button" className="btn btn-outline" style={{ padding: '0.32rem 0.5rem' }} title={it.status === 'published' ? 'Hide (Draft)' : 'Publish'} onClick={() => togglePublish(it)}>
                      {it.status === 'published' ? <EyeOff size={13} /> : <CheckCircle2 size={13} color="#6EE7B7" />}
                    </button>
                    <button type="button" className="btn btn-outline" style={{ padding: '0.32rem 0.5rem' }} title="Edit" onClick={() => openEdit(it)}>
                      <Edit3 size={13} />
                    </button>
                    <button type="button" className="btn btn-outline" style={{ padding: '0.32rem 0.5rem', color: '#F87171' }} title="Delete" onClick={() => deleteMedia(it.id)}>
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 2. REPORTS */}
      {subTab === 'reports' && isMod && (
        <div className="card" style={{ padding: '1rem', borderRadius: 14 }}>
          <div style={{ display: 'flex', gap: 6, marginBottom: 12 }}>
            {['pending', 'resolved', 'dismissed'].map((st) => (
              <button
                key={st}
                type="button"
                className={`btn ${reportFilter === st ? 'btn-primary' : 'btn-outline'}`}
                onClick={() => setReportFilter(st)}
                style={{ padding: '0.34rem 0.78rem', fontSize: '0.8rem', textTransform: 'capitalize' }}
              >
                {st}
              </button>
            ))}
          </div>
          {reports.length === 0 ? (
            <div className="text-muted" style={{ textAlign: 'center', padding: '2rem 0', fontSize: '0.88rem' }}>No {reportFilter} reports.</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {reports.map((r) => (
                <div key={r.id} style={{ padding: '0.8rem', borderRadius: 10, background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10, flexWrap: 'wrap' }}>
                    <div style={{ flex: 1, minWidth: 220 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', fontSize: '0.86rem' }}>
                        <span style={{ fontSize: 10, fontWeight: 800, padding: '2px 6px', borderRadius: 6, background: 'rgba(239,68,68,0.18)', color: '#FCA5A5' }}>
                          {r.target_type.toUpperCase()}
                        </span>
                        <strong>{r.reason}</strong>
                        <span className="text-muted" style={{ fontSize: '0.76rem' }}>
                          by @{r.reporter_username || r.reporter_name}
                        </span>
                      </div>
                      <div style={{ fontSize: '0.84rem', marginTop: 4 }}>
                        {r.target_type === 'comment'
                          ? <span>Comment: &ldquo;{r.comment_body || '(deleted)'}&rdquo;</span>
                          : <span>Media: <strong>{r.media_title || `#${r.target_id}`}</strong></span>}
                      </div>
                      {r.note && <div className="text-muted" style={{ fontSize: '0.78rem', marginTop: 2 }}>Note: {r.note}</div>}
                    </div>
                    {r.status === 'pending' && (
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        <button type="button" className="btn btn-outline" style={{ padding: '0.32rem 0.65rem', fontSize: '0.76rem' }} onClick={() => resolveReport(r.id, 'dismiss')}>
                          Dismiss
                        </button>
                        {r.target_type === 'media' && (
                          <button type="button" className="btn btn-outline" style={{ padding: '0.32rem 0.65rem', fontSize: '0.76rem', color: '#FCD34D' }} onClick={() => resolveReport(r.id, 'unpublish')}>
                            Hide
                          </button>
                        )}
                        <button type="button" className="btn btn-outline" style={{ padding: '0.32rem 0.65rem', fontSize: '0.76rem', color: '#F87171' }} onClick={() => resolveReport(r.id, 'delete_target')}>
                          Delete
                        </button>
                        {isAdmin && Number(r.target_owner_id) > 0 && (
                          <button
                            type="button"
                            className="btn btn-outline"
                            style={{ padding: '0.32rem 0.65rem', fontSize: '0.76rem', color: '#FCA5A5' }}
                            onClick={() => {
                              setSubTab('creators');
                              setCreatorQuery(r.target_owner_username || '');
                            }}
                          >
                            <ShieldAlert size={12} /> Restrict User
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 3. CREATORS & FULL PERMISSIONS */}
      {subTab === 'creators' && isAdmin && (
        <div className="card" style={{ padding: '1rem', borderRadius: 14 }}>
          <div style={{ position: 'relative', maxWidth: 340, marginBottom: 12 }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', opacity: 0.6 }} />
            <input
              className="input"
              placeholder="Search user or teacher by name / @username..."
              value={creatorQuery}
              onChange={(e) => setCreatorQuery(e.target.value)}
              style={{ width: '100%', paddingLeft: 32, paddingTop: '0.4rem', paddingBottom: '0.4rem', fontSize: '0.84rem' }}
            />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {creators.map((c) => {
              const isOwnerRow = c.role === 'super_admin';
              return (
                <div key={c.id} style={{ padding: '0.75rem 0.85rem', borderRadius: 10, background: 'rgba(255,255,255,0.03)', border: c.is_suspended ? '1px solid rgba(239,68,68,0.45)' : '1px solid rgba(255,255,255,0.07)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
                    <div style={{ minWidth: 200 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, fontSize: '0.9rem' }}>
                        {c.display_name || c.username}
                        {Boolean(Number(c.is_verified)) && <VerifiedBadge size={13} />}
                        <span style={{ fontSize: 10, fontWeight: 700, padding: '1px 6px', borderRadius: 999, background: 'rgba(56,189,248,0.14)', color: '#7dd3fc', textTransform: 'uppercase' }}>
                          {c.role}
                        </span>
                        {c.is_suspended && (
                          <span style={{ fontSize: 10, fontWeight: 800, padding: '1px 6px', borderRadius: 999, background: 'rgba(239,68,68,0.2)', color: '#FCA5A5' }}>
                            SUSPENDED
                          </span>
                        )}
                      </div>
                      <div className="text-muted" style={{ fontSize: '0.75rem', marginTop: 2 }}>
                        @{c.username} · {c.media_count} media · {c.playlist_count} playlists · {c.comment_count} comments
                        {Number(c.pending_reports) > 0 && <span style={{ color: '#F87171', fontWeight: 700 }}> · {c.pending_reports} report(s)</span>}
                      </div>
                    </div>

                    {!isOwnerRow && (
                      <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap', fontSize: '0.78rem' }}>
                        <label style={{ display: 'inline-flex', alignItems: 'center', gap: 5, cursor: 'pointer' }}>
                          <input type="checkbox" checked={Boolean(c.can_upload)} onChange={(e) => updatePerm(c.id, { can_upload: e.target.checked })} />
                          Upload
                        </label>
                        <label style={{ display: 'inline-flex', alignItems: 'center', gap: 5, cursor: 'pointer' }}>
                          <input type="checkbox" checked={Boolean(c.can_create_playlists)} onChange={(e) => updatePerm(c.id, { can_create_playlists: e.target.checked })} />
                          Playlists
                        </label>
                        <label style={{ display: 'inline-flex', alignItems: 'center', gap: 5, cursor: 'pointer' }}>
                          <input type="checkbox" checked={Boolean(c.can_comment)} onChange={(e) => updatePerm(c.id, { can_comment: e.target.checked })} />
                          Comments
                        </label>
                        <label style={{ display: 'inline-flex', alignItems: 'center', gap: 5, cursor: 'pointer', color: '#FCA5A5', fontWeight: 700 }}>
                          <input type="checkbox" checked={Boolean(c.is_suspended)} onChange={(e) => updatePerm(c.id, { is_suspended: e.target.checked })} />
                          Suspend
                        </label>
                        <button
                          type="button"
                          className="btn btn-outline"
                          style={{ padding: '0.24rem 0.55rem', fontSize: '0.74rem' }}
                          onClick={() => { setEditingNoteId(editingNoteId === c.id ? null : c.id); setNoteDraft(c.restriction_note || ''); }}
                        >
                          Note
                        </button>
                      </div>
                    )}
                  </div>

                  {editingNoteId === c.id && (
                    <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
                      <input
                        className="input"
                        placeholder="Optional restriction reason shown to user..."
                        value={noteDraft}
                        onChange={(e) => setNoteDraft(e.target.value)}
                        style={{ flex: 1, padding: '0.35rem 0.65rem', fontSize: '0.8rem' }}
                      />
                      <button
                        type="button"
                        className="btn btn-primary"
                        style={{ padding: '0.35rem 0.75rem', fontSize: '0.78rem' }}
                        onClick={() => { updatePerm(c.id, { restriction_note: noteDraft }); setEditingNoteId(null); }}
                      >
                        Save
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 4. PLAYLISTS (MODERATION VIEW — creators manage their own!) */}
      {subTab === 'playlists' && isMod && (
        <div className="card" style={{ padding: '1rem', borderRadius: 14 }}>
          <div className="text-muted" style={{ fontSize: '0.8rem', marginBottom: 10 }}>
            Creators create and manage their own playlists from <strong>/media → My Playlists</strong> or their profile. Admins can remove violating playlists here.
          </div>
          {playlists.length === 0 ? (
            <div className="text-muted" style={{ textAlign: 'center', padding: '1.5rem 0', fontSize: '0.86rem' }}>No playlists created yet.</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {playlists.map((pl) => (
                <div key={pl.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.65rem 0.85rem', borderRadius: 10, background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)' }}>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>{pl.title}</div>
                    <div className="text-muted" style={{ fontSize: '0.76rem' }}>
                      {pl.author_username ? `@${pl.author_username}` : pl.author_name} · {pl.level} · {pl.item_count} item(s)
                    </div>
                  </div>
                  <button type="button" className="btn btn-outline" style={{ padding: '0.32rem 0.55rem', color: '#F87171' }} onClick={() => deletePlaylist(pl.id)} title="Remove playlist">
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 5. SETTINGS (OWNER ONLY — COMPACT 2-CARD LAYOUT) */}
      {subTab === 'settings' && isOwner && (
        <form onSubmit={saveSettings} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: '1rem' }}>
          <div className="card" style={{ padding: '1rem', borderRadius: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <h4 style={{ margin: 0, fontSize: '0.95rem', fontWeight: 800 }}>Cloudflare R2 Connection</h4>
            <div>
              <label className="text-muted" style={{ fontSize: '0.78rem', display: 'block', marginBottom: 4 }}>Worker Base URL</label>
              <input className="input" value={settings.worker_url} onChange={(e) => setSettings((s) => ({ ...s, worker_url: e.target.value }))} />
            </div>
            <div>
              <label className="text-muted" style={{ fontSize: '0.78rem', display: 'block', marginBottom: 4 }}>
                Upload Secret {settings.has_upload_secret ? `(saved: ${settings.upload_secret_preview})` : '(not set)'}
              </label>
              <input
                className="input"
                type="password"
                placeholder="Paste MEDIA_UPLOAD_SECRET to update"
                value={settings.upload_secret}
                onChange={(e) => setSettings((s) => ({ ...s, upload_secret: e.target.value }))}
              />
            </div>
            <div style={{ display: 'flex', gap: 8, marginTop: 'auto' }}>
              <button type="button" className="btn btn-outline" onClick={testWorker} disabled={testing} style={{ fontSize: '0.82rem' }}>
                {testing ? 'Testing...' : 'Test Connection'}
              </button>
              <button type="submit" className="btn btn-primary" style={{ fontSize: '0.82rem' }}>Save</button>
            </div>
          </div>

          <div className="card" style={{ padding: '1rem', borderRadius: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <h4 style={{ margin: 0, fontSize: '0.95rem', fontWeight: 800 }}>Default Publishing Rules</h4>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.86rem', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={settings.teacher_can_publish}
                onChange={(e) => setSettings((s) => ({ ...s, teacher_can_publish: e.target.checked }))}
              />
              Teachers can publish immediately (otherwise saved as Draft)
            </label>
            <p className="text-muted" style={{ margin: 0, fontSize: '0.8rem', lineHeight: 1.45 }}>
              Individual restrictions (Upload, Playlists, Comments, Suspend) are managed cleanly in the <strong>Creators &amp; Rules</strong> tab.
            </p>
            <div style={{ marginTop: 'auto' }}>
              <button type="submit" className="btn btn-primary" style={{ fontSize: '0.82rem' }}>Save Rules</button>
            </div>
          </div>
        </form>
      )}

      {/* Upload / Edit Modal (Clean — NO duration or manual limit fields!) */}
      {showModal && (
        <div
          style={{ position: 'fixed', inset: 0, zIndex: 90, background: 'rgba(2,8,20,0.78)', backdropFilter: 'blur(6px)', display: 'grid', placeItems: 'center', padding: '1rem' }}
          onClick={() => setShowModal(false)}
        >
          <div className="card" style={{ width: '100%', maxWidth: 560, maxHeight: '90vh', overflowY: 'auto', padding: '1.25rem', borderRadius: 18 }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h3 style={{ margin: 0, fontSize: '1.08rem', fontWeight: 800 }}>{editingId ? 'Edit Media' : 'Upload New Media'}</h3>
              <button type="button" className="btn btn-outline" style={{ padding: '0.3rem 0.5rem' }} onClick={() => setShowModal(false)}><X size={15} /></button>
            </div>

            <form onSubmit={saveMedia} style={{ display: 'grid', gap: 10 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 140px', gap: 8 }}>
                <input className="input" placeholder="Title" required value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} />
                <select className="input" value={form.media_type} onChange={(e) => setForm((f) => ({ ...f, media_type: e.target.value }))}>
                  <option value="podcast">Podcast</option>
                  <option value="video">Video</option>
                  <option value="pdf">PDF</option>
                </select>
              </div>

              {/* Drag & drop upload */}
              <div
                onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                onDragLeave={() => setDragOver(false)}
                onDrop={(e) => { e.preventDefault(); setDragOver(false); handleFileUpload(e.dataTransfer.files?.[0], false); }}
                style={{
                  border: `1.5px dashed ${dragOver ? '#38BDF8' : 'rgba(255,255,255,0.2)'}`,
                  borderRadius: 12,
                  padding: '0.85rem',
                  textAlign: 'center',
                  background: dragOver ? 'rgba(56,189,248,0.08)' : 'rgba(255,255,255,0.02)',
                }}
              >
                <Upload size={18} style={{ color: '#38BDF8', marginBottom: 4 }} />
                <div style={{ fontSize: '0.82rem', marginBottom: 6 }}>
                  {uploading ? 'Uploading...' : 'Drop file here or choose to upload (R2 proxy)'}
                </div>
                <input type="file" onChange={(e) => handleFileUpload(e.target.files?.[0], false)} style={{ fontSize: '0.78rem' }} />
              </div>

              <input className="input" placeholder="Or paste https:// media / YouTube URL" required value={form.media_url} onChange={(e) => setForm((f) => ({ ...f, media_url: e.target.value }))} />

              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <input className="input" style={{ flex: 1 }} placeholder="Poster / cover URL (optional)" value={form.poster_url} onChange={(e) => setForm((f) => ({ ...f, poster_url: e.target.value }))} />
                <label className="btn btn-outline" style={{ fontSize: '0.78rem', padding: '0.45rem 0.7rem', cursor: 'pointer', whiteSpace: 'nowrap' }}>
                  Cover <input type="file" accept="image/*" hidden onChange={(e) => handleFileUpload(e.target.files?.[0], true)} />
                </label>
              </div>

              <textarea className="input" rows={3} placeholder="Description / transcript notes (optional)" value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} />

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 120px', gap: 8 }}>
                <select className="input" value={form.level} onChange={(e) => setForm((f) => ({ ...f, level: e.target.value }))}>
                  {LEVELS.map((l) => <option key={l} value={l}>{l}</option>)}
                </select>
                <select className="input" value={form.playlist_id} onChange={(e) => setForm((f) => ({ ...f, playlist_id: e.target.value }))}>
                  <option value="">No playlist</option>
                  {playlists.map((pl) => <option key={pl.id} value={String(pl.id)}>{pl.title}</option>)}
                </select>
                <select className="input" value={form.status} onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}>
                  <option value="published">Published</option>
                  <option value="draft">Draft</option>
                </select>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 6 }}>
                <button type="button" className="btn btn-outline" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving || uploading}>
                  {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Publish'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
