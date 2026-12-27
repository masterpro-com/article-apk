import React, { useEffect, useState, useCallback } from 'react';
import { KeyRound, Plus, Trash2, Copy, Check, Power } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useToast } from '../context/ToastContext';

export function AdminOAuthTab() {
  const { addToast } = useToast();
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState('');
  const [redirectUri, setRedirectUri] = useState('https://kids.uzarticle.online/');
  const [newSecret, setNewSecret] = useState(null);
  const [copiedKey, setCopiedKey] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest('/admin/oauth-apps');
      setClients(res.clients || []);
    } catch (e) {
      addToast(e.message || 'Could not load OAuth apps.', 'error');
    } finally {
      setLoading(false);
    }
  }, [addToast]);

  useEffect(() => {
    load();
  }, [load]);

  const handleCopy = async (text, key) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      addToast('Copied!', 'success');
      setTimeout(() => setCopiedKey(''), 1800);
    } catch {
      addToast('Could not copy automatically.', 'error');
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    setNewSecret(null);
    try {
      const res = await apiRequest('/admin/oauth-apps', {
        method: 'POST',
        body: { name: name.trim(), redirect_uri: redirectUri.trim() },
      });
      setNewSecret(res.client);
      setName('');
      addToast('Connected app created! Save the client secret now.', 'success');
      load();
    } catch (err) {
      addToast(err.message || 'Failed to create app.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (c) => {
    try {
      await apiRequest(`/admin/oauth-apps/${c.id}`, {
        method: 'PATCH',
        body: { is_active: c.is_active ? 0 : 1 },
      });
      load();
    } catch (err) {
      addToast(err.message || 'Failed to update app.', 'error');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Revoke and delete this connected OAuth app?')) return;
    try {
      await apiRequest(`/admin/oauth-apps/${id}`, { method: 'DELETE' });
      addToast('App revoked.', 'success');
      load();
    } catch (err) {
      addToast(err.message || 'Failed to delete app.', 'error');
    }
  };

  return (
    <div style={{ display: 'grid', gap: '1rem' }}>
      <div className="card" style={{ padding: '1.25rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: '0.4rem' }}>
          <KeyRound size={20} color="#2563EB" />
          <h3 style={{ margin: 0 }}>Article OAuth / SSO (Owner Only)</h3>
        </div>
        <p className="text-muted" style={{ fontSize: '0.86rem', margin: '0 0 1rem' }}>
          Only the platform Owner (<code>super_admin</code>) can connect external apps like <strong>Article Kids</strong> to &ldquo;Continue with Article&rdquo;.
        </p>

        <form onSubmit={handleCreate} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.6rem', alignItems: 'end' }}>
          <div>
            <label className="text-sm">App Name</label>
            <input className="input mt-1" placeholder="e.g. Article Kids" value={name} onChange={(e) => setName(e.target.value)} required />
          </div>
          <div>
            <label className="text-sm">Allowed Redirect URI (https://)</label>
            <input className="input mt-1" placeholder="https://kids.uzarticle.online/" value={redirectUri} onChange={(e) => setRedirectUri(e.target.value)} required />
          </div>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            <Plus size={15} /> {saving ? 'Creating...' : 'Connect App'}
          </button>
        </form>

        {newSecret && (
          <div style={{ marginTop: '1rem', padding: '0.9rem', borderRadius: 12, background: '#fffbeb', border: '1px solid #fde68a', fontSize: '0.84rem' }}>
            <strong style={{ color: '#92400e' }}>Save this Client Secret now (shown only once!):</strong>
            <div style={{ marginTop: 6, fontFamily: 'monospace', wordBreak: 'break-all' }}>
              <div><strong>client_id:</strong> {newSecret.client_id}</div>
              <div><strong>client_secret:</strong> {newSecret.client_secret}</div>
            </div>
            <div style={{ marginTop: 8, display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => handleCopy(newSecret.client_id, 'new_cid')}>
                {copiedKey === 'new_cid' ? <Check size={13} /> : <Copy size={13} />} Copy client_id
              </button>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => handleCopy(newSecret.client_secret, 'new_sec')}>
                {copiedKey === 'new_sec' ? <Check size={13} /> : <Copy size={13} />} Copy client_secret
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="card" style={{ padding: '1.25rem' }}>
        <h3 style={{ marginBottom: '0.75rem' }}>Connected Apps</h3>
        {loading ? (
          <div className="text-muted">Loading...</div>
        ) : clients.length === 0 ? (
          <div className="text-muted">No connected apps yet. Add <strong>Article Kids</strong> above!</div>
        ) : (
          <div style={{ display: 'grid', gap: '0.75rem' }}>
            {clients.map((c) => {
              const authLink = `https://uzarticle.online/oauth/authorize?client_id=${encodeURIComponent(c.client_id)}&redirect_uri=${encodeURIComponent(c.redirect_uri)}&response_type=token`;
              return (
                <div key={c.id} style={{ padding: '0.9rem', borderRadius: 12, border: '1px solid var(--slate-200, #e2e8f0)', display: 'grid', gap: '0.45rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <strong>{c.name}</strong>
                      <span className="badge" style={{ background: c.is_active ? '#dcfce7' : '#fee2e2', color: c.is_active ? '#166534' : '#991b1b' }}>
                        {c.is_active ? 'Active' : 'Disabled'}
                      </span>
                    </div>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button type="button" className="btn btn-outline btn-sm" onClick={() => handleCopy(authLink, `link_${c.id}`)}>
                        {copiedKey === `link_${c.id}` ? <Check size={13} /> : <Copy size={13} />} Copy Login URL
                      </button>
                      <button type="button" className="btn btn-outline btn-sm" onClick={() => handleToggle(c)} title="Enable / Disable">
                        <Power size={14} />
                      </button>
                      <button type="button" className="btn btn-outline btn-sm" onClick={() => handleDelete(c.id)} title="Revoke">
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                  <div className="text-muted" style={{ fontSize: '0.78rem', fontFamily: 'monospace' }}>
                    client_id: {c.client_id}
                  </div>
                  <div className="text-muted" style={{ fontSize: '0.78rem' }}>
                    redirect_uri: {c.redirect_uri}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
