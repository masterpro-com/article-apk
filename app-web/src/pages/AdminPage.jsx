import React, { useEffect, useState, useCallback } from 'react';
import { ShieldCheck, Cpu, Users, FileText, Headphones, Settings, Play, Trash2, Plus, Upload, GraduationCap, Megaphone, Disc3, Wallet, KeyRound } from 'lucide-react';
import { TelegramEditor } from '../components/TelegramEditor';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { AdminListeningTab } from '../components/AdminListeningTab';
import { AdminOAuthTab } from '../components/AdminOAuthTab';
import { AdminSpeakingApiTab } from '../components/AdminSpeakingApiTab';
import { AdminMediaTab } from '../components/AdminMediaTab';
import { AdminAdsTab } from '../components/AdminAdsTab';
import { Mic } from 'lucide-react';
import { useToast } from '../context/ToastContext';
import { VerifiedBadge } from '../components/VerifiedBadge';
import { LoadingState } from '../components/UI';

export function AdminPage() {
  const { user, refreshUser } = useAuth();
  const isOwner = user?.role === 'super_admin';
  const isAdmin = ['admin', 'super_admin'].includes(user?.role);
  const { addToast } = useToast();

  const [tab, setTab] = useState(isAdmin ? 'overview' : 'content');
  const [overview, setOverview] = useState(null);
  const [articles, setArticles] = useState([]);
  const [categories, setCategories] = useState([]);
  const [pdfs, setPdfs] = useState([]);
  const [users, setUsers] = useState([]);
  const [apps, setApps] = useState([]);
  const [userSearch, setUserSearch] = useState('');
  const [broadcast, setBroadcast] = useState({ title: '', body: '', image_url: '', file_url: '', file_name: '', target_role: 'all' });
  const [sendingBc, setSendingBc] = useState(false);
  const [aiData, setAiData] = useState({ providers: [], logs: [] });
  const [settingsData, setSettingsData] = useState({ settings: {}, audit_logs: [] });

  const [newArticle, setNewArticle] = useState({ title: '', summary: '', content: '', category_id: 1, difficulty: 'B2', reading_time_min: 5, status: 'published', pdf_url: '' });
  const [newPdf, setNewPdf] = useState({ title: '', description: '', category: 'IELTS', difficulty: 'B2', file_url: '', file_size_kb: 0 });
  const [newAdmin, setNewAdmin] = useState({ display_name: '', username: '', email: '', password: '', role: 'admin' });
  const [editingAi, setEditingAi] = useState(null);
  const [wheels, setWheels] = useState([]);
  const [walletAdmin, setWalletAdmin] = useState({ orders: [], promos: [], settings: {} });
  const [adjustForm, setAdjustForm] = useState({ username: '', currency: 'coins', amount: 50, note: 'Bonus' });
  const [promoForm, setPromoForm] = useState({ code: '', currency: 'coins', amount: 30, max_uses: 50 });
  const [editingWheelId, setEditingWheelId] = useState(null);
  const [wheelForm, setWheelForm] = useState({
    title: '',
    topic: 'IELTS Speaking',
    description: '',
    xp_per_spin: 15,
    items: [
      { prompt_text: '', hint_text: '' },
      { prompt_text: '', hint_text: '' },
    ],
  });
  const [loading, setLoading] = useState(true);

  const loadTab = useCallback(async () => {
    setLoading(true);
    try {
      if (tab === 'overview') {
        const res = await apiRequest('/admin/overview');
        setOverview(res.metrics);
      } else if (tab === 'content') {
        const [aRes, cRes, pRes] = await Promise.all([
          apiRequest('/admin/articles'),
          apiRequest('/reading/categories'),
          apiRequest('/admin/pdfs'),
        ]);
        setArticles(aRes.articles || []);
        setCategories(cRes.categories || []);
        setPdfs(pRes.pdfs || []);
      } else if (tab === 'users' && isAdmin) {
        const res = await apiRequest(`/admin/users?q=${encodeURIComponent(userSearch)}`);
        setUsers(res.users || []);
      } else if (tab === 'teachers' && isAdmin) {
        const res = await apiRequest('/admin/teacher-applications');
        setApps(res.applications || []);
      } else if (tab === 'ai' && isOwner) {
        const res = await apiRequest('/admin/ai-providers');
        setAiData(res);
      } else if (tab === 'wallet' && isAdmin) {
        const res = await apiRequest('/admin/wallet');
        setWalletAdmin(res);
      } else if (tab === 'wheels' && isAdmin) {
        const res = await apiRequest('/admin/wheels');
        setWheels(res.wheels || []);
      } else if (tab === 'settings' && isAdmin) {
        const res = await apiRequest('/admin/settings');
        setSettingsData(res);
      }
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [tab, userSearch, isOwner, isAdmin, addToast]);

  useEffect(() => { loadTab(); }, [loadTab]);

  const handlePdfUpload = async (file, target) => {
    if (!file) return;
    const fd = new FormData();
    fd.append('pdf', file);
    try {
      const res = await apiRequest('/admin/upload-pdf', { method: 'POST', body: fd });
      if (target === 'article') setNewArticle((p) => ({ ...p, pdf_url: res.url }));
      else setNewPdf((p) => ({ ...p, file_url: res.url, file_size_kb: res.size_kb }));
      addToast('PDF uploaded!', 'success');
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const uploadBrandingLogo = async (file, key) => {
    if (!file) return;
    const fd = new FormData();
    fd.append('image', file);
    try {
      const up = await apiRequest('/admin/upload', { method: 'POST', body: fd });
      const updated = { ...settingsData.settings, [key]: up.url };
      setSettingsData({ ...settingsData, settings: updated });
      await apiRequest('/admin/settings', { method: 'PUT', body: { [key]: up.url } });
      refreshUser();
      addToast('Logo updated!', 'success');
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const createArticle = async (e) => {
    e.preventDefault();
    try {
      await apiRequest('/admin/articles', { method: 'POST', body: newArticle });
      addToast('Article published!', 'success');
      setNewArticle({ title: '', summary: '', content: '', category_id: 1, difficulty: 'B2', reading_time_min: 5, status: 'published', pdf_url: '' });
      loadTab();
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const createPdfMaterial = async (e) => {
    e.preventDefault();
    try {
      await apiRequest('/admin/pdfs', { method: 'POST', body: newPdf });
      addToast('PDF material added!', 'success');
      setNewPdf({ title: '', description: '', category: 'IELTS', difficulty: 'B2', file_url: '', file_size_kb: 0 });
      loadTab();
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const createAdminUser = async (e) => {
    e.preventDefault();
    try {
      await apiRequest('/admin/users', { method: 'POST', body: newAdmin });
      addToast('Staff account created!', 'success');
      setNewAdmin({ display_name: '', username: '', email: '', password: '', role: 'admin' });
      loadTab();
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const reviewApp = async (id, decision) => {
    try {
      await apiRequest(`/admin/teacher-applications/${id}/review`, { method: 'POST', body: { decision } });
      addToast(`Application ${decision}!`, 'success');
      loadTab();
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const saveProvider = async (e) => {
    e.preventDefault();
    try {
      if (editingAi.id) await apiRequest(`/admin/ai-providers/${editingAi.id}`, { method: 'PUT', body: editingAi });
      else await apiRequest('/admin/ai-providers', { method: 'POST', body: editingAi });
      addToast('AI provider saved!', 'success');
      setEditingAi(null);
      loadTab();
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const testAi = async () => {
    try {
      const res = await apiRequest('/admin/ai-providers/test', { method: 'POST' });
      addToast(res.ok ? `AI OK (${res.provider}: ${res.model})` : `AI Failed: ${res.error}`, res.ok ? 'success' : 'error');
      loadTab();
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const saveWheel = async (e) => {
    e.preventDefault();
    try {
      if (editingWheelId) {
        await apiRequest(`/admin/wheels/${editingWheelId}`, { method: 'PUT', body: wheelForm });
        addToast('Wheel updated!', 'success');
      } else {
        await apiRequest('/admin/wheels', { method: 'POST', body: wheelForm });
        addToast('New wheel created!', 'success');
      }
      setEditingWheelId(null);
      setWheelForm({
        title: '',
        topic: 'IELTS Speaking',
        description: '',
        xp_per_spin: 15,
        items: [{ prompt_text: '', hint_text: '' }, { prompt_text: '', hint_text: '' }],
      });
      loadTab();
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const deleteWheel = async (id) => {
    try {
      await apiRequest(`/admin/wheels/${id}`, { method: 'DELETE' });
      addToast('Wheel deleted.', 'info');
      loadTab();
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const tabs = [
    ...(isAdmin ? [{ id: 'overview', label: 'Overview', icon: ShieldCheck }] : []),
    { id: 'content', label: 'Content & PDFs', icon: FileText },
    { id: 'listening', label: 'Listening & Audio', icon: Headphones },
    { id: 'media', label: 'Media Studio', icon: Play },
    { id: 'ads', label: 'Ads Manager', icon: Megaphone },
    ...(isAdmin ? [{ id: 'teachers', label: 'Teacher Apps', icon: GraduationCap }] : []),
    ...(isAdmin ? [{ id: 'users', label: 'Users & Roles', icon: Users }] : []),
    ...(isOwner ? [{ id: 'ai', label: 'AI Gateway', icon: Cpu }] : []),
    ...(isOwner ? [{ id: 'broadcast', label: 'Broadcast (@article)', icon: Megaphone }] : []),
    ...(isOwner ? [{ id: 'oauth', label: 'Article OAuth', icon: KeyRound }, { id: 'speaking_api', label: 'Speaking API', icon: Mic }] : []),
    ...(isAdmin ? [{ id: 'wheels', label: 'Spin Wheels', icon: Disc3 }] : []),
    ...(isAdmin ? [{ id: 'wallet', label: 'Wallet & Payments', icon: Wallet }] : []),
    ...(isAdmin ? [{ id: 'settings', label: 'Branding & Settings', icon: Settings }] : []),
  ];

  const [syncingApi, setSyncingApi] = useState(false);
  const handleSyncApi = async () => {
    setSyncingApi(true);
    try {
      const res = await apiRequest('/admin/api-sync/push', { method: 'POST', body: {} });
      const cols = res?.worker?.updated?.join(', ') || 'all';
      addToast(`Synced to api.uzarticle.online (${res?.sent_kb || 0} KB: ${cols})`, 'success');
    } catch (err) {
      addToast(err.message || 'API sync failed', 'error');
    } finally {
      setSyncingApi(false);
    }
  };

  const tabGroups = [
    { key: 'core', label: 'Core', ids: ['overview', 'users', 'teachers'] },
    { key: 'content', label: 'Content', ids: ['content', 'listening', 'media'] },
    { key: 'growth', label: 'Growth & Finance', ids: ['wallet', 'ads', 'wheels', 'broadcast'] },
    { key: 'system', label: 'System', ids: ['ai', 'oauth', 'speaking_api', 'settings'] },
  ]
    .map((g) => ({ ...g, items: g.ids.map((id) => tabs.find((t) => t.id === id)).filter(Boolean) }))
    .filter((g) => g.items.length > 0);

  return (
    <div className="grid" style={{ gap: '1.25rem' }}>
      <div className="card" style={{ display: 'grid', gap: '0.85rem', padding: '1rem 1.15rem' }}>
        <div className="flex items-center justify-between" style={{ flexWrap: 'wrap', gap: '0.6rem' }}>
          <h1 className="flex items-center gap-2" style={{ margin: 0, fontSize: '1.35rem' }}>
            <ShieldCheck size={22} /> {isAdmin ? 'Admin Dashboard' : 'Teacher Content Studio'}
          </h1>
          <div className="flex gap-2" style={{ flexWrap: 'wrap' }}>
            {isOwner && (
              <button className="btn btn-sm btn-primary" disabled={syncingApi} onClick={handleSyncApi}>
                <Cpu size={14} /> {syncingApi ? 'Syncing...' : 'Sync to API'}
              </button>
            )}
            <a href="/studio" className="btn btn-sm btn-outline" style={{ textDecoration: 'none' }}>
              <Play size={14} /> Open Teacher Studio
            </a>
          </div>
        </div>
        <div className="grid" style={{ gap: '0.65rem' }}>
          {tabGroups.map((g) => (
            <div key={g.key} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
              <span className="text-muted" style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', minWidth: '115px' }}>
                {g.label}
              </span>
              <div className="flex gap-2" style={{ flexWrap: 'wrap' }}>
                {g.items.map((t) => {
                  const Icon = t.icon;
                  return (
                    <button key={t.id} className={`btn btn-sm ${tab === t.id ? 'btn-primary' : 'btn-outline'}`} onClick={() => setTab(t.id)}>
                      <Icon size={14} /> {t.label}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>

      {loading ? <LoadingState /> : (
        <>
          {tab === 'overview' && overview && (
            <div className="grid grid-4">
              <div className="card"><div className="text-muted">Total Users</div><h2>{overview.total_users}</h2></div>
              <div className="card"><div className="text-muted">Active (7d)</div><h2>{overview.active_users_7d}</h2></div>
              <div className="card"><div className="text-muted">Articles / PDFs</div><h2>{overview.total_articles} / {overview.total_pdfs || 0}</h2></div>
              {isOwner && <div className="card"><div className="text-muted">AI Requests</div><h2>{overview.ai?.total_requests || 0}</h2></div>}
            </div>
          )}

          {tab === 'content' && (
            <div className="grid" style={{ gap: '1.25rem' }}>
              <form onSubmit={createArticle} className="card">
                <h3 className="mb-3">Publish New Article (with Optional PDF)</h3>
                <div className="grid grid-2" style={{ gap: '0.75rem' }}>
                  <input className="input" required placeholder="Article Title" value={newArticle.title} onChange={(e) => setNewArticle({ ...newArticle, title: e.target.value })} />
                  <select className="select" value={newArticle.category_id} onChange={(e) => setNewArticle({ ...newArticle, category_id: Number(e.target.value) })}>
                    {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                  <select className="select" value={newArticle.difficulty} onChange={(e) => setNewArticle({ ...newArticle, difficulty: e.target.value })}>
                    {['A2', 'B1', 'B2', 'C1'].map((d) => <option key={d} value={d}>{d}</option>)}
                  </select>
                  <label className="btn btn-outline btn-sm" style={{ cursor: 'pointer' }}>
                    <Upload size={14} /> {newArticle.pdf_url ? 'PDF Attached' : 'Attach PDF (Optional)'}
                    <input type="file" accept="application/pdf" hidden onChange={(e) => handlePdfUpload(e.target.files?.[0], 'article')} />
                  </label>
                </div>
                <input className="input mt-2" required placeholder="Short Summary" value={newArticle.summary} onChange={(e) => setNewArticle({ ...newArticle, summary: e.target.value })} />
                <textarea className="textarea mt-2" required placeholder="Full article text..." value={newArticle.content} onChange={(e) => setNewArticle({ ...newArticle, content: e.target.value })} />
                <button type="submit" className="btn btn-primary mt-3">Save Article</button>
              </form>

              <form onSubmit={createPdfMaterial} className="card">
                <h3 className="mb-3">Upload Standalone PDF Material</h3>
                <div className="grid grid-2" style={{ gap: '0.75rem' }}>
                  <input className="input" required placeholder="PDF Title" value={newPdf.title} onChange={(e) => setNewPdf({ ...newPdf, title: e.target.value })} />
                  <input className="input" placeholder="Category (e.g. IELTS Reading)" value={newPdf.category} onChange={(e) => setNewPdf({ ...newPdf, category: e.target.value })} />
                  <select className="select" value={newPdf.difficulty} onChange={(e) => setNewPdf({ ...newPdf, difficulty: e.target.value })}>
                    {['A2', 'B1', 'B2', 'C1'].map((d) => <option key={d} value={d}>{d}</option>)}
                  </select>
                  <label className="btn btn-outline btn-sm" style={{ cursor: 'pointer' }}>
                    <Upload size={14} /> {newPdf.file_url ? `Uploaded (${newPdf.file_size_kb} KB)` : 'Select PDF (Max 8MB)'}
                    <input type="file" accept="application/pdf" hidden onChange={(e) => handlePdfUpload(e.target.files?.[0], 'standalone')} />
                  </label>
                </div>
                <input className="input mt-2" placeholder="Description" value={newPdf.description} onChange={(e) => setNewPdf({ ...newPdf, description: e.target.value })} />
                <button type="submit" className="btn btn-primary mt-3" disabled={!newPdf.file_url}>Publish PDF</button>
              </form>

              <div className="card table-wrap">
                <h3 className="mb-2">Articles ({articles.length}) & PDFs ({pdfs.length})</h3>
                <table>
                  <thead><tr><th>Title</th><th>Type</th><th>Level</th>{isAdmin && <th></th>}</tr></thead>
                  <tbody>
                    {articles.map((a) => (
                      <tr key={`a-${a.id}`}>
                        <td><strong>{a.title}</strong></td>
                        <td>Article ({a.category_name})</td>
                        <td><span className="badge badge-blue">{a.difficulty}</span></td>
                        {isAdmin && <td><button className="btn btn-danger btn-sm" onClick={() => apiRequest(`/admin/articles/${a.id}`, { method: 'DELETE' }).then(loadTab)}><Trash2 size={13} /></button></td>}
                      </tr>
                    ))}
                    {pdfs.map((p) => (
                      <tr key={`p-${p.id}`}>
                        <td><strong>{p.title}</strong></td>
                        <td>PDF ({p.file_size_kb} KB)</td>
                        <td><span className="badge badge-navy">{p.difficulty}</span></td>
                        {isAdmin && <td><button className="btn btn-danger btn-sm" onClick={() => apiRequest(`/admin/pdfs/${p.id}`, { method: 'DELETE' }).then(loadTab)}><Trash2 size={13} /></button></td>}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'teachers' && isAdmin && (
            <div className="card table-wrap">
              <h3 className="mb-3">Teacher Applications</h3>
              <table>
                <thead><tr><th>Applicant</th><th>IELTS</th><th>Experience</th><th>Certificate</th><th>Status</th><th>Action</th></tr></thead>
                <tbody>
                  {apps.map((a) => (
                    <tr key={a.id}>
                      <td><strong>{a.display_name}</strong><div className="text-muted">@{a.username}</div></td>
                      <td>{a.ielts_score}</td>
                      <td style={{ maxWidth: 260 }}>{a.experience_text}</td>
                      <td>{a.certificate_url ? <a href={a.certificate_url} target="_blank" rel="noreferrer" className="badge badge-blue">View</a> : '—'}</td>
                      <td><span className={`badge ${a.status === 'approved' ? 'badge-green' : a.status === 'rejected' ? 'badge-red' : 'badge-amber'}`}>{a.status}</span></td>
                      <td className="flex gap-2">
                        {a.status === 'pending' && (
                          <>
                            <button className="btn btn-primary btn-sm" onClick={() => reviewApp(a.id, 'approved')}>Approve</button>
                            <button className="btn btn-danger btn-sm" onClick={() => reviewApp(a.id, 'rejected')}>Reject</button>
                          </>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'wheels' && isAdmin && (
            <div className="grid grid-2" style={{ alignItems: 'start', gap: '1.25rem' }}>
              <form className="card grid" style={{ gap: '0.75rem' }} onSubmit={saveWheel}>
                <h3 style={{ margin: 0 }}>{editingWheelId ? 'Edit Question Wheel' : 'Create Question Wheel'}</h3>
                <div>
                  <label className="text-muted" style={{ fontSize: '0.82rem' }}>Title</label>
                  <input
                    className="input"
                    required
                    placeholder="e.g. IELTS Part 2 Topics"
                    value={wheelForm.title}
                    onChange={(e) => setWheelForm({ ...wheelForm, title: e.target.value })}
                  />
                </div>
                <div className="grid grid-2" style={{ gap: '0.6rem' }}>
                  <div>
                    <label className="text-muted" style={{ fontSize: '0.82rem' }}>Topic / Category</label>
                    <input
                      className="input"
                      placeholder="IELTS Speaking, Grammar..."
                      value={wheelForm.topic}
                      onChange={(e) => setWheelForm({ ...wheelForm, topic: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="text-muted" style={{ fontSize: '0.82rem' }}>Max XP Reward (5-50)</label>
                    <input
                      className="input"
                      type="number"
                      min={5}
                      max={50}
                      value={wheelForm.xp_per_spin}
                      onChange={(e) => setWheelForm({ ...wheelForm, xp_per_spin: Number(e.target.value) || 15 })}
                    />
                  </div>
                </div>
                <div>
                  <label className="text-muted" style={{ fontSize: '0.82rem' }}>Short Description</label>
                  <input
                    className="input"
                    placeholder="Brief instructions for students"
                    value={wheelForm.description}
                    onChange={(e) => setWheelForm({ ...wheelForm, description: e.target.value })}
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <strong style={{ fontSize: '0.88rem' }}>Questions ({wheelForm.items.length})</strong>
                    <button
                      type="button"
                      className="btn btn-sm btn-outline"
                      onClick={() => setWheelForm({ ...wheelForm, items: [...wheelForm.items, { prompt_text: '', hint_text: '' }] })}
                    >
                      <Plus size={14} /> Add Question
                    </button>
                  </div>
                  <div className="grid" style={{ gap: '0.55rem', maxHeight: 320, overflowY: 'auto' }}>
                    {wheelForm.items.map((it, idx) => (
                      <div key={idx} style={{ padding: '0.55rem', borderRadius: 8, background: 'var(--slate-50)', border: '1px solid var(--slate-200)', display: 'grid', gap: '0.4rem' }}>
                        <div className="flex items-center gap-2">
                          <input
                            className="input"
                            required
                            placeholder={`#${idx + 1} Question or prompt`}
                            value={it.prompt_text}
                            onChange={(e) => {
                              const next = [...wheelForm.items];
                              next[idx] = { ...next[idx], prompt_text: e.target.value };
                              setWheelForm({ ...wheelForm, items: next });
                            }}
                          />
                          {wheelForm.items.length > 2 && (
                            <button
                              type="button"
                              className="btn btn-sm btn-outline"
                              onClick={() => setWheelForm({ ...wheelForm, items: wheelForm.items.filter((_, i) => i !== idx) })}
                            >
                              <Trash2 size={14} color="var(--rose-600)" />
                            </button>
                          )}
                        </div>
                        <input
                          className="input"
                          placeholder="Hint / Target structure (optional)"
                          value={it.hint_text || ''}
                          onChange={(e) => {
                            const next = [...wheelForm.items];
                            next[idx] = { ...next[idx], hint_text: e.target.value };
                            setWheelForm({ ...wheelForm, items: next });
                          }}
                        />
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex gap-2">
                  <button type="submit" className="btn btn-primary">{editingWheelId ? 'Save Changes' : 'Create Wheel'}</button>
                  {editingWheelId && (
                    <button
                      type="button"
                      className="btn btn-outline"
                      onClick={() => {
                        setEditingWheelId(null);
                        setWheelForm({
                          title: '',
                          topic: 'IELTS Speaking',
                          description: '',
                          xp_per_spin: 15,
                          items: [{ prompt_text: '', hint_text: '' }, { prompt_text: '', hint_text: '' }],
                        });
                      }}
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </form>

              <div className="grid" style={{ gap: '0.75rem' }}>
                {wheels.map((w) => (
                  <div key={w.id} className="card">
                    <div className="flex items-center justify-between" style={{ gap: '0.5rem', flexWrap: 'wrap' }}>
                      <div>
                        <div className="flex items-center gap-2">
                          <strong>{w.title}</strong>
                          {w.is_system ? <span className="badge badge-emerald">Standard</span> : <span className="badge badge-navy">Custom</span>}
                        </div>
                        <div className="text-muted" style={{ fontSize: '0.8rem' }}>
                          {w.topic} · {w.items?.length || 0} questions · +{w.xp_per_spin} XP
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          className="btn btn-sm btn-outline"
                          onClick={() => {
                            setEditingWheelId(w.id);
                            setWheelForm({
                              title: w.title,
                              topic: w.topic,
                              description: w.description || '',
                              xp_per_spin: w.xp_per_spin || 15,
                              items: (w.items && w.items.length >= 2)
                                ? w.items.map((it) => ({ prompt_text: it.prompt_text, hint_text: it.hint_text || '' }))
                                : [{ prompt_text: '', hint_text: '' }, { prompt_text: '', hint_text: '' }],
                            });
                          }}
                        >
                          Edit
                        </button>
                        <button type="button" className="btn btn-sm btn-outline" onClick={() => deleteWheel(w.id)}>
                          <Trash2 size={14} color="var(--rose-600)" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'wallet' && isAdmin && (
            <div className="grid" style={{ gap: '1.25rem' }}>
              <div className="card">
                <h3 style={{ marginBottom: '0.65rem' }}>Payment Orders (Pending & Recent)</h3>
                {(!walletAdmin.orders || walletAdmin.orders.length === 0) ? (
                  <p className="muted" style={{ margin: 0 }}>No payment orders yet.</p>
                ) : (
                  <div className="table-wrap">
                    <table>
                      <thead>
                        <tr><th>User</th><th>Provider</th><th>Gems / UZS</th><th>Note</th><th>Status</th><th>Action</th></tr>
                      </thead>
                      <tbody>
                        {walletAdmin.orders.map((o) => (
                          <tr key={o.id}>
                            <td>@{o.username}</td>
                            <td><code>{o.provider}</code></td>
                            <td>{o.gems_amount} 💎 ({Number(o.amount_uzs).toLocaleString()} UZS)</td>
                            <td className="text-muted" style={{ fontSize: '0.82rem' }}>{o.note || '—'}</td>
                            <td><span className={`badge ${o.status === 'paid' ? 'badge-emerald' : o.status === 'pending' ? 'badge-amber' : 'badge-navy'}`}>{o.status}</span></td>
                            <td>
                              {o.status === 'pending' && (
                                <div className="flex gap-2">
                                  <button type="button" className="btn btn-sm btn-primary" onClick={async () => {
                                    try {
                                      await apiRequest(`/admin/wallet/orders/${o.id}/review`, { method: 'POST', body: { decision: 'approve' } });
                                      addToast('Order approved & Gems credited!', 'success');
                                      loadTab();
                                    } catch (err) { addToast(err.message, 'error'); }
                                  }}>Approve</button>
                                  <button type="button" className="btn btn-sm btn-outline" onClick={async () => {
                                    try {
                                      await apiRequest(`/admin/wallet/orders/${o.id}/review`, { method: 'POST', body: { decision: 'reject' } });
                                      addToast('Order rejected.', 'info');
                                      loadTab();
                                    } catch (err) { addToast(err.message, 'error'); }
                                  }}>Reject</button>
                                </div>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              <div className="grid grid-2" style={{ gap: '1.25rem', alignItems: 'start' }}>
                <form className="card grid" style={{ gap: '0.65rem' }} onSubmit={async (e) => {
                  e.preventDefault();
                  try {
                    await apiRequest('/admin/wallet/adjust', { method: 'POST', body: adjustForm });
                    addToast('Balance updated!', 'success');
                    setAdjustForm({ username: '', currency: 'coins', amount: 50, note: 'Bonus' });
                  } catch (err) { addToast(err.message, 'error'); }
                }}>
                  <h3 style={{ margin: 0 }}>Adjust User Balance</h3>
                  <input className="input" required placeholder="@username" value={adjustForm.username} onChange={(e) => setAdjustForm({ ...adjustForm, username: e.target.value })} />
                  <div className="grid grid-2" style={{ gap: '0.5rem' }}>
                    <select className="select" value={adjustForm.currency} onChange={(e) => setAdjustForm({ ...adjustForm, currency: e.target.value })}>
                      <option value="coins">Coins (🪙)</option>
                      <option value="gems">Gems (💎)</option>
                    </select>
                    <input className="input" type="number" required value={adjustForm.amount} onChange={(e) => setAdjustForm({ ...adjustForm, amount: Number(e.target.value) })} />
                  </div>
                  <input className="input" placeholder="Reason / note" value={adjustForm.note} onChange={(e) => setAdjustForm({ ...adjustForm, note: e.target.value })} />
                  <button type="submit" className="btn btn-primary btn-sm">Apply Adjustment</button>
                </form>

                <form className="card grid" style={{ gap: '0.65rem' }} onSubmit={async (e) => {
                  e.preventDefault();
                  try {
                    await apiRequest('/admin/wallet/promos', { method: 'POST', body: promoForm });
                    addToast('Promo code created!', 'success');
                    setPromoForm({ code: '', currency: 'coins', amount: 30, max_uses: 50 });
                    loadTab();
                  } catch (err) { addToast(err.message, 'error'); }
                }}>
                  <h3 style={{ margin: 0 }}>Create Promo Code</h3>
                  <input className="input" required placeholder="CODE2026" value={promoForm.code} onChange={(e) => setPromoForm({ ...promoForm, code: e.target.value.toUpperCase() })} />
                  <div className="grid grid-3" style={{ gap: '0.5rem' }}>
                    <select className="select" value={promoForm.currency} onChange={(e) => setPromoForm({ ...promoForm, currency: e.target.value })}>
                      <option value="coins">Coins</option>
                      <option value="gems">Gems</option>
                    </select>
                    <input className="input" type="number" min={1} placeholder="Amount" value={promoForm.amount} onChange={(e) => setPromoForm({ ...promoForm, amount: Number(e.target.value) })} />
                    <input className="input" type="number" min={1} placeholder="Max Uses" value={promoForm.max_uses} onChange={(e) => setPromoForm({ ...promoForm, max_uses: Number(e.target.value) })} />
                  </div>
                  <button type="submit" className="btn btn-accent btn-sm">Create Promo</button>
                </form>
              </div>

              {isOwner && (
                <form className="card grid" style={{ gap: '0.75rem' }} onSubmit={async (e) => {
                  e.preventDefault();
                  try {
                    await apiRequest('/admin/wallet/settings', { method: 'PUT', body: walletAdmin.settings });
                    addToast('Payment & economy settings saved!', 'success');
                  } catch (err) { addToast(err.message, 'error'); }
                }}>
                  <h3 style={{ margin: 0 }}>Click, Payme & Economy Settings (Owner Only)</h3>
                  <div className="grid grid-2" style={{ gap: '0.6rem' }}>
                    <div>
                      <label className="text-muted" style={{ fontSize: '0.8rem' }}>1 Gem = ? Coins</label>
                      <input className="input" type="number" value={walletAdmin.settings?.gem_to_coin_rate || '20'} onChange={(e) => setWalletAdmin({ ...walletAdmin, settings: { ...walletAdmin.settings, gem_to_coin_rate: e.target.value } })} />
                    </div>
                    <div>
                      <label className="text-muted" style={{ fontSize: '0.8rem' }}>Premium Price (Gems / 30d)</label>
                      <input className="input" type="number" value={walletAdmin.settings?.premium_price_gems || '100'} onChange={(e) => setWalletAdmin({ ...walletAdmin, settings: { ...walletAdmin.settings, premium_price_gems: e.target.value } })} />
                    </div>
                    <div>
                      <label className="text-muted" style={{ fontSize: '0.8rem' }}>Manual Card Number</label>
                      <input className="input" placeholder="8600 ...." value={walletAdmin.settings?.manual_card_number || ''} onChange={(e) => setWalletAdmin({ ...walletAdmin, settings: { ...walletAdmin.settings, manual_card_number: e.target.value } })} />
                    </div>
                    <div>
                      <label className="text-muted" style={{ fontSize: '0.8rem' }}>Manual Card Holder</label>
                      <input className="input" placeholder="Full Name" value={walletAdmin.settings?.manual_card_holder || ''} onChange={(e) => setWalletAdmin({ ...walletAdmin, settings: { ...walletAdmin.settings, manual_card_holder: e.target.value } })} />
                    </div>
                    <div>
                      <label className="text-muted" style={{ fontSize: '0.8rem' }}>Click Merchant ID</label>
                      <input className="input" value={walletAdmin.settings?.click_merchant_id || ''} onChange={(e) => setWalletAdmin({ ...walletAdmin, settings: { ...walletAdmin.settings, click_merchant_id: e.target.value } })} />
                    </div>
                    <div>
                      <label className="text-muted" style={{ fontSize: '0.8rem' }}>Click Service ID</label>
                      <input className="input" value={walletAdmin.settings?.click_service_id || ''} onChange={(e) => setWalletAdmin({ ...walletAdmin, settings: { ...walletAdmin.settings, click_service_id: e.target.value } })} />
                    </div>
                    <div>
                      <label className="text-muted" style={{ fontSize: '0.8rem' }}>Click Merchant User ID</label>
                      <input className="input" value={walletAdmin.settings?.click_merchant_user_id || ''} onChange={(e) => setWalletAdmin({ ...walletAdmin, settings: { ...walletAdmin.settings, click_merchant_user_id: e.target.value } })} />
                    </div>
                    <div>
                      <label className="text-muted" style={{ fontSize: '0.8rem' }}>Click Secret Key</label>
                      <input className="input" type="password" value={walletAdmin.settings?.click_secret_key || ''} onChange={(e) => setWalletAdmin({ ...walletAdmin, settings: { ...walletAdmin.settings, click_secret_key: e.target.value } })} />
                    </div>
                    <div>
                      <label className="text-muted" style={{ fontSize: '0.8rem' }}>Payme Merchant ID</label>
                      <input className="input" value={walletAdmin.settings?.payme_merchant_id || ''} onChange={(e) => setWalletAdmin({ ...walletAdmin, settings: { ...walletAdmin.settings, payme_merchant_id: e.target.value } })} />
                    </div>
                    <div>
                      <label className="text-muted" style={{ fontSize: '0.8rem' }}>Payme Secret Key</label>
                      <input className="input" type="password" value={walletAdmin.settings?.payme_secret_key || ''} onChange={(e) => setWalletAdmin({ ...walletAdmin, settings: { ...walletAdmin.settings, payme_secret_key: e.target.value } })} />
                    </div>
                  </div>
                  <div>
                    <button type="submit" className="btn btn-primary">Save Payment Settings</button>
                  </div>
                </form>
              )}
            </div>
          )}

          {tab === 'users' && isAdmin && (
            <div className="grid" style={{ gap: '1.25rem' }}>
              {isOwner && (
                <form onSubmit={createAdminUser} className="card">
                  <h3 className="mb-3">Add New Admin / Moderator</h3>
                  <div className="grid grid-3" style={{ gap: '0.75rem' }}>
                    <input className="input" required placeholder="Display Name" value={newAdmin.display_name} onChange={(e) => setNewAdmin({ ...newAdmin, display_name: e.target.value })} />
                    <input className="input" required placeholder="Username" value={newAdmin.username} onChange={(e) => setNewAdmin({ ...newAdmin, username: e.target.value })} />
                    <input className="input" required type="email" placeholder="Email" value={newAdmin.email} onChange={(e) => setNewAdmin({ ...newAdmin, email: e.target.value })} />
                    <input className="input" required type="password" minLength={8} placeholder="Password (8+ chars)" value={newAdmin.password} onChange={(e) => setNewAdmin({ ...newAdmin, password: e.target.value })} />
                    <select className="select" value={newAdmin.role} onChange={(e) => setNewAdmin({ ...newAdmin, role: e.target.value })}>
                      <option value="admin">Admin (No AI Access)</option>
                      <option value="moderator">Moderator</option>
                    </select>
                    <button type="submit" className="btn btn-primary"><Plus size={15} /> Create Admin</button>
                  </div>
                </form>
              )}

              <div className="card">
                <input className="input mb-3" placeholder="Search 8-digit ID, username, or email..." value={userSearch} onChange={(e) => setUserSearch(e.target.value)} />
                <div className="table-wrap">
                  <table>
                    <thead><tr><th>User</th><th>Role</th><th>Verified</th><th>Status</th><th>Actions</th></tr></thead>
                    <tbody>
                      {users.map((u) => (
                        <tr key={u.id}>
                          <td>
                            <div className="flex items-center gap-1">
                              <strong>{u.display_name}</strong>
                              {(Number(u.is_verified) === 1 || ['admin', 'super_admin'].includes(u.role)) && <VerifiedBadge size={14} />}
                            </div>
                            <div className="text-muted">ID: <code>{u.public_uid || (10000000 + Number(u.id))}</code> · @{u.username} · {u.email || 'no email'}</div>
                          </td>
                          <td>
                            {u.role === 'super_admin' ? <span className="badge badge-navy">Owner</span> : (
                              <select className="select" style={{ width: 'auto', padding: '0.3rem 0.5rem' }} value={u.role} onChange={(e) => apiRequest(`/admin/users/${u.id}`, { method: 'PATCH', body: { role: e.target.value } }).then(() => { addToast('Role updated', 'success'); loadTab(); }).catch((err) => addToast(err.message, 'error'))}>
                                <option value="student">student</option>
                                <option value="teacher">teacher</option>
                                <option value="moderator">moderator</option>
                                {isOwner && <option value="admin">admin</option>}
                              </select>
                            )}
                          </td>
                          <td>
                            {isOwner && u.role !== 'super_admin' ? (
                              <button className="btn btn-outline btn-sm" onClick={() => apiRequest(`/admin/users/${u.id}`, { method: 'PATCH', body: { is_verified: Number(u.is_verified) ? 0 : 1 } }).then(() => { addToast('Verification updated', 'success'); loadTab(); }).catch((err) => addToast(err.message, 'error'))}>
                                {Number(u.is_verified) ? 'Revoke ✓' : 'Verify ✓'}
                              </button>
                            ) : (Number(u.is_verified) || ['admin', 'super_admin'].includes(u.role) ? 'Yes' : 'No')}
                          </td>
                          <td><span className={`badge ${u.status === 'active' ? 'badge-green' : 'badge-red'}`}>{u.status}</span></td>
                          <td>
                            {u.role !== 'super_admin' && (
                              <button className="btn btn-outline btn-sm" onClick={() => apiRequest(`/admin/users/${u.id}`, { method: 'PATCH', body: { status: u.status === 'active' ? 'suspended' : 'active' } }).then(() => { addToast('Status updated', 'success'); loadTab(); }).catch((err) => addToast(err.message, 'error'))}>
                                {u.status === 'active' ? 'Suspend' : 'Restore'}
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {tab === 'ai' && isOwner && (
            <div className="grid" style={{ gap: '1.25rem' }}>
              <div className="card">
                <div className="flex items-center justify-between mb-3" style={{ flexWrap: 'wrap', gap: '0.5rem' }}>
                  <h3>Owner AI Gateway (Unlimited Keys & Models)</h3>
                  <div className="flex gap-2">
                    <button className="btn btn-primary btn-sm" onClick={() => setEditingAi({ name: '', driver: 'cohere', base_url: 'https://api.cohere.com/v2', api_key: '', is_enabled: 1, priority: 5, light_model: 'command-r7b-12-2024', heavy_model: 'command-r-plus', timeout_sec: 15 })}>
                      <Plus size={14} /> Add AI Provider / Key
                    </button>
                    <button className="btn btn-accent btn-sm" onClick={testAi}><Play size={14} /> Test Gateway</button>
                  </div>
                </div>
                <div className="table-wrap">
                  <table>
                    <thead><tr><th>Name</th><th>Driver</th><th>Priority</th><th>Light / Heavy</th><th>Key</th><th>Status</th><th></th></tr></thead>
                    <tbody>
                      {aiData.providers.map((p) => (
                        <tr key={p.id}>
                          <td><strong>{p.name}</strong></td>
                          <td><code>{p.driver}</code></td>
                          <td>{p.priority}</td>
                          <td><code>{p.light_model}</code><br /><code>{p.heavy_model}</code></td>
                          <td><span className={`badge ${p.has_api_key ? 'badge-green' : 'badge-amber'}`}>{p.has_api_key ? 'Saved' : 'Missing'}</span></td>
                          <td><span className={`badge ${Number(p.is_enabled) === 1 ? 'badge-green' : ''}`}>{Number(p.is_enabled) === 1 ? 'Enabled' : 'Disabled'}</span></td>
                          <td className="flex gap-2">
                            <button className="btn btn-outline btn-sm" onClick={() => setEditingAi({ ...p, api_key: '' })}>Edit</button>
                            <button className="btn btn-danger btn-sm" onClick={() => apiRequest(`/admin/ai-providers/${p.id}`, { method: 'DELETE' }).then(loadTab)}><Trash2 size={13} /></button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {editingAi && (
                <form onSubmit={saveProvider} className="card" style={{ borderColor: 'var(--blue-500)' }}>
                  <h3 className="mb-3">{editingAi.id ? `Edit ${editingAi.name}` : 'Add New AI Provider / Key'}</h3>
                  <div className="grid grid-2" style={{ gap: '0.75rem' }}>
                    <input className="input" required placeholder="Label (e.g. Groq Key #2)" value={editingAi.name} onChange={(e) => setEditingAi({ ...editingAi, name: e.target.value })} />
                    <select className="select" value={editingAi.driver} onChange={(e) => setEditingAi({ ...editingAi, driver: e.target.value })}>
                      <option value="gemini">Google Gemini</option>
                      <option value="groq">Groq</option>
                      <option value="cohere">Cohere</option>
                      <option value="openai">OpenAI</option>
                      <option value="openai_compatible">OpenAI Compatible</option>
                    </select>
                    <input className="input" placeholder="Base URL" value={editingAi.base_url || ''} onChange={(e) => setEditingAi({ ...editingAi, base_url: e.target.value })} />
                    <input className="input" type="password" placeholder={editingAi.id ? 'New API Key (blank = keep current)' : 'Paste API Key'} value={editingAi.api_key} onChange={(e) => setEditingAi({ ...editingAi, api_key: e.target.value })} />
                    <input className="input" required placeholder="Light Model ID" value={editingAi.light_model} onChange={(e) => setEditingAi({ ...editingAi, light_model: e.target.value })} />
                    <input className="input" required placeholder="Heavy Model ID" value={editingAi.heavy_model} onChange={(e) => setEditingAi({ ...editingAi, heavy_model: e.target.value })} />
                    <input className="input" type="number" placeholder="Priority" value={editingAi.priority} onChange={(e) => setEditingAi({ ...editingAi, priority: Number(e.target.value) })} />
                    <input className="input" type="number" placeholder="Timeout (sec)" value={editingAi.timeout_sec} onChange={(e) => setEditingAi({ ...editingAi, timeout_sec: Number(e.target.value) })} />
                  </div>
                  <label className="flex items-center gap-2 mt-3 text-sm">
                    <input type="checkbox" checked={Boolean(Number(editingAi.is_enabled))} onChange={(e) => setEditingAi({ ...editingAi, is_enabled: e.target.checked ? 1 : 0 })} />
                    Enable this provider
                  </label>
                  <div className="flex gap-2 mt-3">
                    <button type="submit" className="btn btn-primary">Save</button>
                    <button type="button" className="btn btn-outline" onClick={() => setEditingAi(null)}>Cancel</button>
                  </div>
                </form>
              )}

              <div className="card table-wrap">
                <h3 className="mb-3">AI Request Logs</h3>
                <table>
                  <thead><tr><th>Provider</th><th>Model</th><th>Task</th><th>Status</th><th>Latency</th><th>Error</th></tr></thead>
                  <tbody>
                    {aiData.logs.slice(0, 20).map((l) => (
                      <tr key={l.id}>
                        <td>{l.provider_slug}</td>
                        <td><code>{l.model_used}</code></td>
                        <td>{l.task_type}</td>
                        <td><span className={`badge ${l.status === 'success' ? 'badge-green' : 'badge-red'}`}>{l.status}</span></td>
                        <td>{l.latency_ms} ms</td>
                        <td className="text-muted">{l.error_message || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}


          {tab === 'broadcast' && isOwner && (
            <form
              className="card grid"
              style={{ gap: '0.9rem', maxWidth: 720 }}
              onSubmit={async (e) => {
                e.preventDefault();
                setSendingBc(true);
                try {
                  const res = await apiRequest('/admin/broadcast', { method: 'POST', body: broadcast });
                  addToast(`Broadcast sent via @article to ${res.sent_count} users!`, 'success');
                  setBroadcast({ title: '', body: '', image_url: '', file_url: '', file_name: '', target_role: 'all' });
                } catch (err) {
                  addToast(err.message, 'error');
                } finally {
                  setSendingBc(false);
                }
              }}
            >
              <div>
                <h3 className="flex items-center gap-2" style={{ margin: 0 }}><Megaphone size={18} /> Owner Broadcast via @article</h3>
                <p className="text-muted">Send formatted announcements, images, and files to users in @article Service Notifications.</p>
              </div>

              <div className="grid grid-2">
                <div>
                  <label className="text-sm">Title</label>
                  <input className="input mt-2" placeholder="Important Update" value={broadcast.title} onChange={(e) => setBroadcast({ ...broadcast, title: e.target.value })} required />
                </div>
                <div>
                  <label className="text-sm">Audience</label>
                  <select className="select mt-2" value={broadcast.target_role} onChange={(e) => setBroadcast({ ...broadcast, target_role: e.target.value })}>
                    <option value="all">All Active Users</option>
                    <option value="student">Students Only</option>
                    <option value="teacher">Teachers Only</option>
                    <option value="admin">Admins Only</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-sm" style={{ display: 'block', marginBottom: '0.4rem' }}>Message (Select text for Telegram formatting popup)</label>
                <TelegramEditor value={broadcast.body} onChange={(val) => setBroadcast({ ...broadcast, body: val })} />
              </div>

              <div className="grid grid-2">
                <div>
                  <label className="text-sm">Attach Image (optional)</label>
                  <input
                    type="file"
                    accept="image/*"
                    className="input mt-2"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      const fd = new FormData();
                      fd.append('image', file);
                      try {
                        const res = await apiRequest('/admin/upload/image', { method: 'POST', body: fd });
                        setBroadcast((b) => ({ ...b, image_url: res.url }));
                        addToast('Image attached!', 'success');
                      } catch (err) {
                        addToast(err.message, 'error');
                      }
                    }}
                  />
                  {broadcast.image_url && <div className="text-muted" style={{ fontSize: '0.78rem', marginTop: 4 }}>Attached: {broadcast.image_url}</div>}
                </div>

                <div>
                  <label className="text-sm">Attach File (PDF/DOCX/ZIP/TXT, optional)</label>
                  <input
                    type="file"
                    className="input mt-2"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      const fd = new FormData();
                      fd.append('file', file);
                      try {
                        const res = await apiRequest('/admin/upload/file', { method: 'POST', body: fd });
                        setBroadcast((b) => ({ ...b, file_url: res.url, file_name: res.name }));
                        addToast(`File attached: ${res.name}`, 'success');
                      } catch (err) {
                        addToast(err.message, 'error');
                      }
                    }}
                  />
                  {broadcast.file_name && <div className="text-muted" style={{ fontSize: '0.78rem', marginTop: 4 }}>Attached: {broadcast.file_name}</div>}
                </div>
              </div>

              <button type="submit" className="btn btn-primary" disabled={sendingBc}>
                <Megaphone size={16} /> {sendingBc ? 'Sending...' : 'Send Broadcast via @article'}
              </button>
            </form>
          )}

          {tab === 'listening' && <AdminListeningTab />}
          {tab === 'media' && <AdminMediaTab />}
          {tab === 'ads' && <AdminAdsTab />}
          {tab === 'oauth' && isOwner && <AdminOAuthTab />}
          {tab === 'speaking_api' && isOwner && <AdminSpeakingApiTab />}

          {tab === 'settings' && isAdmin && (
            <div className="grid grid-2">
              <div className="grid" style={{ gap: '1rem', alignContent: 'start' }}>
                <div className="card">
                  <h3 className="mb-3">Platform & UzFPS AI Logos</h3>
                  <div className="grid" style={{ gap: '0.75rem' }}>
                    <label className="btn btn-outline btn-sm" style={{ cursor: 'pointer' }}>
                      <Upload size={14} /> Upload Article Platform Logo
                      <input type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => uploadBrandingLogo(e.target.files?.[0], 'brand_logo_url')} />
                    </label>
                    <label className="btn btn-outline btn-sm" style={{ cursor: 'pointer' }}>
                      <Upload size={14} /> Upload UzFPS AI Logo
                      <input type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => uploadBrandingLogo(e.target.files?.[0], 'ai_logo_url')} />
                    </label>
                  </div>
                </div>

                <form onSubmit={(e) => { e.preventDefault(); apiRequest('/admin/settings', { method: 'PUT', body: settingsData.settings }).then(() => addToast('Settings saved!', 'success')); }} className="card">
                  <h3 className="mb-3">Platform Settings</h3>
                  <div className="grid" style={{ gap: '0.75rem' }}>
                    {Object.entries(settingsData.settings).map(([k, v]) => (
                      <div key={k}>
                        <label className="text-sm">{k}</label>
                        <input className="input mt-2" value={v} onChange={(e) => setSettingsData({ ...settingsData, settings: { ...settingsData.settings, [k]: e.target.value } })} />
                      </div>
                    ))}
                    <button type="submit" className="btn btn-primary">Save Settings</button>
                  </div>
                </form>
              </div>

              <div className="card table-wrap">
                <h3 className="mb-3">Audit Logs</h3>
                <table>
                  <thead><tr><th>Actor</th><th>Action</th><th>Time</th></tr></thead>
                  <tbody>
                    {settingsData.audit_logs.slice(0, 20).map((log) => (
                      <tr key={log.id}>
                        <td>{log.actor_username || 'system'}</td>
                        <td><code>{log.action}</code></td>
                        <td className="text-muted">{log.created_at}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
