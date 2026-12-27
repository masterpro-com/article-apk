import React, { useEffect, useState, useCallback } from 'react';
import { Plus, Trash2, Edit3, Megaphone, Eye, MousePointerClick, X, ToggleLeft, ToggleRight } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useToast } from '../context/ToastContext';
import { LoadingState } from './UI';

const EMPTY_FORM = {
  title: '',
  description: '',
  image_url: '',
  target_url: '',
  cta_label: 'Open',
  badge_label: 'Sponsored',
  placement: 'dashboard',
  priority: 0,
  skip_seconds: 5,
  cooldown_hours: 6,
  hide_for_premium: false,
  is_active: true,
  start_at: '',
  end_at: '',
};

export function AdminAdsTab() {
  const { addToast } = useToast();
  const [ads, setAds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const loadAds = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest('/admin/ads');
      setAds(res?.ads || []);
    } catch (err) {
      addToast(err?.message || 'Could not load ads.', 'error');
    } finally {
      setLoading(false);
    }
  }, [addToast]);

  useEffect(() => { loadAds(); }, [loadAds]);

  const openNew = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setShowModal(true);
  };

  const openEdit = (ad) => {
    setEditingId(ad.id);
    setForm({
      title: ad.title || '',
      description: ad.description || '',
      image_url: ad.image_url || '',
      target_url: ad.target_url || '',
      cta_label: ad.cta_label || 'Open',
      badge_label: ad.badge_label || 'Sponsored',
      placement: ad.placement || 'dashboard',
      priority: Number(ad.priority || 0),
      skip_seconds: Number(ad.skip_seconds ?? 5),
      cooldown_hours: Number(ad.cooldown_hours ?? 6),
      hide_for_premium: Boolean(Number(ad.hide_for_premium)),
      is_active: Boolean(Number(ad.is_active)),
      start_at: ad.start_at ? String(ad.start_at).slice(0, 16).replace(' ', 'T') : '',
      end_at: ad.end_at ? String(ad.end_at).slice(0, 16).replace(' ', 'T') : '',
    });
    setShowModal(true);
  };

  const saveAd = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingId) {
        await apiRequest(`/admin/ads/${editingId}`, { method: 'PATCH', body: form });
        addToast('Ad updated.', 'success');
      } else {
        await apiRequest('/admin/ads', { method: 'POST', body: form });
        addToast('Ad created.', 'success');
      }
      setShowModal(false);
      await loadAds();
    } catch (err) {
      addToast(err?.message || 'Could not save ad.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (ad) => {
    try {
      await apiRequest(`/admin/ads/${ad.id}`, {
        method: 'PATCH',
        body: { is_active: !Number(ad.is_active) },
      });
      await loadAds();
    } catch (err) {
      addToast(err?.message || 'Update failed.', 'error');
    }
  };

  const deleteAd = async (id) => {
    if (!window.confirm('Delete this ad permanently?')) return;
    try {
      await apiRequest(`/admin/ads/${id}`, { method: 'DELETE' });
      addToast('Ad deleted.', 'success');
      await loadAds();
    } catch (err) {
      addToast(err?.message || 'Delete failed.', 'error');
    }
  };

  if (loading) return <LoadingState message="Loading Ads Manager..." />;

  const totalViews = ads.reduce((s, a) => s + Number(a.views_count || 0), 0);
  const totalClicks = ads.reduce((s, a) => s + Number(a.clicks_count || 0), 0);
  const totalCtr = totalViews > 0 ? ((totalClicks / totalViews) * 100).toFixed(1) : '0.0';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
        <div>
          <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Megaphone size={19} style={{ color: '#0284C7' }} /> Ads &amp; Promo Manager
          </h3>
          <div className="text-muted" style={{ fontSize: '0.8rem', marginTop: 2 }}>
            {ads.length} ad(s) · {totalViews} views · {totalClicks} clicks · {totalCtr}% CTR
          </div>
        </div>
        <button type="button" className="btn btn-primary" onClick={openNew} style={{ fontSize: '0.84rem' }}>
          <Plus size={15} /> New Ad
        </button>
      </div>

      {ads.length === 0 ? (
        <div className="card text-muted" style={{ textAlign: 'center', padding: '2rem', borderRadius: 14, fontSize: '0.9rem' }}>
          No ads yet. Create a promo for <strong>Article Game</strong>, <strong>Kids</strong>, Telegram, or a sponsor banner!
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {ads.map((ad) => {
            const views = Number(ad.views_count || 0);
            const clicks = Number(ad.clicks_count || 0);
            const ctr = views > 0 ? ((clicks / views) * 100).toFixed(1) : '0.0';
            const active = Boolean(Number(ad.is_active));
            return (
              <div
                key={ad.id}
                className="card"
                style={{
                  padding: '0.85rem 1rem',
                  borderRadius: 12,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                  flexWrap: 'wrap',
                  opacity: active ? 1 : 0.65,
                }}
              >
                <div style={{ minWidth: 200, flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                    <span style={{ fontWeight: 800, fontSize: '0.92rem' }}>{ad.title}</span>
                    <span style={{ fontSize: 10, fontWeight: 800, padding: '2px 7px', borderRadius: 999, background: 'rgba(14,165,233,0.14)', color: '#0284C7', textTransform: 'uppercase' }}>
                      {ad.placement}
                    </span>
                    {Boolean(Number(ad.hide_for_premium)) && (
                      <span style={{ fontSize: 10, fontWeight: 700, padding: '2px 6px', borderRadius: 999, background: 'rgba(245,158,11,0.16)', color: '#B45309' }}>
                        No Premium
                      </span>
                    )}
                  </div>
                  <div className="text-muted" style={{ fontSize: '0.76rem', marginTop: 3, display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}><Eye size={12} /> {views}</span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}><MousePointerClick size={12} /> {clicks} ({ctr}%)</span>
                    <span style={{ maxWidth: 260, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{ad.target_url}</span>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                  <button type="button" className="btn btn-outline" style={{ padding: '0.32rem 0.55rem' }} onClick={() => toggleActive(ad)} title={active ? 'Pause ad' : 'Activate ad'}>
                    {active ? <ToggleRight size={17} color="#10B981" /> : <ToggleLeft size={17} />}
                  </button>
                  <button type="button" className="btn btn-outline" style={{ padding: '0.32rem 0.55rem' }} onClick={() => openEdit(ad)} title="Edit">
                    <Edit3 size={14} />
                  </button>
                  <button type="button" className="btn btn-outline" style={{ padding: '0.32rem 0.55rem', color: '#DC2626' }} onClick={() => deleteAd(ad.id)} title="Delete">
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {showModal && (
        <div
          style={{ position: 'fixed', inset: 0, zIndex: 95, background: 'rgba(2,8,20,0.75)', backdropFilter: 'blur(6px)', display: 'grid', placeItems: 'center', padding: '1rem' }}
          onClick={() => setShowModal(false)}
        >
          <div className="card" style={{ width: '100%', maxWidth: 520, maxHeight: '90vh', overflowY: 'auto', padding: '1.25rem', borderRadius: 16 }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h3 style={{ margin: 0, fontSize: '1.06rem', fontWeight: 800 }}>{editingId ? 'Edit Ad' : 'Create New Ad'}</h3>
              <button type="button" className="btn btn-outline" style={{ padding: '0.3rem 0.5rem' }} onClick={() => setShowModal(false)}><X size={15} /></button>
            </div>

            <form onSubmit={saveAd} style={{ display: 'grid', gap: 9 }}>
              <input className="input" placeholder="Headline / Title" required value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} />
              <textarea className="input" rows={2} placeholder="Short description (optional)" value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} />
              <input className="input" placeholder="Target URL (https://... or /media)" required value={form.target_url} onChange={(e) => setForm((f) => ({ ...f, target_url: e.target.value }))} />
              <input className="input" placeholder="Image URL (optional, https://...)" value={form.image_url} onChange={(e) => setForm((f) => ({ ...f, image_url: e.target.value }))} />

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <input className="input" placeholder="Button label (Open)" value={form.cta_label} onChange={(e) => setForm((f) => ({ ...f, cta_label: e.target.value }))} />
                <input className="input" placeholder="Badge (Sponsored / Promo)" value={form.badge_label} onChange={(e) => setForm((f) => ({ ...f, badge_label: e.target.value }))} />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 110px', gap: 8 }}>
                <select className="input" value={form.placement} onChange={(e) => setForm((f) => ({ ...f, placement: e.target.value }))}>
                  <option value="dashboard">Dashboard</option>
                  <option value="media">Article Media</option>
                  <option value="learn">Learn</option>
                  <option value="global">Global (All slots)</option>
                  <option value="interstitial">Fullscreen Interstitial</option>
                </select>
                <input className="input" type="number" placeholder="Priority" value={form.priority} onChange={(e) => setForm((f) => ({ ...f, priority: Number(e.target.value) || 0 }))} />
              </div>

              {form.placement === 'interstitial' && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  <div>
                    <label className="text-muted" style={{ fontSize: '0.74rem' }}>Skip countdown (sec)</label>
                    <input className="input" type="number" min="0" max="30" value={form.skip_seconds} onChange={(e) => setForm((f) => ({ ...f, skip_seconds: Number(e.target.value) || 0 }))} />
                  </div>
                  <div>
                    <label className="text-muted" style={{ fontSize: '0.74rem' }}>Cooldown (hours)</label>
                    <input className="input" type="number" min="1" max="168" value={form.cooldown_hours} onChange={(e) => setForm((f) => ({ ...f, cooldown_hours: Number(e.target.value) || 6 }))} />
                  </div>
                </div>
              )}

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <div>
                  <label className="text-muted" style={{ fontSize: '0.74rem' }}>Start (optional)</label>
                  <input className="input" type="datetime-local" value={form.start_at} onChange={(e) => setForm((f) => ({ ...f, start_at: e.target.value }))} />
                </div>
                <div>
                  <label className="text-muted" style={{ fontSize: '0.74rem' }}>End (optional)</label>
                  <input className="input" type="datetime-local" value={form.end_at} onChange={(e) => setForm((f) => ({ ...f, end_at: e.target.value }))} />
                </div>
              </div>

              <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', fontSize: '0.84rem', marginTop: 4 }}>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
                  <input type="checkbox" checked={form.is_active} onChange={(e) => setForm((f) => ({ ...f, is_active: e.target.checked }))} /> Active
                </label>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
                  <input type="checkbox" checked={form.hide_for_premium} onChange={(e) => setForm((f) => ({ ...f, hide_for_premium: e.target.checked }))} /> Hide for Premium users
                </label>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 6 }}>
                <button type="button" className="btn btn-outline" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save Ad'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
