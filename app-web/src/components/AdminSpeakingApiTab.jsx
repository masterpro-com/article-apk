import React, { useEffect, useState, useCallback } from 'react';
import { Mic, Save, Trash2, CheckCircle2, AlertCircle, Eye, EyeOff, KeyRound, Cloud } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useToast } from '../context/ToastContext';

const DEFAULT_MODELS = {
  cloudflare: '@cf/openai/whisper-large-v3-turbo',
  groq: 'whisper-large-v3-turbo',
  openai: 'whisper-1',
};

export function AdminSpeakingApiTab() {
  const { addToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showKey, setShowKey] = useState(false);
  const [provider, setProvider] = useState('cloudflare');
  const [model, setModel] = useState(DEFAULT_MODELS.cloudflare);
  const [accountId, setAccountId] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [hasKey, setHasKey] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [keyPreview, setKeyPreview] = useState('');

  const loadConfig = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest('/admin/speaking-api');
      const p = ['cloudflare', 'openai', 'groq'].includes(res.provider) ? res.provider : 'groq';
      setProvider(p);
      setModel(res.model || DEFAULT_MODELS[p]);
      setAccountId(res.account_id || '');
      setHasKey(Boolean(res.has_key));
      setIsReady(Boolean(res.is_ready ?? res.has_key));
      setKeyPreview(res.key_preview || '');
    } catch (err) {
      addToast(err.message || 'Could not load Speaking API settings.', 'error');
    } finally {
      setLoading(false);
    }
  }, [addToast]);

  useEffect(() => {
    loadConfig();
  }, [loadConfig]);

  const handleProviderChange = (next) => {
    setProvider(next);
    setModel(DEFAULT_MODELS[next] || DEFAULT_MODELS.cloudflare);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await apiRequest('/admin/speaking-api', {
        method: 'PUT',
        body: {
          provider,
          model: model.trim() || DEFAULT_MODELS[provider],
          account_id: accountId.trim(),
          api_key: apiKey.trim(),
        },
      });
      setApiKey('');
      setAccountId(res.account_id || '');
      setHasKey(Boolean(res.has_key));
      setIsReady(Boolean(res.is_ready ?? res.has_key));
      setKeyPreview(res.key_preview || '');
      addToast('Speaking API settings saved!', 'success');
    } catch (err) {
      addToast(err.message || 'Could not save Speaking API settings.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleClearKey = async () => {
    if (!window.confirm('Remove the saved Speaking API key? Speaking will fall back to free browser Voice-to-Text.')) return;
    setSaving(true);
    try {
      const res = await apiRequest('/admin/speaking-api', {
        method: 'PUT',
        body: { provider, model, account_id: accountId, clear_key: true },
      });
      setHasKey(Boolean(res.has_key));
      setIsReady(Boolean(res.is_ready));
      setKeyPreview('');
      setApiKey('');
      addToast('Speaking API key removed.', 'info');
    } catch (err) {
      addToast(err.message || 'Could not remove API key.', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="card" style={{ padding: '1.25rem' }}>Loading Speaking API settings...</div>;
  }

  return (
    <div className="card" style={{ padding: '1.35rem', maxWidth: 680 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Mic size={20} color="#2563EB" />
          <h3 style={{ margin: 0 }}>API Key for Speaking (Whisper AI)</h3>
        </div>
        <span
          className="badge"
          style={{
            background: isReady ? '#dcfce7' : '#fef3c7',
            color: isReady ? '#166534' : '#92400e',
            fontWeight: 700,
            display: 'inline-flex',
            alignItems: 'center',
            gap: 4,
          }}
        >
          {isReady ? <><CheckCircle2 size={13} /> Active</> : <><AlertCircle size={13} /> Not configured</>}
        </span>
      </div>
      <p className="text-muted" style={{ fontSize: '0.88rem', marginBottom: '1rem' }}>
        Owner-only setting. Connect <strong>Cloudflare Workers AI</strong> (<code>~214 min/day free</code>, zero data retention), <strong>Groq Whisper</strong>, or <strong>OpenAI Whisper</strong> for accurate Speech-to-Text. If empty or limit is reached, Speaking automatically falls back to browser Voice-to-Text.
      </p>

      <form onSubmit={handleSave} style={{ display: 'grid', gap: '0.9rem' }}>
        <div>
          <label className="text-sm" style={{ fontWeight: 600 }}>Speech-to-Text Provider</label>
          <select
            className="select mt-2"
            value={provider}
            onChange={(e) => handleProviderChange(e.target.value)}
          >
            <option value="cloudflare">Cloudflare Workers AI (Whisper Large v3 Turbo — Free ~214 min/day)</option>
            <option value="groq">Groq Whisper (Free &amp; Ultra Fast)</option>
            <option value="openai">OpenAI Whisper</option>
          </select>
        </div>

        <div>
          <label className="text-sm" style={{ fontWeight: 600 }}>Model</label>
          <input
            className="input mt-2"
            value={model}
            onChange={(e) => setModel(e.target.value)}
            placeholder={DEFAULT_MODELS[provider]}
          />
          <div className="text-muted" style={{ fontSize: '0.78rem', marginTop: 4 }}>
            Default: <code>{DEFAULT_MODELS[provider]}</code>
          </div>
        </div>

        {provider === 'cloudflare' && (
          <div>
            <label className="text-sm" style={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: 5 }}>
              <Cloud size={14} /> Cloudflare Account ID
            </label>
            <input
              className="input mt-2"
              value={accountId}
              onChange={(e) => setAccountId(e.target.value)}
              placeholder="e.g. 9f8e7d6c5b4a32109f8e7d6c5b4a3210"
              autoComplete="off"
            />
            <div className="text-muted" style={{ fontSize: '0.78rem', marginTop: 4 }}>
              Found in the right sidebar of your Cloudflare Dashboard for <code>uzarticle.online</code>.
            </div>
          </div>
        )}

        <div>
          <label className="text-sm" style={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: 5 }}>
            <KeyRound size={14} /> {provider === 'cloudflare' ? 'Cloudflare API Token (Workers AI)' : 'API Key'}
          </label>
          {hasKey && (
            <div style={{ fontSize: '0.8rem', color: '#166534', marginTop: 4 }}>
              Saved key: <code>{keyPreview}</code> (leave blank to keep current key)
            </div>
          )}
          <div style={{ display: 'flex', gap: '0.45rem', alignItems: 'center', marginTop: 6 }}>
            <input
              className="input"
              type={showKey ? 'text' : 'password'}
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder={provider === 'groq' ? 'gsk_...' : provider === 'openai' ? 'sk-...' : 'Cloudflare Workers AI Token'}
              style={{ flex: 1 }}
              autoComplete="off"
            />
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => setShowKey((v) => !v)}
              title={showKey ? 'Hide key' : 'Show key'}
            >
              {showKey ? <EyeOff size={15} /> : <Eye size={15} />}
            </button>
          </div>
          <div className="text-muted" style={{ fontSize: '0.78rem', marginTop: 5 }}>
            {provider === 'cloudflare' ? (
              <>
                Create a token with <strong>Workers AI</strong> permission at{' '}
                <a href="https://dash.cloudflare.com/profile/api-tokens" target="_blank" rel="noreferrer" style={{ color: '#2563EB' }}>
                  dash.cloudflare.com/profile/api-tokens
                </a>
                .
              </>
            ) : provider === 'groq' ? (
              <>
                Get a free Groq key at{' '}
                <a href="https://console.groq.com/keys" target="_blank" rel="noreferrer" style={{ color: '#2563EB' }}>
                  console.groq.com/keys
                </a>
                .
              </>
            ) : (
              <>Get an OpenAI key from platform.openai.com/api-keys.</>
            )}
          </div>
        </div>

        <div style={{ display: 'flex', gap: '0.55rem', flexWrap: 'wrap', marginTop: 4 }}>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            <Save size={15} /> {saving ? 'Saving...' : 'Save Speaking API'}
          </button>
          {hasKey && (
            <button type="button" className="btn btn-outline" onClick={handleClearKey} disabled={saving}>
              <Trash2 size={15} /> Remove Key
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
