import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { HeartHandshake, GraduationCap, Baby, MessageSquare, Send, Users, Code2, Crown, ArrowUpRight } from 'lucide-react';
import { PublicHeader } from '../components/PublicHeader';
import { PublicFooter } from '../components/PublicFooter';
import { useAuth } from '../context/AuthContext';
import { buildSupportMailto } from '../utils/supportMail';
import { apiRequest } from '../api/client';

const TEAM_MEMBERS = [
  {
    username: 'feruz',
    name: 'Feruz Zakirov',
    role: 'CEO, Founder',
    roleUz: 'Asoschi, CEO',
    icon: Crown,
    accent: '#2563EB',
    bg: '#EFF6FF',
  },
  {
    username: 'muhammadali',
    name: 'Muhammadali Toshpulatov',
    role: 'Developer',
    roleUz: 'Dasturchi (Developer)',
    icon: Code2,
    accent: '#059669',
    bg: '#ECFDF5',
  },
];

export function AboutPage() {
  const { uiLang, user } = useAuth();
  const isUz = uiLang === 'uz';
  const [profiles, setProfiles] = useState({});

  useEffect(() => {
    let active = true;
    TEAM_MEMBERS.forEach((m) => {
      apiRequest(`/public-profile/${encodeURIComponent(m.username)}`)
        .then((res) => {
          if (!active) return;
          const prof = res?.profile || res?.user || res;
          if (prof && (prof.avatar_url || prof.bio || prof.display_name)) {
            setProfiles((prev) => ({ ...prev, [m.username]: prof }));
          }
        })
        .catch(() => {
          // Safe fallback to static team info
        });
    });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div style={{ minHeight: '100vh', background: 'var(--white)', display: 'flex', flexDirection: 'column' }}>
      <PublicHeader />
      <main style={{ maxWidth: 860, margin: '0 auto', padding: '2.5rem 1.5rem 1rem', width: '100%', display: 'grid', gap: '1.25rem' }}>
        <div className="card">
          <h1 style={{ fontSize: '1.5rem', display: 'flex', alignItems: 'center', gap: 10, margin: '0 0 0.35rem' }}>
            <HeartHandshake size={24} color="var(--blue-600)" /> {isUz ? 'Loyiha haqida' : 'About Article'}
          </h1>
          <p className="text-muted" style={{ margin: 0, lineHeight: 1.65, fontSize: '0.94rem' }}>
            {isUz
              ? 'Article — Oʻzbekistondagi va dunyodagi oʻquvchilar uchun sifatli ingliz tili va IELTS taʼlimini qulay, zamonaviy va hamma uchun ochiq qilish maqsadida yaratilgan platforma.'
              : 'Article was built to make high-quality English and IELTS learning accessible, practical, and modern for learners in Uzbekistan and beyond.'}
          </p>
        </div>

        <div className="card" style={{ display: 'grid', gap: '0.9rem' }}>
          <h2 style={{ fontSize: '1.18rem', margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Users size={20} color="var(--blue-600)" />
            {isUz ? 'Platforma egalari va jamoa' : 'Founders & Team'}
          </h2>
          <div className="grid grid-2" style={{ gap: '0.9rem' }}>
            {TEAM_MEMBERS.map((m) => {
              const live = profiles[m.username] || {};
              const avatarUrl = live.avatar_url || '';
              const bio = live.bio || '';
              const Icon = m.icon;
              const initials = m.name
                .split(' ')
                .map((p) => p[0])
                .join('')
                .slice(0, 2)
                .toUpperCase();

              return (
                <Link
                  key={m.username}
                  to={`/@${m.username}`}
                  className="card"
                  style={{
                    textDecoration: 'none',
                    color: 'inherit',
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '0.85rem',
                    padding: '1rem',
                    border: '1px solid var(--slate-200)',
                    transition: 'transform 0.15s ease, box-shadow 0.15s ease',
                  }}
                >
                  {avatarUrl ? (
                    <img
                      src={avatarUrl}
                      alt={m.name}
                      style={{
                        width: 52,
                        height: 52,
                        borderRadius: '50%',
                        objectFit: 'cover',
                        flexShrink: 0,
                        border: `2px solid ${m.bg}`,
                      }}
                    />
                  ) : (
                    <div
                      style={{
                        width: 52,
                        height: 52,
                        borderRadius: '50%',
                        background: m.bg,
                        color: m.accent,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontWeight: 800,
                        fontSize: '1rem',
                        flexShrink: 0,
                      }}
                    >
                      {initials}
                    </div>
                  )}

                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                      <strong style={{ fontSize: '0.98rem' }}>{m.name}</strong>
                      <ArrowUpRight size={15} color="#64748B" />
                    </div>
                    <div
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 4,
                        fontSize: '0.78rem',
                        fontWeight: 700,
                        color: m.accent,
                        background: m.bg,
                        padding: '2px 8px',
                        borderRadius: 999,
                        marginTop: 4,
                      }}
                    >
                      <Icon size={12} /> {isUz ? m.roleUz : m.role}
                    </div>
                    <div className="text-muted" style={{ fontSize: '0.8rem', marginTop: 4 }}>
                      @{m.username}
                    </div>
                    {bio && (
                      <p className="text-muted" style={{ margin: '0.35rem 0 0', fontSize: '0.82rem', lineHeight: 1.45 }}>
                        {bio}
                      </p>
                    )}
                  </div>
                </Link>
              );
            })}
          </div>
        </div>

        <div className="grid grid-2" style={{ gap: '1rem' }}>
          <div className="card">
            <GraduationCap size={22} color="#2563EB" />
            <h3 className="mt-2" style={{ margin: '0.5rem 0 0.3rem' }}>Article (IELTS & Practice)</h3>
            <p className="text-muted" style={{ margin: 0, fontSize: '0.88rem', lineHeight: 1.6 }}>
              {isUz
                ? 'Ingliz tilidan bilimi bor oʻquvchilar uchun Reading, Listening, Speaking (Beta), Writing AI, Vocabulary, Grammar va motivatsion tizim.'
                : 'Built for intermediate and advanced students practicing Reading, Listening, Speaking (Beta), Writing AI, Vocabulary, and Grammar.'}
            </p>
          </div>
          <div className="card">
            <Baby size={22} color="#059669" />
            <h3 className="mt-2" style={{ margin: '0.5rem 0 0.3rem' }}>Article Kids (100% Free)</h3>
            <p className="text-muted" style={{ margin: 0, fontSize: '0.88rem', lineHeight: 1.6 }}>
              {isUz
                ? 'Bolalar va boshlangʻich oʻrganuvchilar uchun bepul, reklamasiz va oʻzbekcha tushuntirishli qadamma-qadam darslar.'
                : 'Free, ad-free step-by-step English lessons with Uzbek support for children and beginners.'}
            </p>
          </div>
        </div>

        <div className="card grid" style={{ gap: '0.75rem' }}>
          <h2 style={{ fontSize: '1.15rem', margin: 0 }}>{isUz ? 'Bogʻlanish va hamkorlik' : 'Contact & Teaching'}</h2>
          <p className="text-muted" style={{ margin: 0, fontSize: '0.9rem', lineHeight: 1.6 }}>
            {isUz
              ? 'Savol, taklif yoki oʻqituvchi sifatida dars qoʻshish istagingiz boʻlsa, rasmiy kanallarimiz orqali bogʻlaning.'
              : 'Reach out for support, feedback, or applying as a teacher to contribute lessons.'}
          </p>
          <div className="flex gap-2" style={{ flexWrap: 'wrap' }}>
            <a href="https://t.me/UzArticleOnline" target="_blank" rel="noopener noreferrer" className="btn btn-outline btn-sm"><Send size={14} /> @UzArticleOnline</a>
            <a href="https://t.me/UzArticleBot" target="_blank" rel="noopener noreferrer" className="btn btn-outline btn-sm"><Send size={14} /> @UzArticleBot</a>
            <Link to="/suhbat?to=support" className="btn btn-primary btn-sm"><MessageSquare size={14} /> @support</Link>
            <a href={buildSupportMailto('bug', { username: user?.username })} className="btn btn-outline btn-sm">{isUz ? 'Bug Report' : 'Report Bug'}</a>
            <a href={buildSupportMailto('support', { username: user?.username })} className="btn btn-outline btn-sm">help@uzarticle.online</a>
            <a href={buildSupportMailto('partnership', { username: user?.username })} className="btn btn-outline btn-sm">{isUz ? 'Hamkorlik' : 'Partnership'}</a>
            <a href={buildSupportMailto('feedback', { username: user?.username })} className="btn btn-outline btn-sm">{isUz ? 'Taklif' : 'Feedback'}</a>
          </div>
        </div>
      </main>
      <div style={{ marginTop: 'auto' }}><PublicFooter /></div>
    </div>
  );
}
