import React, { useEffect, useState, useCallback, useRef } from 'react';
import { Copy, Check, Sparkles, BookmarkPlus, Volume2, Share2, ScanText } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export function SelectionMenu() {
  const { user } = useAuth();
  const { addToast } = useToast();
  const [menu, setMenu] = useState(null); // { x, y, text, isShortWord, isMobile }
  const [copied, setCopied] = useState(false);
  const [saving, setSaving] = useState(false);
  const menuRef = useRef(null);
  const lastBlockRef = useRef(null);

  const hideMenu = useCallback(() => {
    setMenu(null);
    setCopied(false);
  }, []);

  const updateFromSelection = useCallback(() => {
    const path = window.location.pathname || '';
    if (path.startsWith('/miniapp') || path.startsWith('/oauth/authorize')) {
      setMenu(null);
      return;
    }

    const sel = window.getSelection();
    if (!sel || sel.isCollapsed) {
      setMenu(null);
      return;
    }

    const anchorEl = sel.anchorNode?.nodeType === 1 ? sel.anchorNode : sel.anchorNode?.parentElement;
    if (anchorEl && typeof anchorEl.closest === 'function') {
      if (anchorEl.closest('input, textarea, select, [contenteditable="true"], [data-no-selection-menu]')) {
        setMenu(null);
        return;
      }
      // Remember enclosing readable block for "Select All"
      lastBlockRef.current =
        anchorEl.closest('article, .reading-body, [data-article-body], .card, main, p') || anchorEl.parentElement;
    }

    const text = (sel.toString() || '').replace(/\s+/g, ' ').trim();
    if (text.length < 2 || text.length > 3000) {
      setMenu(null);
      return;
    }

    try {
      const range = sel.getRangeAt(0);
      const rect = range.getBoundingClientRect();
      if (!rect || (rect.width === 0 && rect.height === 0)) {
        setMenu(null);
        return;
      }

      const wordCount = text.split(' ').filter(Boolean).length;
      const isShortWord = wordCount <= 3 && text.length <= 45;
      const isMobile = window.innerWidth <= 768 || window.matchMedia?.('(pointer: coarse)')?.matches;

      const estWidth = isShortWord ? 340 : 286;
      const centerX = rect.left + rect.width / 2;
      const clampedX = Math.min(window.innerWidth - estWidth / 2 - 10, Math.max(estWidth / 2 + 10, centerX));

      // Desktop floats directly above/below selection;
      // Mobile docks cleanly above the bottom nav so it never collides with Android Chrome's white bar or handles.
      const placeAbove = rect.top > 76;
      const posY = placeAbove ? rect.top - 52 : rect.bottom + 14;

      setCopied(false);
      setMenu({
        x: clampedX,
        y: Math.min(window.innerHeight - 56, Math.max(10, posY)),
        text,
        isShortWord,
        isMobile,
      });
    } catch {
      setMenu(null);
    }
  }, []);

  useEffect(() => {
    let rafId = null;
    const scheduleInstant = () => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(updateFromSelection);
    };

    const handleContextMenu = (e) => {
      const target = e.target;
      if (!target || typeof target.closest !== 'function') return;
      if (target.closest('input, textarea, select, [contenteditable="true"], a')) return;
      // Block browser context menu so our custom dark menu takes precedence
      const sel = window.getSelection();
      if (sel && !sel.isCollapsed) {
        e.preventDefault();
        scheduleInstant();
      }
    };

    const handlePointerDown = (e) => {
      if (menuRef.current && menuRef.current.contains(e.target)) return;
      requestAnimationFrame(() => {
        const sel = window.getSelection();
        if (!sel || sel.isCollapsed) hideMenu();
      });
    };

    document.addEventListener('selectionchange', scheduleInstant);
    document.addEventListener('contextmenu', handleContextMenu);
    document.addEventListener('mousedown', handlePointerDown);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      document.removeEventListener('selectionchange', scheduleInstant);
      document.removeEventListener('contextmenu', handleContextMenu);
      document.removeEventListener('mousedown', handlePointerDown);
    };
  }, [updateFromSelection, hideMenu]);

  if (!menu) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(menu.text);
      setCopied(true);
      addToast('Copied!', 'success');
      setTimeout(() => hideMenu(), 400);
    } catch {
      addToast('Could not copy text.', 'error');
    }
  };

  const handleSelectAll = () => {
    try {
      const targetEl = lastBlockRef.current || document.querySelector('main') || document.body;
      const range = document.createRange();
      range.selectNodeContents(targetEl);
      const sel = window.getSelection();
      sel?.removeAllRanges();
      sel?.addRange(range);
      requestAnimationFrame(updateFromSelection);
    } catch {
      addToast('Could not select all text.', 'error');
    }
  };

  const handleSaveWord = async () => {
    if (!user) {
      addToast('Sign in to save words.', 'info');
      hideMenu();
      return;
    }
    setSaving(true);
    try {
      await apiRequest('/vocab/quick-save', {
        method: 'POST',
        body: {
          word: menu.text,
          context: menu.text,
          source: window.location.pathname.replace('/', '') || 'Article',
        },
      });
      addToast(`Saved "${menu.text}" to My Words!`, 'success');
      hideMenu();
    } catch (err) {
      addToast(err.message || 'Could not save word.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleAskAi = () => {
    const selected = menu.text;
    hideMenu();
    window.getSelection()?.removeAllRanges?.();
    if (!user) {
      addToast('Sign in to ask UzFPS AI.', 'info');
      return;
    }
    window.dispatchEvent(new CustomEvent('article:ask-ai', { detail: { text: selected } }));
  };

  const handleListen = () => {
    try {
      if (!('speechSynthesis' in window)) {
        addToast('Speech is not supported in this browser.', 'error');
        return;
      }
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(menu.text.slice(0, 350));
      utter.lang = 'en-US';
      utter.rate = 0.95;
      window.speechSynthesis.speak(utter);
    } catch {
      addToast('Could not play audio.', 'error');
    }
    hideMenu();
  };

  const handleShare = async () => {
    const shareText = `"${menu.text.slice(0, 280)}" — Article`;
    const shareUrl = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ text: shareText, url: shareUrl });
        hideMenu();
        return;
      } catch {
        // user canceled
      }
    }
    try {
      await navigator.clipboard.writeText(`${shareText}\n${shareUrl}`);
      addToast('Copied quote & link to share!', 'success');
    } catch {
      addToast('Could not share text.', 'error');
    }
    hideMenu();
  };

  const btnStyle = {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 5,
    padding: '7px 9px',
    border: 'none',
    background: 'transparent',
    color: '#F8FAFC',
    fontSize: 12,
    fontWeight: 600,
    cursor: 'pointer',
    whiteSpace: 'nowrap',
    borderRadius: 8,
    lineHeight: 1,
    flexShrink: 0,
  };

  const dividerStyle = {
    width: 1,
    height: 18,
    background: 'rgba(148, 163, 184, 0.28)',
    flexShrink: 0,
  };

  const containerStyle = menu.isMobile
    ? {
        position: 'fixed',
        left: '50%',
        bottom: 'calc(70px + env(safe-area-inset-bottom, 0px))',
        transform: 'translateX(-50%)',
        zIndex: 1300,
        display: 'inline-flex',
        alignItems: 'center',
        padding: '5px 6px',
        borderRadius: 999,
        background: 'rgba(15, 23, 42, 0.96)',
        backdropFilter: 'blur(14px)',
        WebkitBackdropFilter: 'blur(14px)',
        border: '1px solid rgba(255, 255, 255, 0.16)',
        boxShadow: '0 12px 32px rgba(2, 6, 23, 0.42)',
        maxWidth: 'calc(100vw - 16px)',
        overflowX: 'auto',
      }
    : {
        position: 'fixed',
        left: menu.x,
        top: menu.y,
        transform: 'translateX(-50%)',
        zIndex: 1300,
        display: 'inline-flex',
        alignItems: 'center',
        padding: '4px 5px',
        borderRadius: 999,
        background: 'rgba(15, 23, 42, 0.95)',
        backdropFilter: 'blur(12px)',
        WebkitBackdropFilter: 'blur(12px)',
        border: '1px solid rgba(255, 255, 255, 0.14)',
        boxShadow: '0 10px 28px rgba(2, 6, 23, 0.35)',
        maxWidth: 'calc(100vw - 16px)',
        overflowX: 'auto',
      };

  return (
    <div
      ref={menuRef}
      role="toolbar"
      aria-label="Selection actions"
      data-no-selection-menu="true"
      style={containerStyle}
      onMouseDown={(e) => e.preventDefault()}
    >
      <button type="button" style={btnStyle} onClick={handleCopy} title="Copy">
        {copied ? <Check size={14} color="#4ADE80" /> : <Copy size={14} />}
        <span>{copied ? 'Copied' : 'Copy'}</span>
      </button>

      <span style={dividerStyle} />
      <button type="button" style={btnStyle} onClick={handleSelectAll} title="Select All">
        <ScanText size={14} />
        <span>All</span>
      </button>

      {menu.isShortWord && user && (
        <>
          <span style={dividerStyle} />
          <button type="button" style={btnStyle} onClick={handleSaveWord} disabled={saving} title="Save word">
            <BookmarkPlus size={14} color="#38BDF8" />
            <span>{saving ? '...' : 'Save'}</span>
          </button>
        </>
      )}

      <span style={dividerStyle} />
      <button type="button" style={{ ...btnStyle, color: '#93C5FD' }} onClick={handleAskAi} title="Ask UzFPS AI">
        <Sparkles size={14} />
        <span>Ask AI</span>
      </button>

      <span style={dividerStyle} />
      <button type="button" style={btnStyle} onClick={handleListen} title="Listen">
        <Volume2 size={14} />
      </button>

      <span style={dividerStyle} />
      <button type="button" style={btnStyle} onClick={handleShare} title="Share">
        <Share2 size={14} />
      </button>
    </div>
  );
}
