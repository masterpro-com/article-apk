import React from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Baby, Bot, Wallet, ShieldCheck, Compass } from 'lucide-react';
import { PublicHeader } from '../components/PublicHeader';
import { PublicFooter } from '../components/PublicFooter';
import { useAuth } from '../context/AuthContext';

export function GuidePage() {
  const { uiLang } = useAuth();
  const isUz = uiLang === 'uz';

  return (
    <div style={{ minHeight: '100vh', background: 'var(--white)', display: 'flex', flexDirection: 'column' }}>
      <PublicHeader />
      <main style={{ maxWidth: 900, margin: '0 auto', padding: '2.5rem 1.5rem 1rem', width: '100%', display: 'grid', gap: '1.25rem' }}>
        <div className="card" style={{ background: 'linear-gradient(135deg, #0B1F3A, #1E4273)', color: '#fff', border: 'none' }}>
          <h1 style={{ fontSize: '1.65rem', margin: '0 0 0.35rem', display: 'flex', alignItems: 'center', gap: 10, color: '#fff' }}>
            <Compass size={26} /> {isUz ? 'Platforma qoʻllanmasi' : 'Platform User Guide'}
          </h1>
          <p style={{ margin: 0, color: '#CBD5E1', fontSize: '0.94rem' }}>
            {isUz
              ? 'Article va Article Kids boʻlimlaridan samarali foydalanish uchun qisqa yoʻriqnoma.'
              : 'Everything you need to know to get the most out of Article and Article Kids.'}
          </p>
        </div>

        <section id="kids" className="card grid" style={{ gap: '0.6rem', borderColor: '#6EE7B7', background: '#F0FDF4' }}>
          <h2 style={{ fontSize: '1.15rem', margin: 0, display: 'flex', alignItems: 'center', gap: 8, color: '#065F46' }}>
            <Baby size={20} /> Article Kids (kids.uzarticle.online) — 100% Free
          </h2>
          <p style={{ margin: 0, fontSize: '0.92rem', lineHeight: 1.6, color: '#064E3B' }}>
            {isUz
              ? 'Bolalar va ingliz tilini noldan boshlovchilar uchun maxsus boʻlim. Sodda inglizcha atamalar va oʻzbekcha tushuntirishlar bilan qadamma-qadam darslar tuziladi.'
              : 'A dedicated space for children and absolute beginners using simple English terms with Uzbek explanations.'}
          </p>
          <ul style={{ margin: 0, paddingLeft: '1.25rem', fontSize: '0.9rem', color: '#065F46', display: 'grid', gap: '0.3rem' }}>
            <li>{isUz ? 'Premium obuna, reklama va pullik funksiyalar yoʻq.' : 'No Premium plan, no ads, and no paid features.'}</li>
            <li>{isUz ? 'Chat va sovgʻa (Gift) boʻlimlari oʻchirilgan — xavfsiz oʻquv muhiti.' : 'Chat and Gifts are disabled for child safety.'}</li>
            <li>{isUz ? 'Asosiy Article akkaunti bilan kirish imkoniyati.' : 'Uses your main Article account.'}</li>
          </ul>
        </section>

        <section className="card grid" style={{ gap: '0.6rem' }}>
          <h2 style={{ fontSize: '1.15rem', margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
            <BookOpen size={20} color="var(--blue-600)" /> {isUz ? 'Asosiy Article boʻlimlari' : 'Core Article Modules'}
          </h2>
          <ul style={{ margin: 0, paddingLeft: '1.25rem', fontSize: '0.92rem', lineHeight: 1.6, display: 'grid', gap: '0.35rem' }}>
            <li><strong>Reading:</strong> {isUz ? 'B1–C1 maqolalarni oʻqing, nomaʼlum soʻzlarni saqlang va AI tekshiradigan savollarga javob bering.' : 'Read B1–C1 articles, save words inline, and answer comprehension tasks.'}</li>
            <li><strong>Writing AI:</strong> {isUz ? 'Task 1 va Task 2 insholarini yuborib, taxminiy IELTS Band va xatolar tahlilini oling.' : 'Submit Task 1 & Task 2 essays for band feedback and grammar corrections.'}</li>
            <li><strong>Vocabulary & Flashcards:</strong> {isUz ? 'Soʻzlarni oʻzbekcha tarjimasi bilan takrorlang va AI orqali gapda tekshiring.' : 'Review words with Uzbek translations and test usage in sentences.'}</li>
            <li><strong>Grammar:</strong> {isUz ? 'A2–C1 mavzulari va interaktiv mashqlar.' : 'Structured A2–C1 lessons with instant feedback.'}</li>
          </ul>
        </section>

        <section className="card grid" style={{ gap: '0.6rem' }}>
          <h2 style={{ fontSize: '1.15rem', margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Bot size={20} color="var(--blue-600)" /> {isUz ? 'Rasmiy Chat Botlari (Suhbat boʻlimi)' : 'Official Chat Bots'}
          </h2>
          <ul style={{ margin: 0, paddingLeft: '1.25rem', fontSize: '0.92rem', lineHeight: 1.6, display: 'grid', gap: '0.35rem' }}>
            <li><strong>@article:</strong> <code>/stats</code>, <code>/streak</code>, <code>/xp</code>, <code>/daily</code>, <code>/top</code>, <code>/help</code>.</li>
            <li><strong>@wallet:</strong> <code>/balance</code>, <code>/premium</code>, <code>/gifts</code>, <code>/history</code>.</li>
            <li><strong>@support:</strong> <code>/faq</code>, <code>/contact</code>, <code>/bug</code> {isUz ? 'yoki istalgan savol (AI yordamchi).' : 'or ask any question directly.'}</li>
            <li><strong>@uzfps:</strong> {isUz ? 'IELTS, Reading, Writing va Grammar boʻyicha shaxsiy AI mentor.' : 'Your personal AI mentor for IELTS and English.'}</li>
          </ul>
        </section>

        <section className="card grid" style={{ gap: '0.6rem' }}>
          <h2 style={{ fontSize: '1.15rem', margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Wallet size={20} color="#D97706" /> {isUz ? 'Hamyon, Gems, Coins va Gift' : 'Wallet, Gems, Coins & Gifts'}
          </h2>
          <p style={{ margin: 0, fontSize: '0.92rem', lineHeight: 1.6 }}>
            {isUz
              ? 'Coins — oʻqish va mashqlardan topiladigan ichki valyuta. Gems — Premium obuna yoki doʻstlarga sovgʻa (Gift) yuborish uchun ishlatiladi. Chatda yuborilgan Gems/Coin sovgʻasini qabul qiluvchi "View & Claim" tugmasini bosib darhol balansiga oladi.'
              : 'Coins are earned by studying and completing activities. Gems unlock Premium and gifts. Recipients claim incoming Gems/Coins gifts in Direct Chat by tapping View & Claim.'}
          </p>
          <div className="flex gap-2" style={{ flexWrap: 'wrap' }}>
            <Link to="/privacy" className="btn btn-outline btn-sm"><ShieldCheck size={14} /> {isUz ? 'Maxfiylik siyosati' : 'Privacy Policy'}</Link>
            <Link to="/terms" className="btn btn-outline btn-sm">{isUz ? 'Foydalanish shartlari' : 'Terms of Service'}</Link>
          </div>
        </section>
      </main>
      <div style={{ marginTop: 'auto' }}><PublicFooter /></div>
    </div>
  );
}
