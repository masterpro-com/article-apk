import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function PublicHeader() {
  const { user, publicConfig, uiLang, changeLanguage } = useAuth();
  const isUz = uiLang === 'uz';

  return (
    <header style={{ borderBottom: '1px solid var(--slate-200)', background: 'var(--white)', position: 'sticky', top: 0, zIndex: 30 }}>
      <div style={{ padding: '0.85rem 1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', maxWidth: 1180, margin: '0 auto', gap: '0.75rem', flexWrap: 'wrap' }}>
        <Link to="/" className="flex items-center gap-2" style={{ textDecoration: 'none' }}>
          {publicConfig?.brand_logo_url ? (
            <img src={publicConfig.brand_logo_url} alt="Article" style={{ width: 34, height: 34, borderRadius: 9, objectFit: 'cover' }} />
          ) : (
            <div className="brand-mark" style={{ width: 34, height: 34, fontSize: '1rem' }}>A</div>
          )}
          <div>
            <strong style={{ fontSize: '1.1rem', color: 'var(--navy-900)', display: 'block', lineHeight: 1.1 }}>Article</strong>
            <div style={{ fontSize: '0.7rem', color: 'var(--slate-500)' }}>Learn. Practice. Improve.</div>
          </div>
        </Link>

        <nav className="flex items-center gap-3" style={{ fontSize: '0.86rem', flexWrap: 'wrap' }}>
          <Link to="/guide" style={{ color: 'var(--slate-600)', textDecoration: 'none', fontWeight: 500 }}>{isUz ? 'Qoʻllanma' : 'Guide'}</Link>
          <Link to="/about" style={{ color: 'var(--slate-600)', textDecoration: 'none', fontWeight: 500 }}>{isUz ? 'Biz haqimizda' : 'About'}</Link>
          <Link to="/privacy" style={{ color: 'var(--slate-600)', textDecoration: 'none', fontWeight: 500 }}>{isUz ? 'Maxfiylik' : 'Privacy'}</Link>
          <Link to="/terms" style={{ color: 'var(--slate-600)', textDecoration: 'none', fontWeight: 500 }}>{isUz ? 'Shartlar' : 'Terms'}</Link>
        </nav>

        <div className="flex items-center gap-2">
          <button type="button" className="btn btn-outline btn-sm" onClick={() => changeLanguage(isUz ? 'en' : 'uz')}>
            {isUz ? 'UZ / EN' : 'EN / UZ'}
          </button>
          <Link to={user ? '/dashboard' : '/auth'} className="btn btn-primary btn-sm">
            {user ? 'Dashboard' : (isUz ? 'Kirish' : 'Sign In')}
          </Link>
        </div>
      </div>
    </header>
  );
}
