import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen, PenTool, BookMarked, CheckSquare, Sparkles, ArrowRight,
  Baby, GraduationCap, ShieldCheck, MessageSquare, HelpCircle, ChevronDown, ChevronUp, FileText
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { PublicHeader } from '../components/PublicHeader';
import { PublicFooter } from '../components/PublicFooter';

export function LandingPage() {
  const { user, uiLang } = useAuth();
  const isUz = uiLang === 'uz';
  const [openFaq, setOpenFaq] = useState(0);

  const faqs = isUz
    ? [
        {
          q: 'Article Kids rostdan ham bepulmi?',
          a: 'Ha. Article Kids (kids.uzarticle.online) bolalar va noldan boshlovchilar uchun mutlaqo bepul — unda Premium obuna, reklama, chat va pullik funksiyalar boʻlmaydi.',
        },
        {
          q: 'Article va Article Kids oʻrtasidagi farq nima?',
          a: 'Article Kids — sodda inglizcha atamalar va oʻzbekcha tushuntirishlar bilan qadamma-qadam boshlangʻich taʼlim. Asosiy Article esa ingliz tilini yaxshi biladigan yoshlar va IELTS nomzodlari uchun Reading, Writing AI, Vocabulary va Grammar mashqlaridir.',
        },
        {
          q: 'Ikkala sayt uchun bitta akkaunt yetarlimi?',
          a: 'Ha. Bir marta roʻyxatdan oʻtasiz va barcha boʻlimlardan (shu jumladan Article Kids ishga tushganda undan ham) yagona akkaunt bilan foydalanasiz.',
        },
        {
          q: 'Qayerdan boshlashimni bilmayapman — yordam bormi?',
          a: 'Ha, Qoʻllanma (/guide) sahifasida har bir boʻlim haqida qisqa yoʻriqnoma bor. Roʻyxatdan oʻtgach, Suhbat boʻlimidagi @support va @uzfps botlaridan ham yordam olishingiz mumkin.',
        },
      ]
    : [
        {
          q: 'Is Article Kids completely free?',
          a: 'Yes. Article Kids (kids.uzarticle.online) is 100% free for young learners and beginners — no Premium tier, no ads, no chat, and no paid walls.',
        },
        {
          q: 'What is the difference between Article and Article Kids?',
          a: 'Article Kids teaches foundational English step by step with simple terms and Uzbek support. Main Article is designed for intermediate to advanced learners preparing for IELTS (Reading, AI Writing evaluation, Vocabulary, and Grammar).',
        },
        {
          q: 'Do I need separate accounts?',
          a: 'No. One Article account works across the ecosystem, including Article Kids once launched.',
        },
        {
          q: 'Where can I read how everything works?',
          a: 'Visit the User Guide (/guide) for a step-by-step overview of every tool, or message @support and @uzfps inside Chats after signing in.',
        },
      ];

  return (
    <div style={{ minHeight: '100vh', background: 'var(--white)', display: 'flex', flexDirection: 'column' }}>
      <PublicHeader />

      {/* HERO */}
      <section style={{ maxWidth: 1180, margin: '0 auto', padding: '3.5rem 1.5rem 2.5rem', textAlign: 'center', width: '100%' }}>
        <span className="badge badge-blue" style={{ marginBottom: '1rem' }}>
          <Sparkles size={14} /> {isUz ? 'Article Ekotizimi · Bepul boshlangʻich taʼlim + IELTS AI' : 'Article Ecosystem · Free Beginner English + IELTS AI'}
        </span>
        <h1 style={{ fontSize: 'clamp(2rem, 4.5vw, 3.25rem)', lineHeight: 1.12, maxWidth: 820, margin: '0 auto 1.1rem', color: 'var(--navy-900)' }}>
          {isUz
            ? 'Noldan boshlovchilar uchun bepul taʼlim. IELTS uchun AI platforma.'
            : 'Free English from zero. AI-powered practice for IELTS.'}
        </h1>
        <p className="text-muted" style={{ maxWidth: 660, margin: '0 auto 2.25rem', fontSize: '1.03rem', lineHeight: 1.65 }}>
          {isUz
            ? 'Oʻzingizga yoki farzandingizga mos yoʻnalishni tanlang: sodda va bepul Article Kids yoki chuqur mashqlar hamda AI tahliliga ega asosiy Article.'
            : 'Choose the right path for you or your child: free, beginner-friendly Article Kids or the main Article IELTS practice platform.'}
        </p>

        {/* DUAL ENTRY CARDS */}
        <div className="grid grid-2" style={{ gap: '1.25rem', textAlign: 'left', maxWidth: 940, margin: '0 auto' }}>
          <div className="card" style={{ padding: '1.65rem', border: '2px solid #2563EB', background: 'linear-gradient(155deg, #F8FAFC 0%, #EFF6FF 100%)', display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            <div className="flex items-center justify-between">
              <div style={{ width: 46, height: 46, borderRadius: 12, background: '#2563EB', color: '#fff', display: 'grid', placeItems: 'center' }}>
                <GraduationCap size={24} />
              </div>
              <span className="badge badge-navy">IELTS & Practice</span>
            </div>
            <div>
              <h2 style={{ fontSize: '1.35rem', margin: '0 0 0.35rem', color: 'var(--navy-900)' }}>Article</h2>
              <p className="text-muted" style={{ margin: 0, fontSize: '0.92rem', lineHeight: 1.55 }}>
                {isUz
                  ? 'Ingliz tilini biladigan yoshlar uchun: B1–C1 maqolalar, IELTS Writing AI baholash, Vocabulary, Grammar va @uzfps AI mentor.'
                  : 'For learners with a solid foundation: B1–C1 reading articles, AI Writing band feedback, Vocabulary, Grammar, and @uzfps AI mentor.'}
              </p>
            </div>
            <div className="flex gap-2" style={{ marginTop: 'auto', flexWrap: 'wrap' }}>
              <Link to={user ? '/dashboard' : '/auth'} className="btn btn-primary btn-sm">
                {user ? (isUz ? 'Dashboardga kirish' : 'Open Dashboard') : (isUz ? 'Bepul boshlash' : 'Start Free')} <ArrowRight size={15} />
              </Link>
              <Link to="/reading" className="btn btn-outline btn-sm">
                {isUz ? 'Maqolalarni koʻrish' : 'Browse Library'}
              </Link>
            </div>
          </div>

          <div className="card" style={{ padding: '1.65rem', border: '2px solid #10B981', background: 'linear-gradient(155deg, #F0FDF4 0%, #ECFDF5 100%)', display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            <div className="flex items-center justify-between">
              <div style={{ width: 46, height: 46, borderRadius: 12, background: '#059669', color: '#fff', display: 'grid', placeItems: 'center' }}>
                <Baby size={24} />
              </div>
              <span className="badge badge-emerald">100% Free · No Premium</span>
            </div>
            <div>
              <h2 style={{ fontSize: '1.35rem', margin: '0 0 0.35rem', color: '#064E3B' }}>Article Kids</h2>
              <p style={{ margin: 0, fontSize: '0.92rem', lineHeight: 1.55, color: '#065F46' }}>
                {isUz
                  ? 'Bolalar va yangi boshlovchilar uchun qadamma-qadam darslar: sodda inglizcha atamalar, oʻzbekcha tushuntirish va reklamasiz xavfsiz muhit.'
                  : 'Step-by-step beginner lessons for kids and new learners: simple English terms, Uzbek support, and a safe ad-free environment.'}
              </p>
            </div>
            <div className="flex gap-2" style={{ marginTop: 'auto', flexWrap: 'wrap' }}>
              <Link to="/guide#kids" className="btn btn-sm" style={{ background: '#059669', color: '#fff' }}>
                {isUz ? 'Darslar haqida (Tez kunda)' : 'Learn More (Coming Soon)'} <ArrowRight size={15} />
              </Link>
              <Link to="/privacy#kids" className="btn btn-outline btn-sm" style={{ borderColor: '#6EE7B7', color: '#065F46' }}>
                <ShieldCheck size={14} /> {isUz ? 'Xavfsizlik' : 'Safety'}
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section style={{ maxWidth: 1180, margin: '0 auto', padding: '1.5rem 1.5rem 2.5rem', width: '100%' }}>
        <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
          <h2 style={{ fontSize: '1.55rem', color: 'var(--navy-900)', margin: '0 0 0.35rem' }}>
            {isUz ? 'Qanday ishlaydi?' : 'How It Works'}
          </h2>
          <p className="text-muted" style={{ margin: 0, fontSize: '0.94rem' }}>
            {isUz ? '3 ta oddiy qadamda oʻqishni boshlang' : 'Start learning in three simple steps'}
          </p>
        </div>
        <div className="grid grid-3" style={{ gap: '1rem' }}>
          {[
            {
              step: '01',
              title: isUz ? 'Bitta akkaunt oching' : 'Create one account',
              desc: isUz ? 'Email, Google yoki Telegram orqali bir necha soniyada roʻyxatdan oʻting.' : 'Sign in with Email, Google, or Telegram in seconds.',
            },
            {
              step: '02',
              title: isUz ? 'Oʻz darajangizni tanlang' : 'Pick your level',
              desc: isUz ? 'Boshlangʻichlar uchun Article Kids, tayyor oʻquvchilar uchun Reading, Writing va Grammar.' : 'Start from zero with Kids or jump into B1–C1 Reading, Writing, and Grammar.',
            },
            {
              step: '03',
              title: isUz ? 'Natija va XP toʻplang' : 'Practice & track progress',
              desc: isUz ? 'AI tahlilini oling, streak saqlang va @article botida statistikani kuzating.' : 'Get instant AI feedback, keep your streak, and check stats via @article.',
            },
          ].map((item) => (
            <div key={item.step} className="card" style={{ padding: '1.25rem' }}>
              <span className="badge badge-blue" style={{ marginBottom: '0.6rem' }}>{item.step}</span>
              <h3 style={{ margin: '0 0 0.35rem', fontSize: '1.05rem' }}>{item.title}</h3>
              <p className="text-muted" style={{ margin: 0, fontSize: '0.88rem', lineHeight: 1.55 }}>{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CORE MODULES */}
      <section style={{ maxWidth: 1180, margin: '0 auto', padding: '1rem 1.5rem 2.5rem', width: '100%' }}>
        <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
          <h2 style={{ fontSize: '1.55rem', color: 'var(--navy-900)', margin: '0 0 0.35rem' }}>
            {isUz ? 'Platformada nimalar bor?' : 'What You Get Inside Article'}
          </h2>
        </div>
        <div className="grid grid-4" style={{ gap: '1rem' }}>
          <div className="card">
            <BookOpen size={24} color="#2563EB" />
            <h3 className="mt-2" style={{ fontSize: '1.02rem' }}>Reading</h3>
            <p className="text-muted" style={{ fontSize: '0.86rem', margin: 0 }}>B1–C1 articles, inline vocabulary, TFNG, and AI-checked comprehension tasks.</p>
          </div>
          <div className="card">
            <PenTool size={24} color="#2563EB" />
            <h3 className="mt-2" style={{ fontSize: '1.02rem' }}>Writing AI</h3>
            <p className="text-muted" style={{ fontSize: '0.86rem', margin: 0 }}>Task 1 & Task 2 evaluation with band estimates, grammar notes, and coherence feedback.</p>
          </div>
          <div className="card">
            <BookMarked size={24} color="#2563EB" />
            <h3 className="mt-2" style={{ fontSize: '1.02rem' }}>Vocabulary</h3>
            <p className="text-muted" style={{ fontSize: '0.86rem', margin: 0 }}>Flashcards, Uzbek translations, saved collections, and AI sentence checks.</p>
          </div>
          <div className="card">
            <CheckSquare size={24} color="#2563EB" />
            <h3 className="mt-2" style={{ fontSize: '1.02rem' }}>Grammar</h3>
            <p className="text-muted" style={{ fontSize: '0.86rem', margin: 0 }}>Structured lessons from A2 to C1 with interactive drills and clear explanations.</p>
          </div>
        </div>
      </section>

      {/* DOCS QUICK LINKS */}
      <section style={{ maxWidth: 1180, margin: '0 auto', padding: '0.5rem 1.5rem 2rem', width: '100%' }}>
        <div className="card flex items-center justify-between" style={{ flexWrap: 'wrap', gap: '1rem', background: 'var(--slate-50)' }}>
          <div className="flex items-center gap-3">
            <FileText size={24} color="var(--navy-900)" />
            <div>
              <strong style={{ color: 'var(--navy-900)' }}>{isUz ? 'Qoʻllanma va rasmiy hujjatlar' : 'Documentation & Legal Center'}</strong>
              <div className="text-muted" style={{ fontSize: '0.84rem' }}>
                {isUz ? 'Platformadan foydalanish, maxfiylik siyosati va shartlar bilan tanishing.' : 'Learn how to use every feature, our privacy protections, and platform terms.'}
              </div>
            </div>
          </div>
          <div className="flex gap-2" style={{ flexWrap: 'wrap' }}>
            <Link to="/guide" className="btn btn-outline btn-sm">{isUz ? 'Qoʻllanma' : 'Guide'}</Link>
            <Link to="/privacy" className="btn btn-outline btn-sm">{isUz ? 'Maxfiylik' : 'Privacy'}</Link>
            <Link to="/terms" className="btn btn-outline btn-sm">{isUz ? 'Shartlar' : 'Terms'}</Link>
            <Link to="/about" className="btn btn-outline btn-sm">{isUz ? 'Biz haqimizda' : 'About'}</Link>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section style={{ maxWidth: 840, margin: '0 auto', padding: '1rem 1.5rem 2rem', width: '100%' }}>
        <h2 style={{ fontSize: '1.45rem', textAlign: 'center', marginBottom: '1.1rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
          <HelpCircle size={22} color="var(--blue-600)" /> {isUz ? 'Koʻp soʻraladigan savollar' : 'Frequently Asked Questions'}
        </h2>
        <div className="grid" style={{ gap: '0.65rem' }}>
          {faqs.map((f, idx) => {
            const open = openFaq === idx;
            return (
              <div key={idx} className="card" style={{ padding: '0.95rem 1.15rem', cursor: 'pointer' }} onClick={() => setOpenFaq(open ? -1 : idx)}>
                <div className="flex items-center justify-between gap-2">
                  <strong style={{ fontSize: '0.95rem', color: 'var(--navy-900)' }}>{f.q}</strong>
                  {open ? <ChevronUp size={18} color="#64748B" /> : <ChevronDown size={18} color="#64748B" />}
                </div>
                {open && <p className="text-muted" style={{ margin: '0.55rem 0 0', fontSize: '0.88rem', lineHeight: 1.6 }}>{f.a}</p>}
              </div>
            );
          })}
        </div>
      </section>

      <div style={{ marginTop: 'auto' }}>
        <PublicFooter />
      </div>
    </div>
  );
}
