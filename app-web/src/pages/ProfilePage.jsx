import React, { useEffect, useState, useMemo } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  Award,
  Bookmark,
  BookMarked,
  User as UserIcon,
  Camera,
  Lock,
  Link2,
  GraduationCap,
  ShieldCheck,
  Upload,
  Crown,
  Sparkles,
  Copy,
  ExternalLink,
  ChevronRight,
  Globe,
  Sliders,
  Wallet,
  Send,
  Bug,
  HelpCircle,
  Handshake,
  Info,
  FileText,
  LogOut,
  Megaphone,
  ArrowLeft,
  Code2,
  Smartphone,
  Monitor,
  Tablet,
  LogOut as LogoutIcon,
  HardDrive,
  Fingerprint,
  RefreshCw,
  Trash2,
  ShieldAlert,
  Eye,
} from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { HelpPopover } from '../components/HelpPopover';
import { VerifiedBadge } from '../components/VerifiedBadge';
import { LoadingState } from '../components/UI';
import { ALL_NAV_ITEMS, DEFAULT_MIDDLE_KEYS, getStoredMiddleKeys, saveMiddleKeys } from '../utils/navConfig';
import {
  PREMIUM_GRADIENTS,
  PREMIUM_PATTERNS,
  CHAT_ACCENTS,
  STATUS_EMOJIS,
  isUserPremium,
  getGradientObj,
  getPatternBgStyle,
  compressSquareStatusImage,
  StatusIcon,
} from '../utils/premiumTheme';
import { buildSupportMailto } from '../utils/supportMail';

const SECTION_KEYS = [
  'profile',
  'security',
  'connected',
  'teacher',
  'language',
  'navigators',
  'premium',
  'page',
  'achievements',
  'articles',
  'vocab',
];

const SECTION_TITLES = {
  profile: 'Edit Profile',
  security: 'Security & Password',
  connected: 'Connected Accounts',
  teacher: 'Become a Teacher',
  language: 'Language & Timezone',
  navigators: 'Navigation Bar',
  premium: 'Premium Profile & Design',
  page: 'Custom Page (/userpage)',
  achievements: 'Achievements',
  articles: 'Saved Articles',
  vocab: 'Vocabulary Collection',
};

function getActiveSection(search) {
  if (!search || search === '?') return '';
  const raw = search.replace(/^\?/, '').split('&')[0].split('=')[0].toLowerCase();
  if (raw === 'nav') return 'navigators';
  return SECTION_KEYS.includes(raw) ? raw : '';
}

