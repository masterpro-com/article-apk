import React, { useEffect, useState, useCallback } from 'react';
import { X, ListMusic, Plus, Trash2, Edit3, Check, Film, Headphones, FileText } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useToast } from '../context/ToastContext';

const LEVELS = ['All Levels', 'A2', 'B1', 'B2', 'C1', 'IELTS 7.0+', 'IELTS 8.0+', 'IELTS 8.5+'];

export function CreatorPlaylistsModal({ open, onClose, onChanged }) {
  const { addToast } = useToast();
  const [loading, setLoading] = useState(false);
  const [items, setItems] = useState([]);
  const [playlists, setPlaylists] = useState([]);
  const [perms, setPerms] = useState({ can_create_playlists: true, is_suspended: false, restriction_note: '' });

  const [form, setForm] = useState({ title: '', description: '', level: 'All Levels' });
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState('playlists'); // playlists | assign

  const loadStudio = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest('/media/my-studio');
      setItems(res?.items || []);
      setPlaylists(res?.playlists || []);
      if (res?.permissions) setPerms(res.permissions);
    } catch (err) {
      addToast(err?.message || 'Could not load your playlists.', 'error');
    } finally {
      setLoading(false);
    }
  }, [addToast]);

  useEffect(() => {
    if (open) loadStudio();
  }, [open, loadStudio]);

  if (!open) return null;

  const submitPlaylist = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    setSaving(true);
    try {
      if (editingId) {
        await apiRequest(`/media/playlists/${editingId}`, { method: 'PATCH', body: form });
        addToast('Playlist updated.', 'success');
      } else {
        await apiRequest('/media/playlists', { method: 'POST', body: form });
        addToast('Playlist created.', 'success');
      }
      setForm({ title: '', description: '', level: 'All Levels' });
      setEditingId(null);
      await loadStudio();
      onChanged?.();
    } catch (err) {
      addToast(err?.message || 'Could not save playlist.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const deletePlaylist = async (id) => {
    if (!window.confirm('Delete this playlist? Your lessons will remain safe.')) return;
    try {
      await apiRequest(`/media/playlists/${id}`, { method: 'DELETE' });
      addToast('Playlist deleted.', 'success');
      await loadStudio();
      onChanged?.();
    } catch (err) {
      addToast(err?.message || 'Failed to delete playlist.', 'error');
    }
  };

  const assignPlaylist = async (itemId, playlistId, order = 0) => {
    try {
      await apiRequest(`/media/${itemId}/playlist`, {
        method: 'PATCH',
        body: { playlist_id: playlistId ? Number(playlistId) : null, playlist_order: Number(order) || 0 },
      });
      addToast('Updated playlist assignment.', 'success');
      await loadStudio();
      onChanged?.();
    } catch (err) {
      addToast(err?.message || 'Failed to update assignment.', 'error');
    }
  };

  const TypeIcon = ({ type }) =>
    type === 'pdf' ? <FileText size={14} /> : type === 'video' ? <Film size={14} /> : <Headphones size={14} />;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 90,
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
        style={{ width: '100%', maxWidth: 640, maxHeight: '88vh', overflowY: 'auto', padding: '1.25rem', borderRadius: 18 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.9rem' }}>
          <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: 8 }}>
            <ListMusic size={19} style={{ color: '#38BDF8' }} />
            My Playlists
          </h3>
          <button type="button" className="btn btn-outline" onClick={onClose} style={{ padding: '0.35rem 0.55rem' }}>
            <X size={16} />
          </button>
        </div>

        {(perms.is_suspended || !perms.can_create_playlists) && (
          <div style={{ marginBottom: 12, padding: '0.65rem 0.85rem', borderRadius: 10, background: 'rgba(239,68,68,0.14)', border: '1px solid rgba(239,68,68,0.35)', fontSize: '0.84rem', color: '#FCA5A5' }}>
            Playlist editing is currently restricted on your account.{perms.restriction_note ? ` Reason: ${perms.restriction_note}` : ''}
          </div>
        )}

        <div style={{ display: 'flex', gap: 8, marginBottom: '1rem' }}>
          <button
            type="button"
            className={`btn ${activeTab === 'playlists' ? 'btn-primary' : 'btn-outline'}`}
            style={{ padding: '0.4rem 0.85rem', fontSize: '0.83rem' }}
            onClick={() => setActiveTab('playlists')}
          >
            Playlists ({playlists.length})
          </button>
          <button
            type="button"
            className={`btn ${activeTab === 'assign' ? 'btn-primary' : 'btn-outline'}`}
            style={{ padding: '0.4rem 0.85rem', fontSize: '0.83rem' }}
            onClick={() => setActiveTab('assign')}
          >
            Organize My Content ({items.length})
          </button>
        </div>

        {loading ? (
          <div className="text-muted" style={{ padding: '2rem 0', textAlign: 'center', fontSize: '0.9rem' }}>Loading...</div>
        ) : activeTab === 'playlists' ? (
          <>
            {!perms.is_suspended && perms.can_create_playlists && (
              <form onSubmit={submitPlaylist} style={{ display: 'grid', gap: 8, padding: '0.85rem', borderRadius: 12, background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)', marginBottom: '1rem' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 140px', gap: 8 }}>
                  <input
                    className="input"
                    placeholder="Playlist title (e.g. IELTS Speaking Band 8)"
                    value={form.title}
                    onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                    required
                  />
                  <select className="input" value={form.level} onChange={(e) => setForm((f) => ({ ...f, level: e.target.value }))}>
                    {LEVELS.map((l) => <option key={l} value={l}>{l}</option>)}
                  </select>
                </div>
                <input
                  className="input"
                  placeholder="Short description (optional)"
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                />
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                  {editingId && (
                    <button type="button" className="btn btn-outline" onClick={() => { setEditingId(null); setForm({ title: '', description: '', level: 'All Levels' }); }}>
                      Cancel
                    </button>
                  )}
                  <button type="submit" className="btn btn-primary" disabled={saving}>
                    {editingId ? <Check size={15} /> : <Plus size={15} />}
                    {editingId ? 'Save Changes' : 'Create Playlist'}
                  </button>
                </div>
              </form>
            )}

            {playlists.length === 0 ? (
              <p className="text-muted" style={{ textAlign: 'center', fontSize: '0.88rem', padding: '1rem 0' }}>
                You haven&apos;t created any playlists yet.
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {playlists.map((pl) => (
                  <div key={pl.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, padding: '0.7rem 0.85rem', borderRadius: 12, background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)' }}>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>{pl.title}</div>
                      <div className="text-muted" style={{ fontSize: '0.78rem' }}>
                        {pl.level} · {pl.item_count || 0} item{Number(pl.item_count) === 1 ? '' : 's'}
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                      <button
                        type="button"
                        className="btn btn-outline"
                        style={{ padding: '0.32rem 0.5rem' }}
                        onClick={() => {
                          setEditingId(pl.id);
                          setForm({ title: pl.title || '', description: pl.description || '', level: pl.level || 'All Levels' });
                        }}
                        title="Edit playlist"
                      >
                        <Edit3 size={14} />
                      </button>
                      <button
                        type="button"
                        className="btn btn-outline"
                        style={{ padding: '0.32rem 0.5rem', color: '#F87171' }}
                        onClick={() => deletePlaylist(pl.id)}
                        title="Delete playlist"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        ) : (
          items.length === 0 ? (
            <p className="text-muted" style={{ textAlign: 'center', fontSize: '0.88rem', padding: '1rem 0' }}>
              You haven&apos;t uploaded any media items yet.
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {items.map((item) => (
                <div key={item.id} style={{ display: 'grid', gridTemplateColumns: '1fr 190px 72px', gap: 8, alignItems: 'center', padding: '0.65rem 0.8rem', borderRadius: 12, background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)' }}>
                  <div style={{ minWidth: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ opacity: 0.7 }}><TypeIcon type={item.media_type} /></span>
                    <span style={{ fontWeight: 600, fontSize: '0.86rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {item.title}
                    </span>
                  </div>
                  <select
                    className="input"
                    style={{ padding: '0.32rem 0.5rem', fontSize: '0.8rem' }}
                    value={item.playlist_id ? String(item.playlist_id) : ''}
                    onChange={(e) => assignPlaylist(item.id, e.target.value, item.playlist_order)}
                  >
                    <option value="">No playlist</option>
                    {playlists.map((pl) => <option key={pl.id} value={String(pl.id)}>{pl.title}</option>)}
                  </select>
                  <input
                    className="input"
                    type="number"
                    min="0"
                    title="Order"
                    style={{ padding: '0.32rem 0.45rem', fontSize: '0.8rem', textAlign: 'center' }}
                    defaultValue={item.playlist_order || 0}
                    onBlur={(e) => {
                      const next = Number(e.target.value) || 0;
                      if (next !== Number(item.playlist_order || 0)) {
                        assignPlaylist(item.id, item.playlist_id, next);
                      }
                    }}
                  />
                </div>
              ))}
            </div>
          )
        )}
      </div>
    </div>
  );
}
