const API_ORIGIN = (typeof window !== 'undefined' && window.ArticleApp) ? 'https://uzarticle.online' : '';
let csrfToken = '';

export function getDeviceId() {
  if (typeof window === 'undefined') return '';
  try {
    let did = localStorage.getItem('article_device_id') || '';
    if (!/^[a-zA-Z0-9_-]{8,64}$/.test(did)) {
      const rand = (window.crypto?.randomUUID?.() || (Date.now().toString(36) + Math.random().toString(36).slice(2))).replace(/[^a-zA-Z0-9_-]/g, '');
      did = `d_${rand}`.slice(0, 48);
      localStorage.setItem('article_device_id', did);
    }
    return did;
  } catch {
    return '';
  }
}

export function broadcastAuthChange(reason = 'sync') {
  if (typeof window === 'undefined') return;
  try {
    if ('BroadcastChannel' in window) {
      const ch = new BroadcastChannel('article_auth');
      ch.postMessage({ type: 'AUTH_CHANGED', reason, ts: Date.now() });
      ch.close();
    }
  } catch {}
  try {
    localStorage.setItem('article_auth_sync', `${reason}:${Date.now()}`);
  } catch {}
}

export function setCsrfToken(token) {
  csrfToken = token || '';
}

export function detectTvMode() {
  if (typeof window === 'undefined') return false;
  const params = new URLSearchParams(window.location.search);
  if (params.get('tv') === '1') {
    sessionStorage.setItem('article_tv_mode', '1');
    return true;
  }
  if (params.get('tv') === '0') {
    sessionStorage.removeItem('article_tv_mode');
    return false;
  }
  if (sessionStorage.getItem('article_tv_mode') === '1') return true;
  return /SmartTV|Tizen|Web0S|BRAVIA|AppleTV|FireTV|Android TV|GoogleTV|NetCast/i.test(navigator.userAgent);
}

async function ensureCsrf(force = false) {
  if (csrfToken && !force) return csrfToken;
  const res = await fetch(`${API_ORIGIN}/api/auth/csrf`, { credentials: 'include', cache: 'no-store' });
  const json = await res.json().catch(() => ({}));
  csrfToken = json?.data?.csrf_token || '';
  return csrfToken;
}

export async function apiRequest(path, options = {}, _retried = false) {
  const method = (options.method || 'GET').toUpperCase();
  const headers = { ...(options.headers || {}) };

  if (!(options.body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
  }
  if (detectTvMode()) {
    headers['X-Device-Mode'] = 'tv';
  }
  const did = getDeviceId();
  if (did) {
    headers['X-Device-Id'] = did;
  }
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
    headers['X-CSRF-Token'] = await ensureCsrf(false);
  }

  const res = await fetch(`${API_ORIGIN}/api${path}`, {
    ...options,
    method,
    headers,
    credentials: 'include',
    cache: 'no-store',
    body: options.body instanceof FormData
      ? options.body
      : options.body !== undefined
        ? JSON.stringify(options.body)
        : undefined,
  });

  const rawText = await res.text();
  let payload;
  try {
    payload = rawText ? JSON.parse(rawText) : null;
  } catch {
    const clean = rawText.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 140);
    payload = {
      success: false,
      error: {
        code: 'NON_JSON_RESPONSE',
        message: clean
          ? `Unexpected server response (HTTP ${res.status}): ${clean}`
          : `Unexpected server response (HTTP ${res.status}, empty body).`,
      },
    };
  }
  if (!payload || typeof payload !== 'object') {
    payload = {
      success: false,
      error: {
        code: 'EMPTY_RESPONSE',
        message: `Unexpected server response (HTTP ${res.status}).`,
      },
    };
  }

  if (!res.ok || !payload.success) {
    const code = payload?.error?.code || 'API_ERROR';
    if (res.status === 401 && code === 'SESSION_REVOKED' && typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('article:session-revoked', { detail: payload?.error?.message || '' }));
    }
    // Auto-refresh CSRF token and retry once (e.g. after logout or expired session)
    if (res.status === 403 && code === 'CSRF_INVALID' && !_retried && ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
      await ensureCsrf(true);
      return apiRequest(path, options, true);
    }
    const err = new Error(payload?.error?.message || 'Request failed');
    err.code = code;
    err.status = res.status;
    throw err;
  }

  if (['/auth/login', '/auth/register', '/auth/google', '/auth/telegram', '/auth/email/verify-code', '/auth/password/reset'].includes(path)) {
    csrfToken = '';
    try { await ensureCsrf(true); } catch {}
    broadcastAuthChange('login');
  }
  return payload.data;
}
