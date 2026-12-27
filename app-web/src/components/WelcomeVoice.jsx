import { useEffect } from 'react';

const GREETED_KEY = 'article_greeted_v1';
const SESSION_KEY = 'article_greeted_session';
const PREF_KEY = 'article_welcome_voice';

export function WelcomeVoice() {
  useEffect(() => {
    try {
      if (localStorage.getItem(PREF_KEY) === 'off') return;
      if (sessionStorage.getItem(SESSION_KEY) === '1') return;
    } catch {
      return;
    }

    let played = false;
    const playGreeting = () => {
      if (played) return;
      played = true;
      cleanup();
      try {
        const isFirst = localStorage.getItem(GREETED_KEY) !== '1';
        const src = isFirst ? '/audio/welcome-first.mp3' : '/audio/welcome-back.mp3';
        const audio = new Audio(src);
        audio.volume = 0.7;
        const p = audio.play();
        if (p && typeof p.then === 'function') {
          p.then(() => {
            try {
              sessionStorage.setItem(SESSION_KEY, '1');
              if (isFirst) localStorage.setItem(GREETED_KEY, '1');
            } catch {}
          }).catch(() => {});
        } else {
          sessionStorage.setItem(SESSION_KEY, '1');
          if (isFirst) localStorage.setItem(GREETED_KEY, '1');
        }
      } catch {}
    };

    const cleanup = () => {
      window.removeEventListener('pointerdown', playGreeting, true);
      window.removeEventListener('keydown', playGreeting, true);
    };

    window.addEventListener('pointerdown', playGreeting, true);
    window.addEventListener('keydown', playGreeting, true);
    return cleanup;
  }, []);

  return null;
}
