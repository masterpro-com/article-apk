import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { buildSupportMailto } from '../utils/supportMail';

export function PublicFooter() {
  const { uiLang, user } = useAuth();
  const isUz = uiLang === 'uz';

  return (
    <footer style={{ borderTop: '1px solid var(--slate-200)', background: 'var(--slate-50)', marginTop: '3rem' }}>
      <div style={{ maxWidth: 1180, margin: '0 auto', padding: '2.25rem 1.5rem 1.75rem', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '1.5rem' }}>
        <div>
          <div className="flex items-center gap-2" style={{ marginBottom: '0.5rem' }}>
            <div className="brand-mark" style={{ width: 32, height: 32, fontSize: '0.95rem' }}>A</div>
            <strong style={{ color: 'var(--navy-900)', fontSize: '1.05rem' }}>Article</strong>
          </div>
          <p className="text-muted" style={{ fontSize: '0.84rem', margin: 0, lineHeight: 1.55 }}>
            {isUz
              ? 'Bolalar uchun mutlaqo bepul Article Kids va IELTS tayyorgarligi uchun Article ekotizimi.'
              : 'Free beginner English via Article Kids and AI-powered IELTS preparation via Article.'}
          </p>
        </div>

        <div>
          <strong style={{ fontSize: '0.86rem', color: 'var(--navy-900)', display: 'block', marginBottom: '0.55rem' }}>
            {isUz ? 'Platformalar' : 'Platforms'}
          </strong>
          <div className="grid" style={{ gap: '0.35rem', fontSize: '0.84rem' }}>
            <Link to="/reading" style={{ color: 'var(--slate-600)', textDecoration: 'none' }}>Article — Reading & IELTS</Link>
            <a href="https://kids.uzarticle.online" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--slate-600)', textDecoration: 'none' }}>
              Article Kids (100% Free)
            </a>
            <Link to="/leaderboard" style={{ color: 'var(--slate-600)', textDecoration: 'none' }}>Leaderboard</Link>
            <Link to="/auth" style={{ color: 'var(--slate-600)', textDecoration: 'none' }}>{isUz ? 'Kirish / Roʻyxatdan oʻtish' : 'Sign In / Register'}</Link>
          </div>
        </div>

        <div>
          <strong style={{ fontSize: '0.86rem', color: 'var(--navy-900)', display: 'block', marginBottom: '0.55rem' }}>
            {isUz ? 'Hujjatlar va Yordam' : 'Docs & Help'}
          </strong>
          <div className="grid" style={{ gap: '0.35rem', fontSize: '0.84rem' }}>
            <Link to="/guide" style={{ color: 'var(--slate-600)', textDecoration: 'none' }}>{isUz ? 'Qoʻllanma (Guide)' : 'User Guide'}</Link>
            <Link to="/about" style={{ color: 'var(--slate-600)', textDecoration: 'none' }}>{isUz ? 'Loyiha haqida' : 'About Us'}</Link>
            <Link to="/privacy" style={{ color: 'var(--slate-600)', textDecoration: 'none' }}>{isUz ? 'Maxfiylik siyosati' : 'Privacy Policy'}</Link>
            <Link to="/terms" style={{ color: 'var(--slate-600)', textDecoration: 'none' }}>{isUz ? 'Foydalanish shartlari' : 'Terms of Service'}</Link>
          </div>
        </div>

        <div>
          <strong style={{ fontSize: '0.86rem', color: 'var(--navy-900)', display: 'block', marginBottom: '0.55rem' }}>
            {isUz ? 'Rasmiy kanallar' : 'Official Channels'}
          </strong>
          <div className="grid" style={{ gap: '0.35rem', fontSize: '0.84rem' }}>
            <a href="https://t.me/UzArticleOnline" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--slate-600)', textDecoration: 'none' }}>Telegram: @UzArticleOnline</a>
            <a href="https://t.me/UzArticleBot" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--slate-600)', textDecoration: 'none' }}>Bot: @UzArticleBot</a>
            <Link to="/suhbat" style={{ color: 'var(--slate-600)', textDecoration: 'none' }}>Support: @support</Link>
            <a href={buildSupportMailto('bug', { username: user?.username })} style={{ color: 'var(--slate-600)', textDecoration: 'none' }}>{isUz ? 'Xatolik (Bug): help@uzarticle.online' : 'Report a Bug'}</a>
            <a href={buildSupportMailto('partnership', { username: user?.username })} style={{ color: 'var(--slate-600)', textDecoration: 'none' }}>{isUz ? 'Hamkorlik (Email)' : 'Partnership (Email)'}</a>
          </div>
        </div>
      </div>

      <div style={{ borderTop: '1px solid var(--slate-200)', padding: '0.9rem 1.5rem', textAlign: 'center', fontSize: '0.78rem', color: 'var(--slate-500)' }}>
        © 2026 Article Learning Platform · Learn. Practice. Improve.
      </div>
    </footer>
  );
}
