import React, { useEffect, useState, useRef, useCallback } from 'react';
import { Search, Send, Bot, Bell, User as UserIcon, Award, Sparkles, X, ArrowLeft, Info, Flame, MessageSquare, Megaphone, Languages, SmilePlus, Gift, Wallet, LifeBuoy } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { VerifiedBadge } from '../components/VerifiedBadge';
import { ActionAnim } from '../components/ActionAnim';
import { LoadingState } from '../components/UI';
import { FormattedMessage } from '../utils/formatMessage';
import { ChannelView } from '../components/ChannelView';
import { useSearchParams } from 'react-router-dom';
import { isUserPremium, getChatAccentObj, MESSAGE_EFFECTS, StatusIcon } from '../utils/premiumTheme';
import { FileText } from 'lucide-react';

export function ChatsPage() {
  const { user, publicConfig, isTvMode, refreshUser } = useAuth();
  const { addToast } = useToast();
  const [contacts, setContacts] = useState([]);
  const [search, setSearch] = useState('');
  const [active, setActive] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [sendAnimKey, setSendAnimKey] = useState(0);
  const [sendAnimActive, setSendAnimActive] = useState(false);
  const [profileModal, setProfileModal] = useState(null);
  const [viewGift, setViewGift] = useState(null);
  const [sendGiftModal, setSendGiftModal] = useState(false);
  const [giftBusy, setGiftBusy] = useState(false);
  const [giftForm, setGiftForm] = useState({ gift_type: 'gems', amount: 15, note: '' });

  const sendChatGift = async (e) => {
    e.preventDefault();
    if (!active || active.type !== 'user') return;
    setGiftBusy(true);
    try {
      const res = await apiRequest('/wallet/gift', {
        method: 'POST',
        body: {
          username: active.username,
          gift_type: giftForm.gift_type,
          amount: Number(giftForm.amount),
          note: giftForm.note,
        },
      });
      addToast(`Gift (${res.gift_title || ''}) sent!`, 'success');
      setSendGiftModal(false);
      setGiftForm({ gift_type: 'gems', amount: 15, note: '' });
      await refreshUser();
      const dmRes = await apiRequest(`/suhbat/direct?with=${active.id}`);
      setMessages(dmRes.messages || []);
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setGiftBusy(false);
    }
  };

  const handleViewGift = async (g, mine) => {
    setViewGift(g);
    if (!mine && !g.is_claimed && !isTvMode) {
      try {
        const res = await apiRequest(`/gifts/${g.id}/claim`, { method: 'POST', body: {} });
        setViewGift((prev) => (prev && prev.id === g.id ? { ...prev, is_claimed: true } : prev));
        setMessages((prev) => prev.map((m) => (m.gift?.id === g.id ? { ...m, gift: { ...m.gift, is_claimed: true } } : m)));
        await refreshUser();
        if (!res.already_claimed) {
          addToast(`Claimed +${res.amount} ${res.currency === 'coins' ? 'Coins 🪙' : 'Gems 💎'} to your balance!`, 'success');
        }
      } catch (err) {
        addToast(err.message || 'Could not claim gift', 'error');
      }
    }
  };
  const [loading, setLoading] = useState(true);
  const [isMobile, setIsMobile] = useState(() => (typeof window !== 'undefined' ? window.innerWidth < 768 : false));
  const [searchParams, setSearchParams] = useSearchParams();
  const hasPremium = isUserPremium(user);
  const myAccent = hasPremium ? getChatAccentObj(user?.chat_accent) : getChatAccentObj('blue');

  // AI Studio popup state
  const [studioOpen, setStudioOpen] = useState(false);
  const [studioStyle, setStudioStyle] = useState('friendly');
  const [studioPrompt, setStudioPrompt] = useState('');
  const [studioOutput, setStudioOutput] = useState('');
  const [studioBusy, setStudioBusy] = useState(false);

  // Message Effect & Reactions & AI Explain state
  const [selectedEffect, setSelectedEffect] = useState('');
  const [showEffects, setShowEffects] = useState(false);
  const [reactMenuMsgId, setReactMenuMsgId] = useState(null);
  const [explainMap, setExplainMap] = useState({});
  const [explainingId, setExplainingId] = useState(null);
  const [burstEffect, setBurstEffect] = useState(null);
  const bottomRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    const toUser = searchParams.get('to');
    const promptParam = searchParams.get('prompt');
    if (promptParam) {
      setInput(promptParam);
      setTimeout(() => inputRef.current?.focus(), 140);
    }
    if (toUser) {
      const target = toUser.replace(/^@/, '').toLowerCase();
      apiRequest(`/suhbat/contacts?q=${encodeURIComponent(target)}`).then((res) => {
        const list = res.contacts || [];
        let match = null;
        if (target === 'uzfps' || target === 'ai' || target === 'tutor') {
          match = list.find((c) => c.type === 'bot_uzfps') || {
            type: 'bot_uzfps',
            id: 'bot_uzfps',
            name: 'UzFPS AI',
            display_name: 'UzFPS AI',
            username: 'uzfps',
          };
        } else if ([
          'article', 'articlenews', 'articleplatform', 'articleai',
          'articlekids', 'kidsarticle', 'kidsarticleonline', 'articleonline', 'uzarticleonline',
        ].includes(target)) {
          match = list.find((c) => c.type === 'channel_news') || {
            id: 'channel_articlenews',
            type: 'channel_news',
            username: 'article',
            display_name: 'Article',
            role: 'channel',
            is_verified: true,
          };
        } else if (target === 'wallet') {
          match = list.find((c) => c.type === 'bot_wallet');
        } else if (target === 'support') {
          match = list.find((c) => c.type === 'bot_support');
        }
        if (!match) {
          match = list.find((c) => (c.username || '').toLowerCase() === target);
        }
        if (match) setActive(match);
      }).catch(() => {
        if (target === 'uzfps' || target === 'ai' || target === 'tutor') {
          setActive({
            type: 'bot_uzfps',
            id: 'bot_uzfps',
            name: 'UzFPS AI',
            display_name: 'UzFPS AI',
            username: 'uzfps',
          });
        }
      });
      searchParams.delete('to');
      searchParams.delete('prompt');
      setSearchParams(searchParams, { replace: true });
    } else if (promptParam) {
      searchParams.delete('prompt');
      setSearchParams(searchParams, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const loadContacts = useCallback(async (qValue = search) => {
    try {
      const res = await apiRequest(`/suhbat/contacts?q=${encodeURIComponent(qValue)}`);
      setContacts(res.contacts || []);
    } catch (err) {
      addToast(err.message || 'Failed to load chats', 'error');
    } finally {
      setLoading(false);
    }
  }, [search, addToast]);

  useEffect(() => {
    const t = setTimeout(() => { loadContacts(search); }, search ? 180 : 0);
    return () => clearTimeout(t);
  }, [search, loadContacts]);

  const loadThread = useCallback(async () => {
    if (!active || active.type === 'channel_news') return;
    try {
      if (active.type === 'bot_article') {
        const res = await apiRequest('/suhbat/article');
        setMessages(res.notifications || []);
      } else if (active.type === 'bot_wallet') {
        const res = await apiRequest('/suhbat/wallet');
        setMessages(res.messages || []);
      } else if (active.type === 'bot_support') {
        const res = await apiRequest('/suhbat/support');
        setMessages(res.messages || []);
      } else if (active.type === 'bot_uzfps') {
        const res = await apiRequest('/suhbat/ai');
        setMessages(res.messages || []);
      } else {
        const res = await apiRequest(`/suhbat/direct?with=${active.id}`);
        setMessages(res.messages || []);
      }
    } catch {
      // ignore transient poll errors
    }
  }, [active]);

  useEffect(() => {
    loadThread();
    if (active?.type === 'user') {
      const timer = setInterval(() => {
        if (!document.hidden) loadThread();
      }, 4500);
      return () => clearInterval(timer);
    }
  }, [active, loadThread]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const openChat = (contact) => {
    setActive(contact);
    setMessages([]);
    if (search.trim()) {
      setSearch('');
    }
  };

  const sendMessage = async (e) => {
    e.preventDefault();
    if (!input.trim() || sending || isTvMode || !active) return;
    const text = input.trim();
    setInput('');
    setSending(true);
    setSendAnimKey((k) => k + 1);
    setSendAnimActive(true);
    setTimeout(() => setSendAnimActive(false), 1500);
    try {
      if (active.type === 'bot_article') {
        const res = await apiRequest('/suhbat/article/command', { method: 'POST', body: { command: text } });
        setMessages(res.notifications || []);
      } else if (active.type === 'bot_wallet') {
        setMessages((prev) => [...prev, { id: Date.now(), role: 'user', content: text }]);
        const res = await apiRequest('/suhbat/wallet/command', { method: 'POST', body: { command: text } });
        setMessages((prev) => [...prev, { id: Date.now() + 1, role: 'assistant', content: res.reply }]);
      } else if (active.type === 'bot_support') {
        setMessages((prev) => [...prev, { id: Date.now(), role: 'user', message: text }]);
        const res = await apiRequest('/suhbat/support', { method: 'POST', body: { message: text } });
        setMessages((prev) => [...prev, { id: Date.now() + 1, role: 'assistant', message: res.reply }]);
      } else if (active.type === 'bot_uzfps') {
        setMessages((prev) => [...prev, { id: Date.now(), role: 'user', content: text }]);
        const res = await apiRequest('/suhbat/ai', { method: 'POST', body: { message: text } });
        setMessages((prev) => [...prev, { id: Date.now() + 1, role: 'assistant', content: res.reply }]);
      } else {
        const eff = hasPremium ? selectedEffect : '';
        await apiRequest('/suhbat/direct', { method: 'POST', body: { receiver_id: active.id, message: text, effect: eff } });
        if (eff) {
          setBurstEffect(eff);
          setTimeout(() => setBurstEffect(null), 1600);
          setSelectedEffect('');
        }
        await loadThread();
      }
      loadContacts('');
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSending(false);
    }
  };

  const runAiStudio = async () => {
    setStudioBusy(true);
    try {
      const res = await apiRequest('/suhbat/ai-studio', {
        method: 'POST',
        body: { draft: input, style: studioStyle, prompt: studioPrompt },
      });
      setStudioOutput(res.result || '');
    } catch (err) {
      addToast(err.message || 'AI Studio error', 'error');
    } finally {
      setStudioBusy(false);
    }
  };

  const explainMessage = async (msg, idx) => {
    if (!hasPremium) {
      addToast('Tezkor AI Tarjima va Izoh faqat Premium foydalanuvchilar uchun.', 'info');
      return;
    }
    setExplainingId(msg.id);
    try {
      const ctxMsgs = messages.slice(Math.max(0, idx - 3), idx).map((m) => m.message || m.content || '');
      const res = await apiRequest('/suhbat/ai-explain', {
        method: 'POST',
        body: { text: msg.message, context: ctxMsgs },
      });
      setExplainMap((prev) => ({ ...prev, [msg.id]: res }));
    } catch (err) {
      addToast(err.message || 'Could not translate message', 'error');
    } finally {
      setExplainingId(null);
    }
  };

  const reactDm = async (msgId, emoji) => {
    if (isTvMode) return;
    try {
      await apiRequest(`/suhbat/direct/${msgId}/react`, { method: 'POST', body: { emoji } });
      setReactMenuMsgId(null);
      await loadThread();
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const runBotCmd = async (cmd) => {
    if (isTvMode) return;
    try {
      const res = await apiRequest('/suhbat/article/command', { method: 'POST', body: { command: cmd } });
      setMessages(res.notifications || []);
      loadContacts('');
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const runWalletCmd = async (cmd) => {
    if (isTvMode) return;
    setMessages((prev) => [...prev, { id: Date.now(), role: 'user', content: cmd }]);
    try {
      const res = await apiRequest('/suhbat/wallet/command', { method: 'POST', body: { command: cmd } });
      setMessages((prev) => [...prev, { id: Date.now() + 1, role: 'assistant', content: res.reply }]);
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const runSupportCmd = async (cmd) => {
    if (isTvMode) return;
    setMessages((prev) => [...prev, { id: Date.now(), role: 'user', message: cmd }]);
    try {
      const res = await apiRequest('/suhbat/support', { method: 'POST', body: { message: cmd } });
      setMessages((prev) => [...prev, { id: Date.now() + 1, role: 'assistant', message: res.reply }]);
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  if (loading) return <LoadingState />;

  const renderAvatar = (c, size = 40) => {
    if (c.type === 'channel_news') {
      return <div className="brand-mark" style={{ width: size, height: size, borderRadius: '50%', background: '#1d4ed8', flexShrink: 0 }}><Megaphone size={Math.round(size * 0.45)} /></div>;
    }
    if (c.type === 'bot_article') {
      return <div className="brand-mark" style={{ width: size, height: size, borderRadius: '50%', flexShrink: 0 }}><Bell size={Math.round(size * 0.45)} /></div>;
    }
    if (c.type === 'bot_wallet') {
      return <div className="brand-mark" style={{ width: size, height: size, borderRadius: '50%', background: '#059669', flexShrink: 0 }}><Wallet size={Math.round(size * 0.45)} /></div>;
    }
    if (c.type === 'bot_support') {
      return <div className="brand-mark" style={{ width: size, height: size, borderRadius: '50%', background: '#0284C7', flexShrink: 0 }}><LifeBuoy size={Math.round(size * 0.45)} /></div>;
    }
    if (c.type === 'bot_uzfps') {
      return publicConfig.ai_logo_url ? (
        <img src={publicConfig.ai_logo_url} alt="UzFPS AI" style={{ width: size, height: size, borderRadius: '50%', objectFit: 'cover', flexShrink: 0 }} />
      ) : (
        <div className="brand-mark" style={{ width: size, height: size, borderRadius: '50%', background: 'var(--navy-900)', flexShrink: 0 }}><Bot size={Math.round(size * 0.45)} /></div>
      );
    }
    return c.avatar_url ? (
      <img src={c.avatar_url} alt={c.display_name} style={{ width: size, height: size, borderRadius: '50%', objectFit: 'cover', flexShrink: 0 }} />
    ) : (
      <div className="brand-mark" style={{ width: size, height: size, borderRadius: '50%', flexShrink: 0 }}><UserIcon size={Math.round(size * 0.45)} /></div>
    );
  };

  const roleLabel = (role) => {
    if (role === 'super_admin') return 'Owner';
    if (role === 'admin') return 'Admin';
    if (role === 'teacher') return 'Teacher';
    if (role === 'system') return 'System Bot';
    if (role === 'ai') return 'AI Mentor';
    if (role === 'channel') return 'Official Channel';
    return role;
  };

  const showListPane = !isMobile || !active;
  const showChatPane = !isMobile || !!active;

  return (
    <div
      className="grid"
      style={{
        gridTemplateColumns: isMobile ? '1fr' : 'minmax(270px, 320px) 1fr',
        gap: '1rem',
        alignItems: 'start',
      }}
    >
      {/* Contacts & Search */}
      {showListPane && (
        <div className="card" style={{ padding: '0.85rem' }}>
          <div className="flex items-center gap-2 mb-3" style={{ position: 'relative' }}>
            <Search size={16} color="#64748B" style={{ flexShrink: 0 }} />
            <input
              className="input"
              placeholder="Search @uzfps, @article, @wallet, @support..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748B', padding: 4 }}
                aria-label="Clear search"
              >
                <X size={15} />
              </button>
            )}
          </div>

          {search.trim() !== '' && (
            <div className="text-muted mb-2" style={{ fontSize: '0.75rem', paddingLeft: 4 }}>
              Search results ({contacts.length})
            </div>
          )}

          <div className="grid" style={{ gap: '0.35rem', maxHeight: '65vh', overflowY: 'auto' }}>
            {contacts.length === 0 ? (
              <div className="text-muted" style={{ padding: '1.5rem 0.75rem', textAlign: 'center', fontSize: '0.88rem' }}>
                {search.trim() ? (
                  <>No users or bots found for &ldquo;{search}&rdquo;.</>
                ) : (
                  <div className="grid" style={{ gap: '0.65rem' }}>
                    <MessageSquare size={28} style={{ margin: '0 auto', opacity: 0.45 }} />
                    <div>No active chats yet. Search above to message <strong>@uzfps</strong>, <strong>@article</strong>, Teachers, or Admins.</div>
                    <div className="flex gap-2" style={{ justifyContent: 'center', flexWrap: 'wrap' }}>
                      <button type="button" className="btn btn-outline btn-sm" onClick={() => setSearch('@article')}>@article</button>
                      <button type="button" className="btn btn-outline btn-sm" onClick={() => setSearch('@uzfps')}>@uzfps</button>
                      <button type="button" className="btn btn-outline btn-sm" onClick={() => setSearch('@support')}>@support</button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              contacts.map((c) => {
                const isSel = active?.id === c.id;
                return (
                  <button
                    key={c.id}
                    onClick={() => openChat(c)}
                    style={{
                      display: 'flex', alignItems: 'center', gap: '0.65rem', padding: '0.6rem',
                      borderRadius: 10, border: 'none', cursor: 'pointer', textAlign: 'left',
                      background: isSel ? 'var(--sky-100)' : 'transparent',
                    }}
                  >
                    {renderAvatar(c)}
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div className="flex items-center gap-1" style={{ fontWeight: 600, fontSize: '0.9rem', color: 'var(--navy-900)' }}>
                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.display_name}</span>
                        {c.is_verified && <VerifiedBadge size={14} />}<StatusIcon user={c} size={14} />
                      </div>
                      <div className="text-muted" style={{ fontSize: '0.76rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {c.last_message ? c.last_message : (c.username ? `@${c.username} · ${roleLabel(c.role)}` : roleLabel(c.role))}
                      </div>
                    </div>
                    {c.unread_count > 0 && <span className="badge badge-blue">{c.unread_count}</span>}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* Active Chat Window */}
      {showChatPane && (
        <div className="chat-fullscreen-pane" style={{ display: 'flex', flexDirection: 'column', height: isMobile ? 'calc(100dvh - 122px)' : 'calc(100dvh - 58px)', width: '100%', padding: 0, overflow: 'hidden', borderRadius: 0, border: 'none', boxShadow: 'none', background: 'var(--bg-surface, #ffffff)' }}>
          {active ? (
            active.type === 'channel_news' ? (
              <div style={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
                <ChannelView onBack={() => setActive(null)} />
              </div>
            ) : (
            <>
              <div
                style={{
                  padding: '0.75rem 1rem',
                  borderBottom: '1px solid var(--slate-200)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '0.5rem',
                }}
              >
                <div className="flex items-center gap-2" style={{ minWidth: 0, flex: 1 }}>
                  <button
                    type="button"
                    onClick={() => setActive(null)}
                    className="btn btn-outline btn-sm"
                    style={{ padding: '0.35rem 0.5rem', flexShrink: 0 }}
                    title="Back to chats"
                    aria-label="Back to chats"
                  >
                    <ArrowLeft size={16} />
                  </button>
                  <div
                    onClick={() => setProfileModal(active)}
                    className="flex items-center gap-2"
                    style={{ cursor: 'pointer', minWidth: 0, flex: 1 }}
                  >
                    {renderAvatar(active, 38)}
                    <div style={{ minWidth: 0 }}>
                      <div className="flex items-center gap-1" style={{ fontWeight: 700 }}>
                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{active.display_name}</span>
                        {active.is_verified && <VerifiedBadge size={15} />}<StatusIcon user={active} size={16} />
                        {['admin', 'super_admin'].includes(active.role) && <span className="badge badge-navy" style={{ marginLeft: 4 }}>Admin</span>}
                        {active.role === 'teacher' && <span className="badge badge-blue" style={{ marginLeft: 4 }}>Teacher</span>}
                      </div>
                      <div className="text-muted" style={{ fontSize: '0.76rem' }}>
                        {active.username ? `@${active.username} · Tap for profile` : 'Official notification bot · Tap for info'}
                      </div>
                    </div>
                  </div>
                </div>
                {active.type === 'user' && !isTvMode && (
                  <button
                    type="button"
                    onClick={() => setSendGiftModal(true)}
                    className="btn btn-outline btn-sm"
                    style={{ padding: '0.35rem 0.55rem', flexShrink: 0, color: '#D97706', borderColor: '#FDE68A', background: '#FFFBEB' }}
                    title="Send Gift"
                    aria-label="Send Gift"
                  >
                    <Gift size={16} />
                  </button>
                )}
                                <button
                  type="button"
                  onClick={() => setProfileModal(active)}
                  className="btn btn-outline btn-sm"
                  style={{ padding: '0.35rem 0.5rem', flexShrink: 0 }}
                  title="View profile"
                  aria-label="View profile"
                >
                  <Info size={16} />
                </button>
              </div>

              {(
              <div className="tg-pattern-bg" style={{ flex: 1, overflowY: 'auto', padding: '1rem', display: 'flex', flexDirection: 'column', gap: '0.65rem', backgroundColor: 'rgba(148, 163, 184, 0.08)', backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120' viewBox='0 0 120 120'%3E%3Cg fill='none' stroke='%2364748b' stroke-opacity='0.14' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M18 22l12-6-4 14-3-5z'/%3E%3Cpath d='M72 18h14a4 4 0 0 1 4 4v9a4 4 0 0 1-4 4H77l-5 4v-4h0a4 4 0 0 1-4-4v-9a4 4 0 0 1 4-4z'/%3E%3Ccircle cx='34' cy='76' r='7'/%3E%3Cpath d='M34 69v-3M34 86v-3M27 76h-3M44 76h-3'/%3E%3Cpath d='M86 72l2.5 5 5.5.8-4 3.9.9 5.5-4.9-2.6-4.9 2.6.9-5.5-4-3.9 5.5-.8z'/%3E%3Cpath d='M18 102c5-4 11-4 16 0v10c-5-3-11-3-16 0zM34 102c5-4 11-4 16 0v10c-5-3-11-3-16 0z'/%3E%3Cpath d='M92 48a5 5 0 1 1-10 0c0-3 2-5 5-5s5 2 5 5zM84 53v4h6v-4'/%3E%3C/g%3E%3C/svg%3E\")", backgroundRepeat: 'repeat', backgroundSize: '120px 120px' }}>
                {active.type === 'bot_article' && messages.length === 0 && (
                  <div className="text-muted" style={{ margin: 'auto', textAlign: 'center' }}>
                    Welcome to <strong>Article</strong> system notifications. Use <code>/stats</code> or <code>/help</code> below.
                  </div>
                )}

                {active.type === 'bot_wallet' && messages.length === 0 && (
                  <div className="text-muted" style={{ margin: 'auto', textAlign: 'center', maxWidth: 340 }}>
                    Welcome to <strong>@wallet</strong>! Check your Gems, Coins, Premium status, Gifts, or Transactions using the commands below.
                  </div>
                )}

                {active.type === 'bot_support' && messages.length === 0 && (
                  <div className="text-muted" style={{ margin: 'auto', textAlign: 'center', maxWidth: 340 }}>
                    Hi! I am <strong>Article Support</strong> (@support). Ask any question or tap <code>/faq</code>, <code>/contact</code>, or <code>/bug</code> below.
                  </div>
                )}

                {active.type === 'bot_uzfps' && messages.length === 0 && (
                  <div className="text-muted" style={{ margin: 'auto', textAlign: 'center', maxWidth: 340 }}>
                    Salom! Men <strong>UzFPS AI</strong> (@uzfps). IELTS, Reading, Writing, Vocabulary yoki Grammar boʻyicha savolingizni yozing.
                  </div>
                )}

                {active.type === 'user' && messages.length === 0 && (
                  <div className="text-muted" style={{ margin: 'auto', textAlign: 'center' }}>
                    Start a conversation with <strong>{active.display_name}</strong>.
                  </div>
                )}

                {active.type === 'bot_article' && messages.map((n) => (
                  <div key={n.id} style={{ alignSelf: 'flex-start', maxWidth: '88%', background: 'var(--slate-100)', padding: '0.8rem 1rem', borderRadius: 12 }}>
                    <strong style={{ fontSize: '0.9rem', color: 'var(--navy-900)', display: 'block', marginBottom: 4 }}>{n.title}</strong>
                    {n.image_url && (
                      <img src={n.image_url} alt={n.title} style={{ width: '100%', maxHeight: 280, objectFit: 'cover', borderRadius: 8, marginBottom: '0.5rem' }} />
                    )}
                    {n.body && (
                      <div style={{ fontSize: '0.88rem' }}>
                        <FormattedMessage content={n.body} />
                      </div>
                    )}
                    {n.file_url && (
                      <a
                        href={n.file_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-2"
                        style={{ marginTop: '0.5rem', padding: '0.45rem 0.65rem', background: '#fff', borderRadius: 8, border: '1px solid var(--slate-200)', color: 'var(--navy-900)', fontSize: '0.82rem', textDecoration: 'none' }}
                      >
                        <FileText size={15} color="#2563EB" />
                        <span>{n.file_name || 'Attached File'}</span>
                      </a>
                    )}
                  </div>
                ))}

                {active.type === 'bot_wallet' && messages.map((m) => (
                  <div key={m.id} style={{
                    alignSelf: m.role === 'user' ? 'flex-end' : 'flex-start',
                    maxWidth: '85%', padding: '0.7rem 0.95rem', borderRadius: 12,
                    background: m.role === 'user' ? '#059669' : 'var(--slate-100)',
                    color: m.role === 'user' ? '#fff' : 'var(--slate-900)',
                    fontSize: '0.9rem', whiteSpace: 'pre-wrap',
                  }}>
                    {m.title && <strong style={{ display: 'block', marginBottom: 4 }}>{m.title}</strong>}
                    {m.content}
                  </div>
                ))}

                {active.type === 'bot_support' && messages.map((m) => (
                  <div key={m.id} style={{
                    alignSelf: m.role === 'user' ? 'flex-end' : 'flex-start',
                    maxWidth: '85%', padding: '0.7rem 0.95rem', borderRadius: 12,
                    background: m.role === 'user' ? '#0284C7' : 'var(--slate-100)',
                    color: m.role === 'user' ? '#fff' : 'var(--slate-900)',
                    fontSize: '0.9rem',
                  }}>
                    {m.role === 'assistant' ? <FormattedMessage content={m.message || ''} /> : m.message}
                  </div>
                ))}

                {active.type === 'bot_uzfps' && messages.map((m) => (
                  <div key={m.id} style={{
                    alignSelf: m.role === 'user' ? 'flex-end' : 'flex-start',
                    maxWidth: '85%', padding: '0.7rem 0.95rem', borderRadius: 12,
                    background: m.role === 'user' ? 'var(--navy-900)' : 'var(--slate-100)',
                    color: m.role === 'user' ? '#fff' : 'var(--slate-900)',
                    fontSize: '0.9rem',
                  }}>
                    {m.role === 'assistant' ? <FormattedMessage content={m.content} onPollPick={(opt) => setInput(`My answer: ${opt}`)} /> : m.content}
                  </div>
                ))}

                {burstEffect && (
                  <div style={{ position: 'sticky', top: 8, zIndex: 10, textAlign: 'center', fontSize: '1.8rem', pointerEvents: 'none', animation: 'pulse 0.6s ease-in-out infinite' }}>
                    {(MESSAGE_EFFECTS.find((ef) => ef.key === burstEffect)?.icon || '✨').repeat(5)}
                  </div>
                )}

                {active.type === 'user' && messages.map((m, idx) => {
                  const mine = Number(m.sender_id) === Number(user?.id);
                  if (m.message_type === 'gift' && m.gift) {
                    const g = m.gift;
                    return (
                      <div key={m.id} style={{ alignSelf: 'center', width: '100%', maxWidth: 320, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.45rem', margin: '0.5rem 0' }}>
                        <div style={{
                          padding: '0.25rem 0.85rem',
                          borderRadius: 999,
                          background: 'rgba(15, 23, 42, 0.72)',
                          color: '#F8FAFC',
                          fontSize: '0.76rem',
                          fontWeight: 600,
                        }}>
                          {mine ? `You sent ${g.gift_title || g.gems_value + ' Gems'}` : `${g.sender_name || '@' + g.sender_username} sent you ${g.gift_title || 'a gift'}`}
                        </div>
                        <div style={{
                          width: '100%',
                          padding: '1.25rem 1rem',
                          borderRadius: 18,
                          background: 'linear-gradient(155deg, rgba(15, 23, 42, 0.92), rgba(30, 58, 138, 0.88))',
                          color: '#FFFFFF',
                          textAlign: 'center',
                          boxShadow: '0 10px 28px rgba(15, 23, 42, 0.2)',
                          border: '1px solid rgba(255,255,255,0.16)',
                        }}>
                          {publicConfig?.brand_logo_url ? (
                            <img
                              src={publicConfig.brand_logo_url}
                              alt="Article"
                              style={{ width: 54, height: 54, borderRadius: 14, objectFit: 'cover', margin: '0 auto 0.55rem', display: 'block', border: '2px solid rgba(255,255,255,0.28)' }}
                            />
                          ) : (
                            <div style={{ width: 54, height: 54, borderRadius: 14, background: 'linear-gradient(135deg, #2563EB, #38BDF8)', color: '#fff', display: 'grid', placeItems: 'center', fontWeight: 900, fontSize: '1.6rem', margin: '0 auto 0.55rem', border: '2px solid rgba(255,255,255,0.28)' }}>
                              A
                            </div>
                          )}
                          <div style={{ fontSize: '1.05rem', fontWeight: 800, marginBottom: '0.25rem' }}>
                            {g.gift_title} {g.gift_type === 'coins' ? '🪙' : '💎'}
                          </div>
                          <div style={{ fontSize: '0.84rem', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 6, justifyContent: 'center', flexWrap: 'wrap' }}>
                            <span>From:</span>
                            {g.sender_avatar && (
                              <img src={g.sender_avatar} alt="" style={{ width: 18, height: 18, borderRadius: '50%', objectFit: 'cover' }} />
                            )}
                            <span>{g.sender_name || '@' + g.sender_username}</span>
                          </div>
                          <div style={{ fontSize: '0.78rem', color: g.is_claimed ? '#86EFAC' : '#FDE68A', marginTop: '0.35rem', lineHeight: 1.4 }}>
                            {g.is_claimed
                              ? 'Claimed ✓'
                              : (mine ? 'Waiting for recipient to claim' : 'Tap View to claim to your balance')}
                          </div>
                          {g.note && (
                            <div style={{ marginTop: '0.45rem', padding: '0.35rem 0.6rem', borderRadius: 8, background: 'rgba(255,255,255,0.12)', fontSize: '0.8rem', fontStyle: 'italic' }}>
                              "{g.note}"
                            </div>
                          )}
                          <button
                            type="button"
                            onClick={() => handleViewGift(g, mine)}
                            style={{
                              marginTop: '0.75rem',
                              padding: '0.38rem 1.25rem',
                              borderRadius: 999,
                              border: 'none',
                              background: !mine && !g.is_claimed ? '#2563EB' : 'rgba(255,255,255,0.22)',
                              color: '#FFFFFF',
                              fontWeight: 700,
                              fontSize: '0.82rem',
                              cursor: 'pointer',
                            }}
                          >
                            {!mine && !g.is_claimed ? 'View & Claim' : 'View'}
                          </button>
                        </div>
                      </div>
                    );
                  }
                  const bubbleBg = mine
                    ? (hasPremium ? myAccent.bg : 'var(--blue-600)')
                    : 'var(--slate-100)';
                  const effObj = m.effect ? MESSAGE_EFFECTS.find((ef) => ef.key === m.effect) : null;
                  const exp = explainMap[m.id];

                  return (
                    <div key={m.id} style={{ alignSelf: mine ? 'flex-end' : 'flex-start', maxWidth: '82%', display: 'flex', flexDirection: 'column', alignItems: mine ? 'flex-end' : 'flex-start' }}>
                      <div
                        onClick={() => {
                          if (effObj) {
                            setBurstEffect(effObj.key);
                            setTimeout(() => setBurstEffect(null), 1400);
                          }
                        }}
                        style={{
                          padding: '0.65rem 0.95rem',
                          borderRadius: 14,
                          background: bubbleBg,
                          color: mine ? '#fff' : 'var(--slate-900)',
                          whiteSpace: 'pre-wrap',
                          fontSize: '0.9rem',
                          cursor: effObj ? 'pointer' : 'default',
                          boxShadow: effObj ? '0 4px 14px rgba(37,99,235,0.22)' : undefined,
                        }}
                      >
                        {effObj && <span style={{ marginRight: 6 }}>{effObj.icon}</span>}
                        {m.message}
                      </div>

                      {/* Reactions + Quick Actions Row */}
                      <div className="flex items-center gap-1 mt-1" style={{ flexWrap: 'wrap' }}>
                        {(m.reactions || []).map((r) => (
                          <button
                            key={r.emoji}
                            type="button"
                            onClick={() => reactDm(m.id, r.emoji)}
                            style={{
                              padding: '0.1rem 0.4rem',
                              borderRadius: 999,
                              fontSize: '0.75rem',
                              border: `1px solid ${r.mine ? '#2563EB' : '#CBD5E1'}`,
                              background: r.mine ? '#DBEAFE' : '#F8FAFC',
                              cursor: 'pointer',
                            }}
                          >
                            {r.emoji} {r.count}
                          </button>
                        ))}
                        {!isTvMode && (
                          <>
                            <button
                              type="button"
                              title="React"
                              onClick={() => setReactMenuMsgId(reactMenuMsgId === m.id ? null : m.id)}
                              style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#94A3B8', padding: '0.1rem 0.25rem' }}
                            >
                              <SmilePlus size={14} />
                            </button>
                            <button
                              type="button"
                              title="Translate & Explain (Premium)"
                              onClick={() => explainMessage(m, idx)}
                              disabled={explainingId === m.id}
                              style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6366F1', padding: '0.1rem 0.25rem', display: 'inline-flex', alignItems: 'center', gap: 2, fontSize: '0.72rem' }}
                            >
                              <Languages size={13} /> {explainingId === m.id ? '...' : ''}
                            </button>
                          </>
                        )}
                      </div>

                      {reactMenuMsgId === m.id && (
                        <div className="flex gap-1 mt-1" style={{ background: '#fff', border: '1px solid var(--slate-200)', borderRadius: 999, padding: '0.2rem 0.45rem', boxShadow: '0 4px 12px rgba(0,0,0,0.08)' }}>
                          {['👍', '❤️', '🔥', '👏', '🎉', '💎', '😂', '😮'].map((em) => (
                            <button key={em} type="button" onClick={() => reactDm(m.id, em)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '0.95rem', padding: '0.1rem' }}>
                              {em}
                            </button>
                          ))}
                        </div>
                      )}

                      {exp && (
                        <div style={{ marginTop: 4, padding: '0.45rem 0.65rem', borderRadius: 10, background: '#EEF2FF', border: '1px solid #C7D2FE', fontSize: '0.78rem', color: '#1E1B4B', maxWidth: '100%' }}>
                          <div><strong>Tarjima:</strong> {exp.translation}</div>
                          {exp.explanation && <div style={{ marginTop: 2, color: '#4338CA' }}><strong>Izoh:</strong> {exp.explanation}</div>}
                        </div>
                      )}
                    </div>
                  );
                })}
                <div ref={bottomRef} />
              </div>
              )}

              {active.type === 'bot_article' && !isTvMode && (
                <div style={{ padding: '0.5rem 1rem', borderTop: '1px solid var(--slate-100)', display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                  {['/stats', '/streak', '/xp', '/daily', '/top', '/help'].map((c) => (
                    <button key={c} type="button" className="btn btn-outline btn-sm" onClick={() => runBotCmd(c)}>{c}</button>
                  ))}
                  {['admin', 'super_admin'].includes(user?.role) && (
                    <button type="button" className="btn btn-outline btn-sm" onClick={() => runBotCmd('/apps')}>/apps</button>
                  )}
                </div>
              )}

              {active.type === 'bot_wallet' && !isTvMode && (
                <div style={{ padding: '0.5rem 1rem', borderTop: '1px solid var(--slate-100)', display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                  {['/balance', '/premium', '/gifts', '/history', '/help'].map((c) => (
                    <button key={c} type="button" className="btn btn-outline btn-sm" onClick={() => runWalletCmd(c)}>{c}</button>
                  ))}
                </div>
              )}

              {active.type === 'bot_support' && !isTvMode && (
                <div style={{ padding: '0.5rem 1rem', borderTop: '1px solid var(--slate-100)', display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                  {['/faq', '/contact', '/bug'].map((c) => (
                    <button key={c} type="button" className="btn btn-outline btn-sm" onClick={() => runSupportCmd(c)}>{c}</button>
                  ))}
                </div>
              )}

              {!isTvMode && active.type !== 'channel_news' && (
                <form onSubmit={sendMessage} style={{ padding: '0.65rem 0.75rem', borderTop: '1px solid var(--slate-200)', display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                  {active.type === 'user' && (
                    <div className="flex items-center justify-between gap-2" style={{ flexWrap: 'wrap' }}>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => { setStudioOutput(''); setStudioOpen(true); }}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4,
                            padding: '0.18rem 0.5rem',
                            borderRadius: 8,
                            border: '1px solid #C7D2FE',
                            background: '#EEF2FF',
                            color: '#4338CA',
                            fontSize: '0.75rem',
                            fontWeight: 700,
                            cursor: 'pointer',
                          }}
                        >
                          <Sparkles size={12} /> Ai
                        </button>
                        {hasPremium && (
                          <button
                            type="button"
                            onClick={() => setShowEffects((s) => !s)}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 4,
                              padding: '0.18rem 0.5rem',
                              borderRadius: 8,
                              border: `1px solid ${selectedEffect ? '#F59E0B' : '#E2E8F0'}`,
                              background: selectedEffect ? '#FEF3C7' : '#F8FAFC',
                              color: '#0F172A',
                              fontSize: '0.75rem',
                              cursor: 'pointer',
                            }}
                          >
                            {selectedEffect ? MESSAGE_EFFECTS.find((e) => e.key === selectedEffect)?.icon : '🎉'} Effect
                          </button>
                        )}
                      </div>
                      {showEffects && hasPremium && (
                        <div className="flex items-center gap-1">
                          <button type="button" className="btn btn-outline btn-sm" style={{ padding: '0.12rem 0.4rem', fontSize: '0.72rem' }} onClick={() => { setSelectedEffect(''); setShowEffects(false); }}>Off</button>
                          {MESSAGE_EFFECTS.map((ef) => (
                            <button
                              key={ef.key}
                              type="button"
                              title={ef.label}
                              onClick={() => { setSelectedEffect(ef.key); setShowEffects(false); }}
                              style={{
                                padding: '0.15rem 0.4rem',
                                borderRadius: 8,
                                border: `1px solid ${selectedEffect === ef.key ? '#2563EB' : '#E2E8F0'}`,
                                background: selectedEffect === ef.key ? '#DBEAFE' : '#fff',
                                cursor: 'pointer',
                                fontSize: '0.85rem',
                              }}
                            >
                              {ef.icon}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <input
                      ref={inputRef}
                      className="input"
                      placeholder={active.type === 'bot_article' ? 'Type /stats or /help...' : `Message ${active.display_name}...`}
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      disabled={sending}
                    />
                    <button type="submit" className="btn btn-primary" disabled={sending} style={{ padding: '0.2rem 0.65rem', minWidth: 50, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }} aria-label="Send"><ActionAnim name="send" active={sendAnimActive} playKey={sendAnimKey} size={34} filter="brightness(0) invert(1)" /></button>
                  </div>
                </form>
              )}
            </>
            )
          ) : (
            <div style={{ margin: 'auto', textAlign: 'center', padding: '2rem', maxWidth: 360 }}>
              <MessageSquare size={36} color="#94A3B8" style={{ margin: '0 auto 0.75rem' }} />
              <div style={{ fontWeight: 700, color: 'var(--navy-900)', marginBottom: '0.35rem' }}>Select a conversation</div>
              <div className="text-muted" style={{ fontSize: '0.88rem' }}>
                Choose an existing chat on the left or search for <strong>@uzfps</strong>, <strong>@article</strong>, teachers, or admins.
              </div>
            </div>
          )}
        </div>
      )}

      {/* AI Studio Popup */}
      {studioOpen && (
        <div
          style={{ position: 'fixed', inset: 0, background: 'rgba(6,19,38,0.55)', zIndex: 75, display: 'grid', placeItems: 'center', padding: '1rem' }}
          onClick={() => setStudioOpen(false)}
        >
          <div
            className="card"
            style={{ maxWidth: 460, width: '100%', padding: '1.25rem', display: 'grid', gap: '0.8rem' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-2" style={{ margin: 0, fontSize: '1.05rem' }}>
                <Sparkles size={18} color="#4F46E5" /> AI Writing Studio
              </h3>
              <button type="button" onClick={() => setStudioOpen(false)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}>
                <X size={18} />
              </button>
            </div>

            <div>
              <div className="text-muted" style={{ fontSize: '0.8rem', marginBottom: 6 }}>Choose tone / style:</div>
              <div className="flex gap-1" style={{ flexWrap: 'wrap' }}>
                {[
                  { id: 'formal', label: 'Rasmiy' },
                  { id: 'literary', label: 'Adabiy' },
                  { id: 'funny', label: 'Kulgili' },
                  { id: 'friendly', label: "Do'stona" },
                  { id: 'academic', label: 'IELTS / Akademik' },
                  { id: 'concise', label: 'Qisqa' },
                ].map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    className={`btn btn-sm ${studioStyle === st.id ? 'btn-primary' : 'btn-outline'}`}
                    onClick={() => setStudioStyle(st.id)}
                  >
                    {st.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-muted" style={{ fontSize: '0.8rem' }}>Additional prompt (optional):</label>
              <input
                className="input mt-1"
                placeholder="e.g. Make it polite and ask about IELTS Speaking..."
                value={studioPrompt}
                onChange={(e) => setStudioPrompt(e.target.value)}
              />
            </div>

            <button type="button" className="btn btn-primary" disabled={studioBusy} onClick={runAiStudio}>
              <Sparkles size={15} /> {studioBusy ? 'Generating...' : 'Expand & Polish with AI'}
            </button>

            {studioOutput && (
              <div style={{ background: '#F8FAFC', border: '1px solid #CBD5E1', borderRadius: 10, padding: '0.75rem', fontSize: '0.88rem', whiteSpace: 'pre-wrap' }}>
                {studioOutput}
              </div>
            )}

            <div className="flex justify-end gap-2">
              <button type="button" className="btn btn-outline btn-sm" onClick={() => setStudioOpen(false)}>Cancel</button>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                disabled={!studioOutput}
                onClick={() => {
                  setInput(studioOutput);
                  setStudioOpen(false);
                  inputRef.current?.focus();
                }}
              >
                Paste into Message
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Telegram-style Profile Modal */}
      {profileModal && (
        <div
          style={{ position: 'fixed', inset: 0, background: 'rgba(6,19,38,0.55)', zIndex: 70, display: 'grid', placeItems: 'center', padding: '1rem' }}
          onClick={() => setProfileModal(null)}
        >
          <div
            className="card"
            style={{ maxWidth: 400, width: '100%', padding: 0, overflow: 'hidden' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ background: 'linear-gradient(135deg, var(--navy-900), var(--blue-600))', padding: '1rem 1.25rem', color: '#fff', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <strong style={{ fontSize: '0.95rem' }}>User Info</strong>
              <button onClick={() => setProfileModal(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#fff' }}>
                <X size={18} />
              </button>
            </div>

            <div style={{ padding: '1.25rem' }}>
              <div className="flex items-center gap-3 mb-4">
                {renderAvatar(profileModal, 68)}
                <div style={{ minWidth: 0 }}>
                  <div className="flex items-center gap-1" style={{ fontWeight: 800, fontSize: '1.1rem', color: 'var(--navy-900)' }}>
                    <span>{profileModal.display_name}</span>
                    {profileModal.is_verified && <VerifiedBadge size={17} />}
                  </div>
                  <div className="text-muted" style={{ fontSize: '0.84rem', marginTop: 2 }}>
                    @{profileModal.username} · {roleLabel(profileModal.role)}
                  </div>
                </div>
              </div>

              {profileModal.bio && (
                <div style={{ background: 'var(--slate-50)', padding: '0.75rem', borderRadius: 10, marginBottom: '1rem', fontSize: '0.88rem' }}>
                  <div className="text-muted" style={{ fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 4 }}>Bio</div>
                  {profileModal.bio}
                </div>
              )}

              {profileModal.type === 'user' && (
                <div className="flex gap-2 mb-4" style={{ flexWrap: 'wrap' }}>
                  <span className="badge badge-navy"><Sparkles size={13} /> Level {profileModal.current_level}</span>
                  <span className="badge badge-blue">{profileModal.total_xp} XP</span>
                  <span className="badge badge-amber"><Flame size={13} /> {profileModal.current_streak || 0}d Streak</span>
                  <span className="badge badge-green"><Award size={13} /> {profileModal.achievements_count} Achievements</span>
                </div>
              )}

              <button
                type="button"
                className="btn btn-primary"
                style={{ width: '100%' }}
                onClick={() => {
                  setProfileModal(null);
                  setTimeout(() => inputRef.current?.focus(), 50);
                }}
              >
                Send Message
              </button>
            </div>
          </div>
        </div>
      )}

      {viewGift && (
        <div
          onClick={() => setViewGift(null)}
          style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.55)', zIndex: 1050, display: 'grid', placeItems: 'center', padding: '1rem' }}
        >
          <div className="card" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 400, width: '100%', padding: '1.5rem', textAlign: 'center', position: 'relative' }}>
            <button type="button" onClick={() => setViewGift(null)} style={{ position: 'absolute', top: 12, right: 12, background: 'none', border: 'none', cursor: 'pointer', color: '#64748B' }}>
              <X size={18} />
            </button>
            {publicConfig?.brand_logo_url ? (
              <img src={publicConfig.brand_logo_url} alt="Article" style={{ width: 64, height: 64, borderRadius: 16, objectFit: 'cover', margin: '0 auto', display: 'block' }} />
            ) : (
              <div className="brand-mark" style={{ width: 64, height: 64, borderRadius: 16, fontSize: '1.8rem', margin: '0 auto' }}>A</div>
            )}
            <h3 style={{ margin: '0.65rem 0 0.25rem' }}>{viewGift.gift_title}</h3>
            <div className="text-muted" style={{ fontSize: '0.84rem', marginBottom: '0.75rem' }}>
              Value: <strong>{viewGift.gems_value} {viewGift.gift_type === 'coins' ? '🪙 Coins' : '💎 Gems'}</strong> ·{' '}
              <span style={{ color: viewGift.is_claimed ? 'var(--emerald-600)' : '#D97706', fontWeight: 700 }}>
                {viewGift.is_claimed ? 'Claimed ✓' : 'Pending'}
              </span>
            </div>
            <div style={{ background: 'var(--slate-50)', padding: '0.75rem', borderRadius: 10, fontSize: '0.85rem', textAlign: 'left', marginBottom: '0.9rem' }}>
              <div><strong>From:</strong> {viewGift.sender_name || '@' + viewGift.sender_username}</div>
              <div><strong>To:</strong> {viewGift.recipient_name || '@' + viewGift.recipient_username}</div>
              {viewGift.note && <div style={{ marginTop: 4 }}><strong>Note:</strong> "{viewGift.note}"</div>}
            </div>
            <button type="button" className="btn btn-primary" style={{ width: '100%' }} onClick={() => setViewGift(null)}>Close</button>
          </div>
        </div>
      )}

      {sendGiftModal && active?.type === 'user' && (
        <div
          onClick={() => setSendGiftModal(false)}
          style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.55)', zIndex: 1050, display: 'grid', placeItems: 'center', padding: '1rem' }}
        >
          <form onSubmit={sendChatGift} className="card grid" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 420, width: '100%', padding: '1.35rem', gap: '0.75rem', position: 'relative' }}>
            <div className="flex items-center justify-between">
              <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 6 }}>
                <Gift size={18} color="#D97706" /> Send Gift to {active.display_name}
              </h3>
              <button type="button" onClick={() => setSendGiftModal(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748B' }}>
                <X size={18} />
              </button>
            </div>
            <div>
              <label className="text-muted" style={{ fontSize: '0.82rem' }}>Currency</label>
              <select
                className="select"
                value={giftForm.gift_type}
                onChange={(e) => {
                  const nextType = e.target.value;
                  setGiftForm({ ...giftForm, gift_type: nextType, amount: nextType === 'coins' ? 100 : 15 });
                }}
              >
                <option value="gems">Gems (💎)</option>
                <option value="coins">Coins (🪙)</option>
              </select>
            </div>
            <div>
              <label className="text-muted" style={{ fontSize: '0.82rem' }}>
                {giftForm.gift_type === 'coins' ? 'Coins Amount (50 – 100,000 🪙)' : 'Gems Amount (5 – 5,000 💎)'}
              </label>
              <input
                className="input"
                type="number"
                min={giftForm.gift_type === 'coins' ? 50 : 5}
                max={giftForm.gift_type === 'coins' ? 100000 : 5000}
                value={giftForm.amount}
                onChange={(e) => setGiftForm({ ...giftForm, amount: e.target.value })}
              />
            </div>
            <div>
              <label className="text-muted" style={{ fontSize: '0.82rem' }}>Optional Greeting Note</label>
              <input className="input" maxLength={200} placeholder="Write a message..." value={giftForm.note} onChange={(e) => setGiftForm({ ...giftForm, note: e.target.value })} />
            </div>
            <button type="submit" className="btn btn-primary" disabled={giftBusy}>
              <Gift size={15} /> {giftBusy ? 'Sending...' : 'Send Gift Box'}
            </button>
          </form>
        </div>
      )}

    </div>
  );
}
