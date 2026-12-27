import React from 'react';
import { ShieldCheck, Lock, Baby, Database } from 'lucide-react';
import { PublicHeader } from '../components/PublicHeader';
import { PublicFooter } from '../components/PublicFooter';
import { useAuth } from '../context/AuthContext';

export function PrivacyPage() {
  const { uiLang } = useAuth();
  const isUz = uiLang === 'uz';

  return (
    <div style={{ minHeight: '100vh', background: 'var(--white)', display: 'flex', flexDirection: 'column' }}>
      <PublicHeader />
      <main style={{ maxWidth: 860, margin: '0 auto', padding: '2.5rem 1.5rem 1rem', width: '100%', display: 'grid', gap: '1.25rem' }}>
        <div className="card">
          <h1 style={{ fontSize: '1.5rem', display: 'flex', alignItems: 'center', gap: 10, margin: '0 0 0.25rem' }}>
            <ShieldCheck size={24} color="var(--emerald-600)" /> {isUz ? 'Maxfiylik siyosati (Privacy Policy)' : 'Privacy Policy'}
          </h1>
          <p className="text-muted" style={{ fontSize: '0.86rem', margin: 0 }}>
            Effective Date: December 17, 2026 · Article & Article Kids
          </p>
        </div>

        <section className="card grid" style={{ gap: '0.6rem', lineHeight: 1.65, fontSize: '0.92rem' }}>
          <h2 style={{ fontSize: '1.1rem', display: 'flex', alignItems: 'center', gap: 8, margin: 0 }}>
            <Database size={18} color="var(--blue-600)" /> 1. {isUz ? 'Qaysi maʼlumotlar saqlanadi?' : 'Data We Collect'}
          </h2>
          <ul style={{ margin: 0, paddingLeft: '1.25rem', display: 'grid', gap: '0.35rem' }}>
            <li>{isUz ? 'Akkaunt maʼlumotlari: ism, @username, email (yoki Google/Telegram identifikatori) va profil rasmi.' : 'Account details: display name, @username, email (or Google/Telegram ID), and avatar.'}</li>
            <li>{isUz ? 'Oʻquv natijalari: oʻqilgan maqolalar, saqlangan soʻzlar, insholar, XP, streak va yutuqlar.' : 'Learning progress: completed lessons, saved vocabulary, essays, XP, streak, and badges.'}</li>
            <li>{isUz ? 'Xavfsizlik maʼlumotlari: sessiya cookie’lari va CSRF himoya tokenlari.' : 'Technical security data: session cookies and CSRF protection tokens.'}</li>
          </ul>
        </section>

        <section id="kids" className="card grid" style={{ gap: '0.6rem', lineHeight: 1.65, fontSize: '0.92rem', borderColor: '#6EE7B7', background: '#F0FDF4' }}>
          <h2 style={{ fontSize: '1.1rem', display: 'flex', alignItems: 'center', gap: 8, margin: 0, color: '#065F46' }}>
            <Baby size={18} /> 2. {isUz ? 'Article Kids xavfsizligi' : 'Article Kids Safety Commitment'}
          </h2>
          <p style={{ margin: 0, color: '#064E3B' }}>
            {isUz
              ? 'Article Kids boʻlimida begonalar bilan yozishish (chat), reklama, pullik xaridlar va sovgʻa almashish mavjud emas. Biz bolalarning shaxsiy maʼlumotlarini uchinchi tomonlarga sotmaymiz va ulashmaymiz.'
              : 'Article Kids has no public chat, no third-party advertising, no paid subscriptions, and no gifting. We never sell or share learner data with advertisers.'}
          </p>
        </section>

        <section className="card grid" style={{ gap: '0.6rem', lineHeight: 1.65, fontSize: '0.92rem' }}>
          <h2 style={{ fontSize: '1.1rem', display: 'flex', alignItems: 'center', gap: 8, margin: 0 }}>
            <Lock size={18} color="var(--navy-900)" /> 3. {isUz ? 'Himoya va maʼlumotlarni oʻchirish' : 'Security & Data Rights'}
          </h2>
          <p style={{ margin: 0 }}>
            {isUz
              ? 'Parollar kuchli xeshlash (password_hash) bilan saqlanadi, toʻlov havolalari esa HMAC-SHA256 bilan himoyalanadi. Akkauntingiz yoki maʼlumotlaringizni oʻchirishni soʻrash uchun @support chatiga yoki @UzArticleBot ga murojaat qiling.'
              : 'Passwords are stored using strong cryptographic hashing, and payment tokens are signed with HMAC-SHA256. To request account or data deletion, contact @support in Chats or @UzArticleBot on Telegram.'}
          </p>
        </section>
      </main>
      <div style={{ marginTop: 'auto' }}><PublicFooter /></div>
    </div>
  );
}
