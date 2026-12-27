import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

const ROUTE_META = {
  '/': {
    title: 'Article — Learn. Practice. Improve.',
    description: 'AI-powered IELTS Reading, Writing, Listening, Speaking, Vocabulary, and Grammar learning platform.',
  },
  '/reading': {
    title: 'Article Reading — IELTS Reading Practice',
    description: 'Practice IELTS Reading passages with instant explanations, vocabulary highlights, and progress tracking.',
  },
  '/learn': {
    title: 'Article Learn — Reading, Listening, Speaking, Writing & Grammar',
    description: 'Explore interactive IELTS Reading, Listening, Speaking (Beta), Writing, Vocabulary, and Grammar lessons.',
  },
  '/writing': {
    title: 'Article Writing — AI Essay Feedback',
    description: 'Submit IELTS Task 1 and Task 2 essays and get instant band estimates and actionable AI feedback.',
  },
  '/listening': {
    title: 'Article Listening — IELTS Listening Practice',
    description: 'Improve IELTS listening skills with Practice and Exam modes, audio lessons, and transcripts.',
  },
  '/speaking': {
    title: 'Article Speaking — AI Speaking Simulator (Beta)',
    description: 'Practice IELTS Speaking Part 1, 2, and 3 with live voice-to-text and examiner-style feedback.',
  },
  '/vocabulary': {
    title: 'Article Vocabulary — Smart Word Builder',
    description: 'Master high-value English and IELTS vocabulary with flashcards and quick-saved words.',
  },
  '/flashcards': {
    title: 'Article Flashcards — Vocabulary Practice',
    description: 'Review and memorize your English and IELTS vocabulary cards efficiently.',
  },
  '/grammar': {
    title: 'Article Grammar — English Grammar Lessons',
    description: 'Learn essential English grammar rules with interactive quizzes and clear examples.',
  },
  '/ai': {
    title: 'Article UzFPS AI — AI English Tutor',
    description: 'Chat with UzFPS AI, your personal English & IELTS tutor directly inside Article.',
  },
  '/suhbat': {
    title: 'Article Chats & UzFPS AI Tutor',
    description: 'Connect with peers and chat directly with UzFPS AI inside Article.',
  },
  '/auth': {
    title: 'Article Auth — Sign In or Create Account',
    description: 'Sign in to Article with Google, Telegram, or Email to save your IELTS progress.',
  },
  '/about': {
    title: 'About Article — Founders & Platform',
    description: 'Meet the founders and learn about Article, the modern English and IELTS learning platform.',
  },
  '/guide': {
    title: 'Article Guide — How to Use Article',
    description: 'Step-by-step guide to learning Reading, Writing, Listening, Speaking, and Grammar on Article.',
  },
  '/leaderboard': {
    title: 'Article Leaderboard — Top Learners',
    description: 'See top English learners and XP rankings on Article.',
  },
  '/wheel': {
    title: 'Article Quiz Wheel — Fun English Challenges',
    description: 'Spin the question wheel and earn XP while practicing English.',
  },
  '/privacy': {
    title: 'Privacy Policy — Article',
    description: 'Privacy policy for Article (uzarticle.online).',
  },
  '/terms': {
    title: 'Terms of Service — Article',
    description: 'Terms of service for Article (uzarticle.online).',
  },
};

export function SeoHead() {
  const { pathname } = useLocation();

  useEffect(() => {
    const clean = pathname === '/' ? '/' : pathname.replace(/\/+$/, '');
    const meta = ROUTE_META[clean] || ROUTE_META['/'];
    document.title = meta.title;

    let descTag = document.querySelector('meta[name="description"]');
    if (!descTag) {
      descTag = document.createElement('meta');
      descTag.setAttribute('name', 'description');
      document.head.appendChild(descTag);
    }
    descTag.setAttribute('content', meta.description);

    let canonical = document.querySelector('link[rel="canonical"]');
    if (canonical) {
      canonical.setAttribute('href', `https://uzarticle.online${clean}`);
    }
  }, [pathname]);

  return null;
}
