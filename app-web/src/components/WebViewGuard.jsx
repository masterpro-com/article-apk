import React, { useState, useMemo } from 'react';
import { useLocation } from 'react-router-dom';
import { ShieldAlert, Copy, Check, ExternalLink } from 'lucide-react';

function detectInAppWebView() {
  if (typeof navigator === 'undefined') return { isWebView: false, appName: '' };
  const ua = navigator.userAgent || '';

  if (/Telegram/i.test(ua) || (typeof window !== 'undefined' && Boolean(window.TelegramWebviewProxy))) {
    return { isWebView: true, appName: 'Telegram' };
  }
  if (/Instagram/i.test(ua)) return { isWebView: true, appName: 'Instagram' };
  if (/FBAN|FBAV|FB_IAB/i.test(ua)) return { isWebView: true, appName: 'Facebook' };
  if (/BytedanceWebview|musical_ly|TikTok/i.test(ua)) return { isWebView: true, appName: 'TikTok' };
  if (/Line\//i.test(ua)) return { isWebView: true, appName: 'Line' };
  if (/; wv\)/i.test(ua)) return { isWebView: true, appName: 'In-App Browser' };

  // iOS non-Safari embedded WebView
  const isIOS = /iPhone|iPad|iPod/i.test(ua);
  const isSafari = /Safari/i.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS/i.test(ua);
  const isKnownMobileBrowser = /CriOS|FxiOS|EdgiOS|OPiOS/i.test(ua);
  if (isIOS && !isSafari && !isKnownMobileBrowser) {
    return { isWebView: true, appName: 'In-App Browser' };
  }

  return { isWebView: false, appName: '' };
}

export function WebViewGuard({ children }) {
  const location = useLocation();
  const [dismissed, setDismissed] = useState(() => {
    try {
      return sessionStorage.getItem('article_webview_bypass') === '1';
    } catch {
      return false;
    }
  });
  const [copied, setCopied] = useState(false);

  const info = useMemo(() => detectInAppWebView(), []);
  const isMiniApp = location.pathname.startsWith('/miniapp');

  if (!info.isWebView || isMiniApp || dismissed) {
    return children;
  }

  const currentUrl = typeof window !== 'undefined' ? window.location.href : 'https://uzarticle.online';

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(currentUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // Fallback prompt
      window.prompt('Havolani nusxalab Safari/Chrome brauzerida oching:', currentUrl);
    }
  };

  const handleContinue = () => {
    try {
      sessionStorage.setItem('article_webview_bypass', '1');
    } catch {}
    setDismissed(true);
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'grid',
        placeItems: 'center',
        padding: '1.5rem',
        background: 'linear-gradient(135deg, #eff6ff 0%, #f8fafc 50%, #fef3c7 100%)',
      }}
    >
      <div
        className="card"
        style={{
          width: '100%',
          maxWidth: 430,
          padding: '2rem 1.5rem',
          textAlign: 'center',
          borderRadius: 24,
          boxShadow: '0 20px 50px rgba(15, 23, 42, 0.12)',
        }}
      >
        <div
          style={{
            width: 64,
            height: 64,
            borderRadius: 20,
            background: '#fef3c7',
            color: '#d97706',
            display: 'grid',
            placeItems: 'center',
            margin: '0 auto 1rem',
          }}
        >
          <ShieldAlert size={32} />
        </div>

        <h1 style={{ fontSize: '1.35rem', margin: '0 0 0.5rem', lineHeight: 1.25 }}>
          Brauzerda oching / Open in Browser
        </h1>
        <p className="text-muted" style={{ fontSize: '0.92rem', lineHeight: 1.55, margin: '0 0 1.25rem' }}>
          <strong>{info.appName}</strong> ichidagi brauzerda (WebView) Google va xavfsiz kirish tizimlari bloklanadi.
          Iltimos, havolani nusxalab <strong>Safari</strong> yoki <strong>Chrome</strong> orqali oching.
        </p>

        <div
          style={{
            background: '#f1f5f9',
            borderRadius: 12,
            padding: '0.6rem 0.8rem',
            fontSize: '0.8rem',
            color: '#334155',
            wordBreak: 'break-all',
            marginBottom: '1rem',
            fontFamily: 'monospace',
          }}
        >
          {currentUrl}
        </div>

        <div style={{ display: 'grid', gap: '0.6rem' }}>
          <button type="button" className="btn btn-primary" onClick={handleCopy}>
            {copied ? <Check size={16} /> : <Copy size={16} />}
            <span style={{ marginLeft: 6 }}>
              {copied ? 'Havola nusxalandi!' : 'Havolani nusxalash (Copy Link)'}
            </span>
          </button>

          <button type="button" className="btn btn-outline btn-sm" onClick={handleContinue}>
            <ExternalLink size={14} />
            <span style={{ marginLeft: 6 }}>Baribir davom etish (Email login)</span>
          </button>
        </div>

        <p className="text-muted" style={{ fontSize: '0.75rem', margin: '1rem 0 0' }}>
          Telegram ichida tezkor foydalanish uchun <strong>/miniapp</strong> bo‘limidan foydalaning.
        </p>
      </div>
    </div>
  );
}
