import React, { useEffect, useState } from 'react';
import { NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { LogOut, Flame, Sparkles, Globe, Tv, Menu, X, Lock } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ALL_NAV_ITEMS, getBottomNavItems } from '../utils/navConfig';
import { AiAssistantOverlay } from './AiAssistantOverlay';

const GROUP_LABELS = {
  main: 'Main',
  games: 'Games & Practice',
  tools: 'Tools',
  system: 'System',
};

export function Layout() {
  const { user, publicConfig, uiLang, changeLanguage, isTvMode, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [navVersion, setNavVersion] = useState(0);

  const isChatRoute = location.pathname.startsWith('/suhbat');
  const isStaff = Boolean(user && ['teacher', 'moderator', 'admin', 'super_admin'].includes(user.role));
  const userLevel = user?.current_level || 1;
  const langLockedToEnglish = Boolean(user && userLevel >= 3);

  useEffect(() => {
    if (langLockedToEnglish && uiLang !== 'en') {
      changeLanguage('en');
    }
  }, [langLockedToEnglish, uiLang, changeLanguage]);

  useEffect(() => {
    setDrawerOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const onUpdate = () => setNavVersion((v) => v + 1);
    window.addEventListener('article-nav-updated', onUpdate);
    return () => window.removeEventListener('article-nav-updated', onUpdate);
  }, []);

  const visibleNavItems = ALL_NAV_ITEMS
    .filter((item) => !item.staffOnly || (isStaff && !isTvMode))
    .map((item) =>
      item.key === 'admin' && user?.role === 'teacher'
        ? { ...item, label: 'Studio' }
        : item
    );

  void navVersion;
  const bottomNavItems = getBottomNavItems(isStaff, isTvMode, user?.role || '');

  const handleLogout = async () => {
    setDrawerOpen(false);
    await logout();
    navigate('/');
  };

  const renderSidebarLinks = (onItemClick) => {
    const groups = ['main', 'games', 'tools', 'system'];
    return groups.map((groupKey) => {
      const items = visibleNavItems.filter((i) => i.group === groupKey);
      if (items.length === 0) return null;
      return (
        <div key={groupKey}>
          <div className="nav-group-label">{GROUP_LABELS[groupKey]}</div>
          {items.map((item) => {
            const Icon = item.icon;
            if (item.soon) {
              return (
                <div
                  key={item.key}
                  className="nav-item"
                  aria-disabled="true"
                  style={{
                    opacity: 0.65,
                    cursor: 'not-allowed',
                    justifyContent: 'space-between',
                  }}
                >
                  <span style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <Icon size={18} />
                    <span>{item.label}</span>
                  </span>
                  <span
                    style={{
                      fontSize: '0.62rem',
                      fontWeight: 800,
                      letterSpacing: '0.06em',
                      padding: '0.15rem 0.45rem',
                      borderRadius: 999,
                      background: 'rgba(59, 130, 246, 0.22)',
                      color: '#93C5FD',
                      border: '1px solid rgba(147, 197, 253, 0.35)',
                    }}
                  >
                    SOON
                  </span>
                </div>
              );
            }
            return (
              <NavLink
                key={item.key}
                to={item.to}
                onClick={onItemClick}
                className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
              >
                <Icon size={18} />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </div>
      );
    });
  };

  const renderSidebarFooter = () => (
    <div style={{ borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: '0.75rem', marginTop: '0.75rem' }}>
      {!isTvMode && (
        langLockedToEnglish ? (
          <div
            className="nav-item"
            title="English-only mode is active from Level 3+"
            style={{ opacity: 0.72, cursor: 'default', justifyContent: 'space-between' }}
          >
            <span style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <Globe size={18} />
              <span>English (Lv.3+)</span>
            </span>
            <Lock size={14} />
          </div>
        ) : (
          <button
            onClick={() => changeLanguage(uiLang === 'uz' ? 'en' : 'uz')}
            className="nav-item"
            style={{ width: '100%', background: 'transparent', border: 'none', cursor: 'pointer', textAlign: 'left' }}
          >
            <Globe size={18} />
            <span>{uiLang === 'uz' ? 'Uzbek -> English' : 'English -> Uzbek'}</span>
          </button>
        )
      )}
      {user && (
        <button
          onClick={handleLogout}
          className="nav-item"
          style={{ width: '100%', background: 'transparent', border: 'none', cursor: 'pointer', textAlign: 'left', color: '#FCA5A5' }}
        >
          <LogOut size={18} />
          <span>Log Out</span>
        </button>
      )}
    </div>
  );

  return (
    <div className="app-shell" style={isTvMode ? { fontSize: '1.12rem' } : undefined}>
      {/* Desktop Navy Sidebar */}
      <aside className="sidebar">
        <div className="brand-logo">
          {publicConfig.brand_logo_url ? (
            <img src={publicConfig.brand_logo_url} alt="Article" style={{ width: 36, height: 36, borderRadius: 10, objectFit: 'cover' }} />
          ) : (
            <div className="brand-mark">A</div>
          )}
          <div>
            <div className="brand-title">Article</div>
            <div className="brand-sub">Learn. Practice. Improve.</div>
          </div>
        </div>

        <nav className="nav-links">
          {renderSidebarLinks()}
        </nav>

        {renderSidebarFooter()}
      </aside>

      {/* Mobile Slide-Out Navy Drawer */}
      {drawerOpen && (
        <div className="drawer-backdrop" onClick={() => setDrawerOpen(false)}>
          <aside className="drawer-panel" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between" style={{ paddingBottom: '0.9rem', borderBottom: '1px solid rgba(255,255,255,0.1)', marginBottom: '0.5rem' }}>
              <div className="flex items-center gap-2">
                {publicConfig.brand_logo_url ? (
                  <img src={publicConfig.brand_logo_url} alt="Article" style={{ width: 34, height: 34, borderRadius: 9, objectFit: 'cover' }} />
                ) : (
                  <div className="brand-mark" style={{ width: 34, height: 34 }}>A</div>
                )}
                <div>
                  <div className="brand-title" style={{ fontSize: '1.05rem' }}>Article</div>
                  <div className="brand-sub">
                    {user ? `${user.display_name || user.username} · Lv.${userLevel}` : 'Learn. Practice. Improve.'}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close menu"
                style={{ background: 'rgba(255,255,255,0.1)', border: 'none', color: '#fff', borderRadius: 8, width: 32, height: 32, display: 'grid', placeItems: 'center', cursor: 'pointer' }}
              >
                <X size={18} />
              </button>
            </div>

            {user && (
              <div style={{ background: 'rgba(255,255,255,0.06)', borderRadius: 10, padding: '0.6rem 0.75rem', marginBottom: '0.4rem', display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: '#E2E8F0' }}>
                <span><Flame size={13} style={{ verticalAlign: 'middle', color: '#FBBF24' }} /> {user.current_streak || 0}d streak</span>
                <span><Sparkles size={13} style={{ verticalAlign: 'middle', color: '#60A5FA' }} /> {user.total_xp || 0} XP</span>
              </div>
            )}

            <nav className="nav-links">
              {renderSidebarLinks(() => setDrawerOpen(false))}
            </nav>

            {renderSidebarFooter()}
          </aside>
        </div>
      )}

      <div className="main-area">
        <header className="topbar">
          <div className="flex items-center gap-2">
            <button
              type="button"
              className="mobile-menu-btn"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open side menu"
            >
              <Menu size={19} />
            </button>
            {publicConfig.brand_logo_url && (
              <img src={publicConfig.brand_logo_url} alt="Article" style={{ width: 26, height: 26, borderRadius: 6, objectFit: 'cover' }} />
            )}
            <strong style={{ color: 'var(--navy-900)' }}>Article</strong>
            {isTvMode && <span className="badge badge-amber"><Tv size={13} /> TV Read-Only</span>}
          </div>

          {user ? (
            <div className="flex items-center gap-2">
              <span className="badge badge-amber"><Flame size={14} /> {user.current_streak || 0}d</span>
              <span className="badge badge-navy"><Sparkles size={14} /> Lv.{userLevel} · {user.total_xp || 0} XP</span>
            </div>
          ) : (
            <NavLink to="/auth" className="btn btn-primary btn-sm">Sign In</NavLink>
          )}
        </header>

        {isTvMode && (
          <div style={{ background: 'var(--amber-50)', borderBottom: '1px solid #FCD34D', padding: '0.55rem 1.5rem', fontSize: '0.86rem', color: '#92400E', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Tv size={16} />
            <span><strong>TV Read-Only Mode:</strong> Viewing only. Submitting answers, chatting, and editing are disabled on TV.</span>
          </div>
        )}

        <main className="page-container" style={isChatRoute ? { padding: 0, maxWidth: "none", height: "calc(100dvh - 58px)", overflow: "hidden" } : undefined}>
          <Outlet />
        </main>
      </div>

      {/* Customizable Mobile Bottom Nav: Home (left locked) + 0..3 custom + Settings (right locked) */}
      <nav className="mobile-nav">
        {bottomNavItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink key={item.key} to={item.to} className={({ isActive }) => `mobile-nav-item ${isActive ? 'active' : ''}`}>
              <Icon size={18} />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>
      <AiAssistantOverlay />
    </div>
  );
}