function SettingsRow({ icon: Icon, iconBg, title, subtitle, onClick, to, href, external, rightLabel, danger }) {
  const inner = (
    <>
      <div
        style={{
          width: 34,
          height: 34,
          borderRadius: 10,
          background: iconBg,
          color: '#FFFFFF',
          display: 'grid',
          placeItems: 'center',
          flexShrink: 0,
        }}
      >
        <Icon size={17} />
      </div>
      <div style={{ flex: 1, minWidth: 0, textAlign: 'left' }}>
        <div style={{ fontWeight: 600, fontSize: '0.92rem', color: danger ? '#DC2626' : '#0F172A' }}>{title}</div>
        {subtitle && (
          <div style={{ fontSize: '0.76rem', color: '#64748B', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {subtitle}
          </div>
        )}
      </div>
      {rightLabel && <span style={{ fontSize: '0.78rem', color: '#64748B', flexShrink: 0 }}>{rightLabel}</span>}
      <ChevronRight size={17} color={danger ? '#FCA5A5' : '#CBD5E1'} />
    </>
  );

  const rowStyle = {
    width: '100%',
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    padding: '0.72rem 0.95rem',
    background: 'transparent',
    border: 'none',
    cursor: 'pointer',
    textDecoration: 'none',
    color: 'inherit',
    transition: 'background 0.14s ease',
  };

  if (to) return <Link to={to} style={rowStyle}>{inner}</Link>;
  if (href) {
    return (
      <a href={href} target={external ? '_blank' : undefined} rel={external ? 'noopener noreferrer' : undefined} style={rowStyle}>
        {inner}
      </a>
    );
  }
  return <button type="button" onClick={onClick} style={rowStyle}>{inner}</button>;
}

function SectionGroup({ title, children }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
      {title && (
        <div
          style={{
            fontSize: '0.74rem',
            fontWeight: 700,
            textTransform: 'uppercase',
            letterSpacing: '0.06em',
            color: '#64748B',
            padding: '0 0.5rem',
          }}
        >
          {title}
        </div>
      )}
      <div
        style={{
          background: '#FFFFFF',
          borderRadius: 16,
          border: '1px solid #E2E8F0',
          overflow: 'hidden',
          boxShadow: '0 1px 4px rgba(15,23,42,0.03)',
        }}
      >
        {children}
      </div>
    </div>
  );
}

function Divider() {
  return <div style={{ height: 1, background: '#F1F5F9', marginLeft: 58 }} />;
}

export function ProfilePage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { setUser, refreshUser, changeLanguage, logout, isTvMode } = useAuth();
  const { addToast } = useToast();

  const activeSection = useMemo(() => getActiveSection(location.search), [location.search]);

  const [data, setData] = useState(null);
  const [form, setForm] = useState({ display_name: '', username: '', bio: '', target_band: '7.0', ui_language: 'uz', timezone: 'Asia/Tashkent' });
  const [pwForm, setPwForm] = useState({ current_password: '', new_password: '' });
  const [teacherApp, setTeacherApp] = useState(null);
  const [applyForm, setApplyForm] = useState({ ielts_score: '', experience_text: '', certificate_url: '' });
  const [saving, setSaving] = useState(false);
  const [premForm, setPremForm] = useState({
    premium_gradient: '',
    premium_pattern: '',
    chat_accent: 'blue',
    status_type: 'none',
    status_value: '',
  });
  const [savingPrem, setSavingPrem] = useState(false);
  const [middleNavKeys, setMiddleNavKeys] = useState(() => getStoredMiddleKeys(true));
  const [trialBusy, setTrialBusy] = useState(false);
  const [bioEnabled, setBioEnabled] = useState(() => Boolean(typeof window !== 'undefined' && window.ArticleApp?.isBiometricEnabled?.()));

  // Custom /userpage builder state
  const [pageState, setPageState] = useState({ html_content: '', is_published: true, max_bytes: 51200, loaded: false });
  const [devicesState, setDevicesState] = useState({ devices: [], can_manage_others: true, cooldown_seconds_left: 0, loaded: false, busy: false });

  const loadDevices = () => {
    apiRequest('/devices')
      .then((res) => {
        setDevicesState({
          devices: res.devices || [],
          can_manage_others: res.can_manage_others !== false,
          cooldown_seconds_left: Number(res.cooldown_seconds_left || 0),
          loaded: true,
          busy: false,
        });
      })
      .catch(() => {
        setDevicesState((prev) => ({ ...prev, loaded: true, busy: false }));
      });
  };
  const [pagePrompt, setPagePrompt] = useState('');
  const [pageBusy, setPageBusy] = useState(false);
  const [pagePreview, setPagePreview] = useState(false);
  const [pageReview, setPageReview] = useState(null);
  const [pageSummary, setPageSummary] = useState(null);

  const openSubPage = (key) => {
    navigate(`/settings?${key}`, { state: { fromSettings: true } });
  };

  // Smart back: if navigated from /settings -> /settings; if opened directly via URL -> /dashboard
  const handleBack = () => {
    if (location.state?.fromSettings) {
      navigate('/settings', { replace: true });
    } else {
      navigate('/dashboard', { replace: true });
    }
  };

  useEffect(() => {
    Promise.all([apiRequest('/profile/dashboard'), apiRequest('/teacher/application')]).then(([res, appRes]) => {
      setData(res);
      setTeacherApp(appRes.application);
      const u = res.user;
      setForm({
        display_name: u.display_name || '',
        username: u.username || '',
        bio: u.bio || '',
        target_band: String(u.target_band || '7.0'),
        ui_language: u.ui_language || 'uz',
        timezone: u.timezone || 'Asia/Tashkent',
      });
      setPremForm({
        premium_gradient: u.premium_gradient || '',
        premium_pattern: u.premium_pattern || '',
        chat_accent: u.chat_accent || 'blue',
        status_type: u.status_type || 'none',
        status_value: u.status_value || '',
      });
    });
  }, []);

  useEffect(() => {
    if (activeSection === 'page' && !pageState.loaded) {
      apiRequest('/userpage/me')
        .then((res) => {
          setPageState({
            html_content: res.html_content || '',
            is_published: res.is_published !== false,
            max_bytes: res.max_bytes || 51200,
            loaded: true,
          });
        })
        .catch(() => {
          setPageState((prev) => ({ ...prev, loaded: true }));
        });
    }
  }, [activeSection, pageState.loaded]);

  useEffect(() => {
    if (activeSection === 'security') {
      loadDevices();
    }
  }, [activeSection]);

  if (!data) return <LoadingState />;
  const u = data.user;
  const isStaff = ['teacher', 'moderator', 'admin', 'super_admin'].includes(u.role);
  const hasPremium = isUserPremium(u) || ['admin', 'super_admin'].includes(u.role);
  const activeGrad = hasPremium ? getGradientObj(premForm.premium_gradient || u.premium_gradient) : null;
  const activePatStyle =
    hasPremium && (premForm.premium_pattern || u.premium_pattern)
      ? getPatternBgStyle(premForm.premium_pattern || u.premium_pattern)
      : {};

  const byteSize = new TextEncoder().encode(pageState.html_content || '').length;

  const startTrial = async () => {
    setTrialBusy(true);
    try {
      const res = await apiRequest('/profile/start-trial', { method: 'POST' });
      if (res.user) {
        setUser(res.user);
        setData((prev) => (prev ? { ...prev, user: res.user } : prev));
      } else {
        await refreshUser();
      }
      addToast('3-Day Free Premium Trial activated!', 'success');
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setTrialBusy(false);
    }
  };

  const savePremiumCustomization = async (override = null) => {
    if (!hasPremium || isTvMode) return;
    const payload = override || premForm;
    setSavingPrem(true);
    try {
      const res = await apiRequest('/profile', { method: 'PATCH', body: payload });
      setUser(res.user);
      setData({ ...data, user: res.user });
      addToast('Premium profile design saved!', 'success');
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSavingPrem(false);
    }
  };

  const handleStatusImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressSquareStatusImage(file);
      setPremForm({ ...premForm, status_type: 'image', status_value: compressed });
      addToast('Square status image compressed! Click Save Design to apply.', 'info');
    } catch (err) {
      addToast(err.message || 'Could not process image.', 'error');
    }
  };

  const saveProfile = async (e) => {
    e.preventDefault();
    if (isTvMode) return;
    setSaving(true);
    try {
      const res = await apiRequest('/profile', { method: 'PATCH', body: form });
      setUser(res.user);
      setData({ ...data, user: res.user });
      changeLanguage(form.ui_language);
      addToast('Settings saved!', 'success');
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const uploadAvatar = async (e) => {
    const file = e.target.files?.[0];
    if (!file || isTvMode) return;
    const fd = new FormData();
    fd.append('avatar', file);
    try {
      const res = await apiRequest('/profile/avatar', { method: 'POST', body: fd });
      setUser(res.user);
      setData({ ...data, user: res.user });
      addToast('Profile picture updated!', 'success');
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const uploadCert = async (e) => {
    const file = e.target.files?.[0];
    if (!file || isTvMode) return;
    const fd = new FormData();
    fd.append('file', file);
    try {
      const res = await apiRequest('/teacher/certificate', { method: 'POST', body: fd });
      setApplyForm((prev) => ({ ...prev, certificate_url: res.url }));
      addToast('Certificate uploaded!', 'success');
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const submitTeacherApp = async (e) => {
    e.preventDefault();
    try {
      await apiRequest('/teacher/apply', { method: 'POST', body: applyForm });
      const appRes = await apiRequest('/teacher/application');
      setTeacherApp(appRes.application);
      addToast('Application submitted! Check Article notifications for updates.', 'success');
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const updatePassword = async (e) => {
    e.preventDefault();
    if (isTvMode) return;
    try {
      await apiRequest('/profile/password', { method: 'POST', body: pwForm });
      setPwForm({ current_password: '', new_password: '' });
      addToast('Password updated!', 'success');
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const saveUserPage = async () => {
    if (!hasPremium) return;
    setPageBusy(true);
    try {
      const res = await apiRequest('/userpage/me', {
        method: 'PUT',
        body: { html_content: pageState.html_content, is_published: pageState.is_published },
      });
      setPageState((prev) => ({ ...prev, html_content: res.html_content || prev.html_content }));
      addToast('Custom page saved & published!', 'success');
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setPageBusy(false);
    }
  };

  const generateUserPageAi = async () => {
    if (!pagePrompt.trim()) {
      addToast('Describe the page style first.', 'error');
      return;
    }
    setPageBusy(true);
    try {
      const res = await apiRequest('/userpage/ai-generate', {
        method: 'POST',
        body: { prompt: pagePrompt.trim(), current_html: pageState.html_content },
      });
      setPageState((prev) => ({ ...prev, html_content: res.html_content || '' }));
      setPagePreview(true);
      addToast('Template generated! Review and click Save.', 'success');
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setPageBusy(false);
    }
  };

  const runAiSummary = async () => {
    if (!pageState.html_content.trim()) {
      addToast('Add HTML content first.', 'error');
      return;
    }
    setPageBusy(true);
    try {
      const res = await apiRequest('/userpage/ai-summary', {
        method: 'POST',
        body: { html_content: pageState.html_content },
      });
      setPageSummary(res);
      addToast(`AI Summary score: ${res.score}/10`, 'success');
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setPageBusy(false);
    }
  };

  const handleHtmlUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setPageBusy(true);
    try {
      const res = await apiRequest('/userpage/ai-review', {
        method: 'POST',
        body: { html_content: text },
      });
      setPageState((prev) => ({ ...prev, html_content: res.cleaned_html || text }));
      setPageReview(res);
      addToast(res.was_modified ? 'File checked & unsafe code auto-fixed!' : 'File passed safety check!', res.was_modified ? 'info' : 'success');
    } catch (err) {
      setPageState((prev) => ({ ...prev, html_content: text.slice(0, pageState.max_bytes) }));
      addToast(err.message || 'HTML loaded.', 'error');
    } finally {
      setPageBusy(false);
    }
  };

  const handleLogout = async () => {
    if (logout) await logout();
    navigate('/auth');
  };

  // ================= DEDICATED SUB-PAGE VIEW =================
  if (activeSection) {
    return (
      <div
        style={{
          maxWidth: 680,
          margin: '0 auto',
          display: 'flex',
          flexDirection: 'column',
          gap: '1rem',
          paddingBottom: '1.75rem',
          animation: 'articleFadeUp 0.22s ease',
        }}
      >
        {/* Clean Sub-Page Header with Smart Back */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.7rem',
            padding: '0.35rem 0.1rem',
          }}
        >
          <button
            type="button"
            onClick={handleBack}
            className="btn btn-outline btn-sm"
            style={{ borderRadius: 12, padding: '0.45rem 0.7rem' }}
            aria-label="Back"
          >
            <ArrowLeft size={16} /> Back
          </button>
          <h2 style={{ margin: 0, fontSize: '1.15rem', color: '#0F172A', flex: 1, minWidth: 0 }}>
            {SECTION_TITLES[activeSection] || 'Settings'}
          </h2>
          {activeSection === 'security' && (
            <HelpPopover
              title="Security & Devices"
              badge="24H SHIELD"
              description="Each browser counts as one active device. New logins appear in the Article system bot with full IP and time."
              points={[
                'New sessions cannot terminate other devices for 24 hours (protects your older trusted devices).',
                'Clicking "Log out" ends that session only — it never bans your device or IP.',
                'Multi-tab sync automatically updates all open tabs when you sign in or out.',
              ]}
              tip="If you don't have a password yet (Google/Telegram login), you can set one below."
              aiPrompt="How do Active Devices and the 24-hour new session protection work on Article?"
            />
          )}
          {activeSection === 'page' && (
            <HelpPopover
              title="Custom Page"
              badge="PREMIUM"
              description="Build your own fullscreen personal page at uzarticle.online/userpage/username using HTML + CSS."
              points={[
                'Max size: 50 KB. Google Fonts, animations, and safe external links (https://, mailto:) are allowed.',
                'Scripts, iframes, and forms are automatically removed for safety.',
                'AI Review checks & fixes rule violations and tells you what changed.',
                'AI Summary rates your page out of 10 with improvement tips.',
              ]}
              tip="Visitors see minimal Back and Report buttons floating in the top corners."
              aiPrompt="How does Custom Page (/userpage) work on Article and what HTML/CSS rules should I follow?"
            />
          )}
        </div>

        <div className="card" style={{ borderRadius: 18, padding: '1.15rem' }}>
          {activeSection === 'profile' && (
            <form onSubmit={saveProfile} className="grid" style={{ gap: '0.85rem' }}>
              <div>
                <label className="text-sm">Display Name</label>
                <input className="input mt-2" value={form.display_name} onChange={(e) => setForm({ ...form, display_name: e.target.value })} />
              </div>
              <div>
                <label className="text-sm">Username</label>
                <input className="input mt-2" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} />
              </div>
              <div>
                <label className="text-sm">Target IELTS Band</label>
                <select className="select mt-2" value={form.target_band} onChange={(e) => setForm({ ...form, target_band: e.target.value })}>
                  {['5.5', '6.0', '6.5', '7.0', '7.5', '8.0', '8.5', '9.0'].map((b) => (
                    <option key={b} value={b}>Band {b}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-sm">Bio / Goal</label>
                <textarea className="textarea mt-2" style={{ minHeight: 82 }} value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} placeholder="Preparing for IELTS Academic..." />
              </div>
              <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save Profile'}</button>
            </form>
          )}

          {activeSection === 'security' && (() => {
            const hasPassword = Boolean(data.has_password);
            const otherDevices = devicesState.devices.filter((d) => !d.is_current);
            const cooldownHrs = Math.floor(devicesState.cooldown_seconds_left / 3600);
            const cooldownMins = Math.ceil((devicesState.cooldown_seconds_left % 3600) / 60);
            const fmtCooldown = cooldownHrs > 0 ? `${cooldownHrs}h ${cooldownMins}m` : `${cooldownMins}m`;

            const revokeDevice = async (id, isCurrent = false) => {
              setDevicesState((p) => ({ ...p, busy: true }));
              try {
                await apiRequest(`/devices/${id}/revoke`, { method: 'POST' });
                if (isCurrent) {
                  handleLogout();
                  return;
                }
                addToast('Session ended. That device can sign in again anytime.', 'success');
                loadDevices();
              } catch (err) {
                addToast(err.message || 'Could not end session', 'error');
                setDevicesState((p) => ({ ...p, busy: false }));
              }
            };

            const revokeAllOthers = async () => {
              setDevicesState((p) => ({ ...p, busy: true }));
              try {
                const res = await apiRequest('/devices/revoke-others', { method: 'POST' });
                addToast(`Ended ${res.revoked_count || 0} other session(s).`, 'success');
                loadDevices();
              } catch (err) {
                addToast(err.message || 'Could not end other sessions', 'error');
                setDevicesState((p) => ({ ...p, busy: false }));
              }
            };

            const devIcon = (t) => {
              if (t === 'mobile' || t === 'telegram') return <Smartphone size={18} />;
              if (t === 'tablet') return <Tablet size={18} />;
              return <Monitor size={18} />;
            };

            const fmtTimeAgo = (utcStr) => {
              if (!utcStr) return '';
              const ts = Date.parse(utcStr.replace(' ', 'T') + 'Z');
              if (!ts) return utcStr;
              const diff = Math.max(0, Math.floor((Date.now() - ts) / 1000));
              if (diff < 60) return 'Active now';
              if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
              if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
              return `${Math.floor(diff / 86400)}d ago`;
            };

            return (
              <div className="grid" style={{ gap: '1.15rem' }}>
                {/* 1. Password */}
                <div style={{ display: 'grid', gap: '0.65rem' }}>
                  <div className="flex items-center justify-between gap-2" style={{ flexWrap: 'wrap' }}>
                    <h3 style={{ margin: 0, fontSize: '0.96rem', color: '#0F172A' }}>
                      {hasPassword ? 'Change Password' : 'Set a Password'}
                    </h3>
                    {!hasPassword && <span className="badge badge-amber" style={{ fontSize: '0.7rem' }}>Optional · Not set</span>}
                  </div>
                  {!hasPassword && (
                    <p className="text-muted" style={{ margin: 0, fontSize: '0.8rem' }}>
                      You signed in with Google or Telegram. Add a password anytime so you can also sign in with email/username.
                    </p>
                  )}
                  <form onSubmit={updatePassword} className="grid" style={{ gap: '0.6rem' }}>
                    {hasPassword && (
                      <input className="input" type="password" placeholder="Current password" value={pwForm.current_password} onChange={(e) => setPwForm({ ...pwForm, current_password: e.target.value })} />
                    )}
                    <input className="input" type="password" required minLength={8} placeholder="New password (8+ chars)" value={pwForm.new_password} onChange={(e) => setPwForm({ ...pwForm, new_password: e.target.value })} />
                    <button type="submit" className="btn btn-primary btn-sm" style={{ justifySelf: 'start' }}>
                      {hasPassword ? 'Update Password' : 'Set Password'}
                    </button>
                  </form>
                </div>

                <div style={{ height: 1, background: '#E2E8F0' }} />

                {/* 2. Sign-in Methods */}
                <div style={{ display: 'grid', gap: '0.55rem' }}>
                  <h3 style={{ margin: 0, fontSize: '0.96rem', color: '#0F172A' }}>Sign-in Methods</h3>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                    {data.connected_accounts?.length ? (
                      data.connected_accounts.map((c, i) => (
                        <span key={i} className="badge badge-green" style={{ padding: '0.35rem 0.65rem', fontSize: '0.78rem' }}>
                          {c.provider.toUpperCase()} {c.email ? `· ${c.email}` : c.provider_username ? `· @${c.provider_username}` : '· Linked'}
                        </span>
                      ))
                    ) : (
                      <p className="text-muted text-sm" style={{ margin: 0 }}>Email / Password only. No Google or Telegram linked yet.</p>
                    )}
                  </div>
                </div>

                <div style={{ height: 1, background: '#E2E8F0' }} />

                {/* 3. Active Devices */}
                <div style={{ display: 'grid', gap: '0.7rem' }}>
                  <div className="flex items-center justify-between gap-2" style={{ flexWrap: 'wrap' }}>
                    <h3 style={{ margin: 0, fontSize: '0.96rem', color: '#0F172A' }}>
                      Active Devices ({devicesState.devices.length})
                    </h3>
                    {otherDevices.length > 0 && devicesState.can_manage_others && (
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        style={{ color: '#DC2626', borderColor: '#FCA5A5' }}
                        disabled={devicesState.busy}
                        onClick={revokeAllOthers}
                      >
                        Terminate all others
                      </button>
                    )}
                  </div>

                  {!devicesState.can_manage_others && otherDevices.length > 0 && (
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: '0.5rem',
                        background: '#FFFBEB',
                        border: '1px solid #FDE68A',
                        color: '#92400E',
                        borderRadius: 12,
                        padding: '0.6rem 0.75rem',
                        fontSize: '0.8rem',
                        lineHeight: 1.4,
                      }}
                    >
                      <ShieldAlert size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                      <span>
                        For your security, new sessions can&apos;t log out other devices for 24 hours. Available in <strong>{fmtCooldown}</strong>.
                      </span>
                    </div>
                  )}

                  {!devicesState.loaded ? (
                    <div className="text-muted text-sm">Loading active devices...</div>
                  ) : devicesState.devices.length === 0 ? (
                    <div className="text-muted text-sm">No active device records yet.</div>
                  ) : (
                    <div style={{ display: 'grid', gap: '0.55rem' }}>
                      {devicesState.devices.map((d) => (
                        <div
                          key={d.id}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.7rem',
                            padding: '0.7rem 0.85rem',
                            borderRadius: 14,
                            border: d.is_current ? '1.5px solid #2563EB' : '1px solid #E2E8F0',
                            background: d.is_current ? '#EFF6FF' : '#FFFFFF',
                          }}
                        >
                          <div
                            style={{
                              width: 38,
                              height: 38,
                              borderRadius: 12,
                              background: d.is_current ? '#2563EB' : '#F1F5F9',
                              color: d.is_current ? '#FFFFFF' : '#334155',
                              display: 'grid',
                              placeItems: 'center',
                              flexShrink: 0,
                            }}
                          >
                            {devIcon(d.device_type)}
                          </div>
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div className="flex items-center gap-2" style={{ flexWrap: 'wrap' }}>
                              <strong style={{ fontSize: '0.88rem', color: '#0F172A' }}>{d.device_name}</strong>
                              {d.is_current && (
                                <span className="badge badge-green" style={{ fontSize: '0.66rem' }}>This device</span>
                              )}
                            </div>
                            <div style={{ fontSize: '0.76rem', color: '#64748B', marginTop: 2 }}>
                              IP: <code style={{ fontSize: '0.74rem' }}>{d.ip_address}</code> · {d.is_online ? 'Online' : fmtTimeAgo(d.last_active_at)}
                            </div>
                          </div>
                          {!d.is_current && (
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              style={{ color: '#DC2626', borderColor: '#E2E8F0', flexShrink: 0 }}
                              disabled={devicesState.busy || !devicesState.can_manage_others}
                              onClick={() => revokeDevice(d.id, false)}
                              title={!devicesState.can_manage_others ? 'New sessions must wait 24 hours' : 'Log out this device'}
                            >
                              <LogoutIcon size={14} /> Log out
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })()}

          {activeSection === 'connected' && (
            <div>
              {data.connected_accounts?.length ? (
                data.connected_accounts.map((c, i) => (
                  <span key={i} className="badge badge-green" style={{ marginRight: 6 }}>
                    {c.provider.toUpperCase()} {c.provider_username ? `(@${c.provider_username})` : 'Linked'}
                  </span>
                ))
              ) : (
                <p className="text-muted text-sm" style={{ margin: 0 }}>No external Google/Telegram accounts linked yet.</p>
              )}
            </div>
          )}

          {activeSection === 'teacher' && (
            teacherApp && teacherApp.status === 'pending' ? (
              <span className="badge badge-amber">Application pending review (IELTS: {teacherApp.ielts_score})</span>
            ) : (
              <form onSubmit={submitTeacherApp} className="grid" style={{ gap: '0.75rem' }}>
                <input className="input" required placeholder="Your IELTS Score / Level (e.g. Band 8.0)" value={applyForm.ielts_score} onChange={(e) => setApplyForm({ ...applyForm, ielts_score: e.target.value })} />
                <textarea className="textarea" required style={{ minHeight: 84 }} placeholder="Teaching experience and why you want to teach on Article..." value={applyForm.experience_text} onChange={(e) => setApplyForm({ ...applyForm, experience_text: e.target.value })} />
                <label className="btn btn-outline btn-sm" style={{ cursor: 'pointer' }}>
                  <Upload size={14} /> {applyForm.certificate_url ? 'Certificate Attached' : 'Upload Certificate (Optional)'}
                  <input type="file" accept="application/pdf,image/jpeg,image/png,image/webp" hidden onChange={uploadCert} />
                </label>
                <button type="submit" className="btn btn-accent">Submit Application</button>
              </form>
            )
          )}

          {activeSection === 'language' && (
            <form onSubmit={saveProfile} className="grid" style={{ gap: '0.85rem' }}>
              <div>
                <label className="text-sm">Interface Language</label>
                <select className="select mt-2" value={form.ui_language} onChange={(e) => setForm({ ...form, ui_language: e.target.value })}>
                  <option value="uz">Uzbek (Levels 1–2 only)</option>
                  <option value="en">English</option>
                </select>
                {(u.current_level || 1) >= 3 && (
                  <div className="text-muted" style={{ fontSize: '0.75rem', marginTop: 4 }}>English-only immersion is active from Level 3+.</div>
                )}
              </div>
              <div>
                <label className="text-sm">Timezone</label>
                <select className="select mt-2" value={form.timezone} onChange={(e) => setForm({ ...form, timezone: e.target.value })}>
                  <option value="Asia/Tashkent">Asia/Tashkent (UTC+5)</option>
                  <option value="Asia/Samarkand">Asia/Samarkand (UTC+5)</option>
                  <option value="UTC">UTC</option>
                </select>
              </div>
              <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save Preferences'}</button>
            </form>
          )}

          {activeSection === 'navigators' && (
            <div>
              <p className="text-muted text-sm" style={{ marginTop: 0 }}>
                Choose up to 3 custom tabs for your mobile bottom navigation bar (Home & Settings stay pinned).
              </p>
              <div className="flex gap-2" style={{ flexWrap: 'wrap' }}>
                <span className="badge badge-navy">Home (Fixed)</span>
                {ALL_NAV_ITEMS.filter((it) => !it.locked && !it.soon && (!it.staffOnly || isStaff)).map((it) => {
                  const Icon = it.icon;
                  const active = middleNavKeys.includes(it.key);
                  const label = it.key === 'admin' && u.role === 'teacher' ? 'Studio' : it.label;
                  return (
                    <button
                      key={it.key}
                      type="button"
                      className={`btn btn-sm ${active ? 'btn-accent' : 'btn-outline'}`}
                      onClick={() => {
                        let next;
                        if (active) {
                          next = middleNavKeys.filter((k) => k !== it.key);
                        } else {
                          if (middleNavKeys.length >= 3) {
                            addToast('Bottom bar supports up to 5 items total.', 'error');
                            return;
                          }
                          next = [...middleNavKeys, it.key];
                        }
                        setMiddleNavKeys(saveMiddleKeys(next));
                      }}
                    >
                      <Icon size={14} /> {label} {active ? '✓' : ''}
                    </button>
                  );
                })}
                <span className="badge badge-navy">Settings (Fixed)</span>
              </div>
              <button
                type="button"
                className="btn btn-outline btn-sm mt-3"
                onClick={() => {
                  setMiddleNavKeys(saveMiddleKeys(DEFAULT_MIDDLE_KEYS));
                  addToast('Bottom bar reset to defaults.', 'info');
                }}
              >
                Reset to Default
              </button>
            </div>
          )}

          {activeSection === 'premium' && (
            !hasPremium ? (
              <div className="grid" style={{ gap: '0.75rem' }}>
                <p className="text-muted text-sm" style={{ margin: 0 }}>
                  Activate Premium to unlock 10 gradients, 20 patterns, custom status icons, fullscreen <code>/userpage/{u.username}</code>, public <code>/@{u.username}</code> link, 1.5× XP, and 2× Coins.
                </p>
                <div className="flex gap-2" style={{ flexWrap: 'wrap' }}>
                  {!u.trial_used_at && (
                    <button type="button" className="btn btn-accent btn-sm" onClick={startTrial} disabled={trialBusy}>
                      <Sparkles size={14} /> {trialBusy ? 'Activating...' : '3-Day Free Trial'}
                    </button>
                  )}
                  <Link to="/wallet" className="btn btn-primary btn-sm"><Crown size={14} /> Unlock Premium</Link>
                </div>
              </div>
            ) : (
              <div className="grid" style={{ gap: '0.95rem' }}>
                <div className="flex gap-2" style={{ flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => {
                      navigator.clipboard?.writeText(`${window.location.origin}/@${u.username}`);
                      addToast(`Copied: /@${u.username}`, 'success');
                    }}
                  >
                    <Copy size={13} /> /@{u.username}
                  </button>
                  <Link to={`/@${u.username}`} className="btn btn-outline btn-sm"><ExternalLink size={13} /> Standard Card</Link>
                  <button type="button" className="btn btn-accent btn-sm" onClick={() => openSubPage('page')}>
                    <Code2 size={13} /> Custom Fullscreen Page
                  </button>
                </div>
                <div>
                  <div className="text-sm mb-2" style={{ fontWeight: 600 }}>Gradient</div>
                  <div className="flex gap-2" style={{ flexWrap: 'wrap' }}>
                    <button type="button" className={`btn btn-sm ${!premForm.premium_gradient ? 'btn-primary' : 'btn-outline'}`} onClick={() => setPremForm({ ...premForm, premium_gradient: '' })}>Default</button>
                    {PREMIUM_GRADIENTS.map((g) => (
                      <button key={g.key} type="button" title={g.label} onClick={() => setPremForm({ ...premForm, premium_gradient: g.key })} style={{ width: 32, height: 32, borderRadius: 8, background: g.bg, border: premForm.premium_gradient === g.key ? '3px solid #0B1F3A' : '1px solid rgba(0,0,0,0.15)', cursor: 'pointer' }} />
                    ))}
                  </div>
                </div>
                <div>
                  <div className="text-sm mb-2" style={{ fontWeight: 600 }}>Pattern</div>
                  <div className="flex gap-1" style={{ flexWrap: 'wrap' }}>
                    <button type="button" className={`btn btn-sm ${!premForm.premium_pattern ? 'btn-primary' : 'btn-outline'}`} onClick={() => setPremForm({ ...premForm, premium_pattern: '' })}>None</button>
                    {PREMIUM_PATTERNS.map((pat) => (
                      <button key={pat.key} type="button" className={`btn btn-sm ${premForm.premium_pattern === pat.key ? 'btn-primary' : 'btn-outline'}`} onClick={() => setPremForm({ ...premForm, premium_pattern: pat.key })}>{pat.glyph} {pat.label}</button>
                    ))}
                  </div>
                </div>
                <div>
                  <div className="text-sm mb-2" style={{ fontWeight: 600 }}>Chat Accent</div>
                  <div className="flex gap-1" style={{ flexWrap: 'wrap' }}>
                    {CHAT_ACCENTS.map((acc) => (
                      <button key={acc.key} type="button" className={`btn btn-sm ${premForm.chat_accent === acc.key ? 'btn-primary' : 'btn-outline'}`} style={premForm.chat_accent === acc.key ? { background: acc.bg, borderColor: acc.bg } : undefined} onClick={() => setPremForm({ ...premForm, chat_accent: acc.key })}>{acc.label}</button>
                    ))}
                  </div>
                </div>
                <div>
                  <div className="text-sm mb-2" style={{ fontWeight: 600 }}>Status Icon</div>
                  <div className="flex items-center gap-1" style={{ flexWrap: 'wrap' }}>
                    <button type="button" className={`btn btn-sm ${premForm.status_type === 'none' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setPremForm({ ...premForm, status_type: 'none', status_value: '' })}>None</button>
                    {STATUS_EMOJIS.map((em) => (
                      <button key={em} type="button" className={`btn btn-sm ${premForm.status_type === 'emoji' && premForm.status_value === em ? 'btn-primary' : 'btn-outline'}`} onClick={() => setPremForm({ ...premForm, status_type: 'emoji', status_value: em })}>{em}</button>
                    ))}
                    <label className="btn btn-sm btn-outline" style={{ cursor: 'pointer' }}>
                      <Upload size={13} /> Icon
                      <input type="file" accept="image/*" hidden onChange={handleStatusImageUpload} />
                    </label>
                  </div>
                </div>
                <button type="button" className="btn btn-primary" disabled={savingPrem} onClick={() => savePremiumCustomization()}>
                  <Sparkles size={15} /> {savingPrem ? 'Saving...' : 'Save Design'}
                </button>
              </div>
            )
          )}

          {activeSection === 'page' && (
            !hasPremium ? (
              <div className="grid" style={{ gap: '0.75rem' }}>
                <p className="text-muted text-sm" style={{ margin: 0 }}>
                  Create your own unique fullscreen page at <strong><code>/userpage/{u.username}</code></strong> with HTML + CSS (up to 50 KB) or AI templates. Available for <strong>Premium</strong> users.
                </p>
                <div className="flex gap-2" style={{ flexWrap: 'wrap' }}>
                  {!u.trial_used_at && (
                    <button type="button" className="btn btn-accent btn-sm" onClick={startTrial} disabled={trialBusy}>
                      <Sparkles size={14} /> {trialBusy ? 'Activating...' : '3-Day Free Trial'}
                    </button>
                  )}
                  <Link to="/wallet" className="btn btn-primary btn-sm"><Crown size={14} /> Unlock Premium</Link>
                </div>
              </div>
            ) : (
              <div className="grid" style={{ gap: '0.85rem' }}>
                <div style={{ fontSize: '0.82rem', color: '#475569', background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 12, padding: '0.65rem 0.8rem' }}>
                  Your public fullscreen URL: <strong><code>uzarticle.online/userpage/{u.username}</code></strong><br />
                  HTML + CSS, Google Fonts, animations, and external links (<code>https://</code>, <code>mailto:</code>) are supported. JavaScript, iframes, and forms are stripped automatically for safety. Max size: <strong>50 KB</strong>.{' '}
                  <a href="https://docs.uzarticle.online/terms" target="_blank" rel="noopener noreferrer" style={{ color: '#2563EB', fontWeight: 600 }}>Read rules →</a>
                </div>

                <div className="flex gap-2" style={{ flexWrap: 'wrap' }}>
                  <input
                    className="input"
                    style={{ flex: 1, minWidth: 200 }}
                    placeholder="Describe your page (e.g. Dark minimal IELTS teacher portfolio)..."
                    value={pagePrompt}
                    onChange={(e) => setPagePrompt(e.target.value)}
                  />
                  <button type="button" className="btn btn-accent btn-sm" disabled={pageBusy} onClick={generateUserPageAi}>
                    <Sparkles size={14} /> Generate with AI
                  </button>
                </div>

                <div className="flex items-center justify-between gap-2" style={{ flexWrap: 'wrap' }}>
                  <label className="btn btn-outline btn-sm" style={{ cursor: 'pointer' }}>
                    <Upload size={14} /> Upload .html
                    <input type="file" accept=".html,.htm,text/html" hidden onChange={handleHtmlUpload} />
                  </label>
                  <span style={{ fontSize: '0.78rem', color: byteSize > pageState.max_bytes ? '#DC2626' : '#64748B', fontWeight: 600 }}>
                    {(byteSize / 1024).toFixed(1)} / 50 KB
                  </span>
                </div>

                <textarea
                  className="textarea"
                  style={{ minHeight: 220, fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', fontSize: '0.82rem' }}
                  placeholder="Paste your HTML + CSS here..."
                  value={pageState.html_content}
                  onChange={(e) => setPageState((prev) => ({ ...prev, html_content: e.target.value }))}
                />

                <div className="flex items-center justify-between gap-2" style={{ flexWrap: 'wrap' }}>
                  <label className="flex items-center gap-2 text-sm" style={{ cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={pageState.is_published}
                      onChange={(e) => setPageState((prev) => ({ ...prev, is_published: e.target.checked }))}
                    />
                    Publish publicly
                  </label>
                  <div className="flex gap-2" style={{ flexWrap: 'wrap' }}>
                    <button type="button" className="btn btn-outline btn-sm" disabled={pageBusy} onClick={runAiSummary}>
                      <Sparkles size={14} /> AI Summary (/10)
                    </button>
                    <button type="button" className="btn btn-outline btn-sm" onClick={() => setPagePreview((p) => !p)}>
                      <Eye size={14} /> {pagePreview ? 'Hide Preview' : 'Preview'}
                    </button>
                    <button type="button" className="btn btn-primary btn-sm" disabled={pageBusy || byteSize > pageState.max_bytes} onClick={saveUserPage}>
                      {pageBusy ? 'Saving...' : 'Save Page'}
                    </button>
                    <Link to={`/userpage/${u.username}`} className="btn btn-outline btn-sm">
                      <ExternalLink size={14} /> Open Fullscreen
                    </Link>
                  </div>
                </div>

                {pageReview && (
                  <div style={{ background: pageReview.was_modified ? '#FFFBEB' : '#ECFDF5', border: `1px solid ${pageReview.was_modified ? '#FDE68A' : '#A7F3D0'}`, borderRadius: 12, padding: '0.75rem 0.9rem', fontSize: '0.84rem' }}>
                    <strong style={{ color: pageReview.was_modified ? '#92400E' : '#065F46' }}>
                      {pageReview.was_modified ? 'File checked & automatically modified:' : 'Safety check passed!'}
                    </strong>
                    <div style={{ marginTop: 4, color: '#334155' }}>{pageReview.ai_note}</div>
                    {pageReview.changes?.length > 0 && (
                      <ul style={{ margin: '0.45rem 0 0', paddingLeft: '1.15rem', color: '#78350F' }}>
                        {pageReview.changes.map((c, idx) => <li key={idx}>{c}</li>)}
                      </ul>
                    )}
                  </div>
                )}

                {pageSummary && (
                  <div style={{ background: '#F8FAFC', border: '1px solid #CBD5E1', borderRadius: 14, padding: '0.9rem 1rem', display: 'grid', gap: '0.55rem' }}>
                    <div className="flex items-center justify-between">
                      <strong style={{ fontSize: '0.96rem', color: '#0F172A' }}>AI Summary</strong>
                      <span className="badge badge-blue" style={{ fontSize: '0.9rem', padding: '0.25rem 0.65rem' }}>
                        {pageSummary.score} / 10
                      </span>
                    </div>
                    <div style={{ fontSize: '0.85rem', color: '#334155' }}>{pageSummary.summary}</div>
                    {pageSummary.breakdown && (
                      <div className="grid grid-2" style={{ gap: '0.45rem', fontSize: '0.8rem' }}>
                        <span>Design: <strong>{pageSummary.breakdown.design}/10</strong></span>
                        <span>Mobile: <strong>{pageSummary.breakdown.mobile}/10</strong></span>
                        <span>Readability: <strong>{pageSummary.breakdown.readability}/10</strong></span>
                        <span>Safety: <strong>{pageSummary.breakdown.safety}/10</strong></span>
                      </div>
                    )}
                    {pageSummary.improvements?.length > 0 && (
                      <ul style={{ margin: '0.2rem 0 0', paddingLeft: '1.15rem', fontSize: '0.8rem', color: '#475569' }}>
                        {pageSummary.improvements.map((tip, idx) => <li key={idx}>{tip}</li>)}
                      </ul>
                    )}
                  </div>
                )}

                {pagePreview && (
                  <div style={{ border: '1px solid #CBD5E1', borderRadius: 14, overflow: 'hidden', height: 380 }}>
                    <iframe
                      title="Custom page preview"
                      sandbox="allow-popups allow-popups-to-escape-sandbox"
                      srcDoc={pageState.html_content}
                      style={{ width: '100%', height: '100%', border: 'none' }}
                    />
                  </div>
                )}
              </div>
            )
          )}

          {activeSection === 'achievements' && (
            <div className="grid" style={{ gap: '0.5rem' }}>
              {(data.achievements || []).map((a) => (
                <div key={a.id} style={{ padding: '0.6rem 0.8rem', borderRadius: 12, background: a.unlocked_at ? '#ECFDF5' : '#F8FAFC', opacity: a.unlocked_at ? 1 : 0.65, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.88rem' }}>{a.title}</div>
                    <div className="text-muted" style={{ fontSize: '0.77rem' }}>{a.description}</div>
                  </div>
                  <span className={`badge ${a.unlocked_at ? 'badge-green' : ''}`}>+{a.xp_reward} XP</span>
                </div>
              ))}
            </div>
          )}

          {activeSection === 'articles' && (
            data.saved_articles?.length ? (
              data.saved_articles.map((a) => (
                <div key={a.id} className="text-sm" style={{ padding: '0.5rem 0', borderBottom: '1px solid #E2E8F0' }}>
                  <strong>{a.title}</strong> <span className="badge badge-blue">{a.difficulty}</span>
                </div>
              ))
            ) : <p className="text-muted text-sm" style={{ margin: 0 }}>No saved articles yet.</p>
          )}

          {activeSection === 'vocab' && (
            data.saved_vocab?.length ? (
              data.saved_vocab.map((v) => (
                <div key={v.id} className="text-sm" style={{ padding: '0.5rem 0', borderBottom: '1px solid #E2E8F0' }}>
                  <strong>{v.word}</strong> — {v.uzbek_translation}
                </div>
              ))
            ) : <p className="text-muted text-sm" style={{ margin: 0 }}>No saved vocabulary words yet.</p>
          )}
        </div>
      </div>
    );
  }

  // ================= MAIN TELEGRAM-STYLE SETTINGS LIST =================
  return (
    <div style={{ maxWidth: 640, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '1rem', paddingBottom: '1.5rem', animation: 'articleFadeUp 0.2s ease' }}>
      {/* Top Profile Card */}
      <div
        className="card"
        style={{
          position: 'relative',
          overflow: 'hidden',
          borderRadius: 20,
          textAlign: 'center',
          padding: '1.5rem 1.15rem 1.2rem',
          ...(activeGrad ? { background: activeGrad.bg, color: activeGrad.text, border: 'none' } : {}),
        }}
      >
        {hasPremium && (premForm.premium_pattern || u.premium_pattern) && (
          <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', ...activePatStyle }} />
        )}
        <div style={{ position: 'relative', zIndex: 1 }}>
          <div style={{ position: 'relative', width: 84, height: 84, margin: '0 auto 0.65rem' }}>
            {u.avatar_url ? (
              <img
                src={u.avatar_url}
                alt={u.display_name}
                style={{ width: 84, height: 84, borderRadius: '50%', objectFit: 'cover', border: activeGrad ? '3px solid rgba(255,255,255,0.88)' : '3px solid #E2E8F0' }}
              />
            ) : (
              <div className="brand-mark" style={{ width: 84, height: 84, borderRadius: '50%', fontSize: '1.6rem', display: 'grid', placeItems: 'center' }}>
                <UserIcon size={34} />
              </div>
            )}
            {!isTvMode && (
              <label style={{ position: 'absolute', bottom: 0, right: 0, background: '#0F172A', color: '#FFFFFF', borderRadius: '50%', width: 28, height: 28, display: 'grid', placeItems: 'center', cursor: 'pointer', border: '2px solid #FFFFFF' }} title="Change photo">
                <Camera size={13} />
                <input type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={uploadAvatar} />
              </label>
            )}
          </div>

          <h2 className="flex items-center justify-center gap-1" style={{ margin: 0, fontSize: '1.25rem', color: activeGrad ? activeGrad.text : '#0F172A' }}>
            {u.display_name}
            {u.is_verified && <VerifiedBadge size={17} />}
            <StatusIcon user={{ ...u, ...premForm }} size={19} />
          </h2>

          <div style={{ fontSize: '0.84rem', marginTop: 3, color: activeGrad ? activeGrad.sub : '#64748B' }}>
            @{u.username} · {u.role === 'super_admin' ? 'Owner' : u.role} · Band {u.target_band || '7.0'}
          </div>
          {u.bio && <div style={{ fontSize: '0.84rem', marginTop: 6, color: activeGrad ? activeGrad.text : '#334155', maxWidth: 420, marginInline: 'auto' }}>{u.bio}</div>}

          <div className="flex justify-center gap-2 mt-3" style={{ flexWrap: 'wrap' }}>
            <span className="badge badge-navy" style={activeGrad ? { background: 'rgba(255,255,255,0.2)', color: '#fff' } : undefined}>Level {u.current_level}</span>
            <span className="badge badge-blue" style={activeGrad ? { background: 'rgba(255,255,255,0.2)', color: '#fff' } : undefined}>{u.total_xp} XP</span>
            <span className="badge badge-amber" style={activeGrad ? { background: 'rgba(255,255,255,0.2)', color: '#fff' } : undefined}>{u.current_streak}d Streak</span>
          </div>

          <div className="flex justify-center gap-2 mt-3" style={{ flexWrap: 'wrap' }}>
            {!isTvMode && (
              <button
                type="button"
                className="btn btn-outline btn-sm"
                style={activeGrad ? { background: 'rgba(255,255,255,0.18)', color: '#fff', borderColor: 'rgba(255,255,255,0.35)' } : undefined}
                onClick={() => openSubPage('profile')}
              >
                Edit Profile
              </button>
            )}
            {isStaff && !isTvMode && (
              <Link to="/admin" className="btn btn-primary btn-sm">
                <ShieldCheck size={14} /> {u.role === 'teacher' ? 'Content Studio' : 'Admin Panel'}
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* ACCOUNT */}
      {!isTvMode && (
        <SectionGroup title="Account">
          <SettingsRow icon={UserIcon} iconBg="#2563EB" title="Edit Profile" subtitle="Name, username, bio, target IELTS band" onClick={() => openSubPage('profile')} />
          <Divider />
          <SettingsRow icon={Lock} iconBg="#16A34A" title="Security & Devices" subtitle="Password, sign-in methods & active devices" onClick={() => openSubPage('security')} />

          {u.role === 'student' && (
            <>
              <Divider />
              <SettingsRow icon={GraduationCap} iconBg="#7C3AED" title="Become a Teacher" subtitle={teacherApp?.status === 'pending' ? `Pending review (IELTS ${teacherApp.ielts_score})` : 'Apply to create lessons'} onClick={() => openSubPage('teacher')} />
            </>
          )}
        </SectionGroup>
      )}

      {/* PREFERENCES */}
      {!isTvMode && (
        <SectionGroup title="Preferences">
          <SettingsRow icon={Globe} iconBg="#0891B2" title="Language & Timezone" subtitle={`${form.ui_language === 'uz' ? 'Uzbek' : 'English'} · ${form.timezone}`} onClick={() => openSubPage('language')} />
          <Divider />
          <SettingsRow icon={Sliders} iconBg="#4F46E5" title="Navigation Bar" subtitle={`${2 + middleNavKeys.filter((k) => k !== 'admin' || isStaff).length} / 5 items active`} onClick={() => openSubPage('navigators')} />
          <Divider />
          <SettingsRow icon={Crown} iconBg="#D97706" title="Premium Profile & Design" subtitle={hasPremium ? 'Active · Customize theme & status' : 'Gradients, patterns, chat accents'} onClick={() => openSubPage('premium')} />
          <Divider />
          <SettingsRow icon={Code2} iconBg="#0F172A" title="Custom Page (/userpage)" subtitle={hasPremium ? `uzarticle.online/userpage/${u.username}` : 'Premium · Fullscreen HTML / AI page'} onClick={() => openSubPage('page')} />
        </SectionGroup>
      )}

      {/* WALLET & LEARNING */}
      <SectionGroup title="Wallet & Learning">
        <SettingsRow icon={Wallet} iconBg="#059669" title="Wallet & Premium" subtitle="Coins, Gems, gifts & subscription" to="/wallet" />
        <Divider />
        <SettingsRow icon={Award} iconBg="#EAB308" title="Achievements" rightLabel={`${(data.achievements || []).filter((a) => a.unlocked_at).length}/${(data.achievements || []).length}`} onClick={() => openSubPage('achievements')} />
        <Divider />
        <SettingsRow icon={Bookmark} iconBg="#EC4899" title="Saved Articles" rightLabel={String(data.saved_articles?.length || 0)} onClick={() => openSubPage('articles')} />
        <Divider />
        <SettingsRow icon={BookMarked} iconBg="#F97316" title="Vocabulary Collection" rightLabel={String(data.saved_vocab?.length || 0)} onClick={() => openSubPage('vocab')} />
      </SectionGroup>

      {/* ARTICLE ANDROID APP ONLY */}
      {typeof window !== 'undefined' && window.ArticleApp && (
        <SectionGroup title="Article App">
          <SettingsRow
            icon={HardDrive}
            iconBg="#2563EB"
            title="Data & Storage"
            subtitle="Traffic usage, 7-day chart & downloads"
            onClick={() => window.ArticleApp.openDataStorage?.()}
          />
          <Divider />
          <SettingsRow
            icon={RefreshCw}
            iconBg="#059669"
            title="Check for Updates"
            subtitle="Check latest Article APK version"
            rightLabel={window.ArticleApp.getVersion ? `v${window.ArticleApp.getVersion()}` : ''}
            onClick={() => {
              window.ArticleApp.checkUpdate?.();
              addToast('Checking for updates...', 'info');
            }}
          />
          <Divider />
          <SettingsRow
            icon={Trash2}
            iconBg="#F59E0B"
            title="Clear App Cache"
            subtitle="Free temporary space without logging out"
            onClick={() => {
              window.ArticleApp.clearCache?.();
              addToast('App cache cleared!', 'success');
            }}
          />
          {window.ArticleApp.isBiometricAvailable?.() && (
            <>
              <Divider />
              <SettingsRow
                icon={Fingerprint}
                iconBg="#7C3AED"
                title="Biometric App Lock"
                subtitle="Require fingerprint or screen lock on open"
                rightLabel={bioEnabled ? 'On' : 'Off'}
                onClick={() => {
                  const next = !bioEnabled;
                  window.ArticleApp.setBiometricEnabled?.(next);
                  setBioEnabled(next);
                  window.ArticleApp.updateWidget?.(
                    Number(u.streak_days || data.streak_days || 0),
                    Number(u.coins || data.coins || 0),
                    'Resilient',
                    'Able to recover quickly from difficulties'
                  );
                  addToast(next ? 'Biometric lock enabled' : 'Biometric lock disabled', 'success');
                }}
              />
            </>
          )}
        </SectionGroup>
      )}

      {/* HELP & OFFICIAL */}
      <SectionGroup title="Help & Official">
        <SettingsRow icon={Megaphone} iconBg="#2563EB" title="Article Channel" subtitle="@article · Official announcements" to="/suhbat?to=article" />
        <Divider />
        <SettingsRow icon={Send} iconBg="#0284C7" title="Official Telegram" subtitle="t.me/UzArticleOnline" href="https://t.me/UzArticleOnline" external />
        <Divider />
        <SettingsRow icon={Bug} iconBg="#EF4444" title="Report a Bug" subtitle="help@uzarticle.online" href={buildSupportMailto('bug', { username: u.username })} />
        <Divider />
        <SettingsRow icon={HelpCircle} iconBg="#14B8A6" title="Contact Support" subtitle="help@uzarticle.online" href={buildSupportMailto('support', { username: u.username })} />
        <Divider />
        <SettingsRow icon={Handshake} iconBg="#8B5CF6" title="Partnership" subtitle="help@uzarticle.online" href={buildSupportMailto('partnership', { username: u.username })} />
        <Divider />
        <SettingsRow icon={Info} iconBg="#64748B" title="Docs & Help Center" subtitle="Guides, FAQ, Privacy & Support" href="https://docs.uzarticle.online" />
        <Divider />
        <SettingsRow icon={FileText} iconBg="#475569" title="Privacy & Terms" to="/terms" />
      </SectionGroup>

      {!isTvMode && (
        <SectionGroup>
          <SettingsRow icon={LogOut} iconBg="#DC2626" title="Log Out" danger onClick={handleLogout} />
        </SectionGroup>
      )}
    </div>
  );
}
