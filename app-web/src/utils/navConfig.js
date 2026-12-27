import {
  Home,
  MessageSquare,
  BookOpen,
  PlayCircle,
  Settings,
  ShieldCheck,
  Clapperboard,
  Disc3,
  Layers,
  Bookmark,
  Trophy,
  Bot,
  Wallet,
  FileText,
} from 'lucide-react';

export const BOTTOM_NAV_STORAGE_KEY = 'article_bottom_nav_v1';
export const DEFAULT_MIDDLE_KEYS = ['chats', 'learn'];

export const ALL_NAV_ITEMS = [
  { key: 'home', to: '/dashboard', label: 'Home', icon: Home, group: 'main', locked: 'left' },
  { key: 'chats', to: '/suhbat', label: 'Chats', icon: MessageSquare, group: 'main' },
  { key: 'learn', to: '/learn', label: 'Learn', icon: BookOpen, group: 'main' },
  { key: 'media', to: '/media', label: 'Media', icon: PlayCircle, group: 'main' },

  { key: 'wheel', to: '/wheel', label: 'Spin Wheel', icon: Disc3, group: 'games' },
  { key: 'flashcards', to: '/flashcards', label: 'Flashcards', icon: Layers, group: 'games' },

  { key: 'ai', to: '/suhbat?to=uzfps', label: 'UzFPS AI', icon: Bot, group: 'tools' },
  { key: 'saved', to: '/saved', label: 'Saved', icon: Bookmark, group: 'tools' },
  { key: 'leaderboard', to: '/leaderboard', label: 'Leaderboard', icon: Trophy, group: 'tools' },
  { key: 'wallet', to: '/wallet', label: 'Wallet', icon: Wallet, group: 'tools' },

  { key: 'studio', to: '/studio', label: 'Teacher Studio', icon: Clapperboard, group: 'system', staffOnly: true },
  { key: 'admin', to: '/admin', label: 'Admin', icon: ShieldCheck, group: 'system', staffOnly: true },
  { key: 'terms', to: '/terms', label: 'Terms & Policy', icon: FileText, group: 'system' },
  { key: 'settings', to: '/settings', label: 'Settings', icon: Settings, group: 'system', locked: 'right' },
];

export const CUSTOMIZABLE_MIDDLE_KEYS = ALL_NAV_ITEMS
  .filter((item) => !item.locked && !item.soon)
  .map((item) => item.key);

export function getStoredMiddleKeys(isStaff = false) {
  try {
    const raw = localStorage.getItem(BOTTOM_NAV_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        const valid = parsed.filter((k) => {
          const item = ALL_NAV_ITEMS.find((i) => i.key === k);
          if (!item || item.locked || item.soon) return false;
          if (item.staffOnly && !isStaff) return false;
          return true;
        });
        return valid.slice(0, 3); // max 3 middle => max 5 total (with Home + Settings)
      }
    }
  } catch {
    // ignore
  }
  return DEFAULT_MIDDLE_KEYS;
}

export function saveMiddleKeys(keys) {
  const clean = Array.isArray(keys)
    ? keys.filter((k) => CUSTOMIZABLE_MIDDLE_KEYS.includes(k)).slice(0, 3)
    : DEFAULT_MIDDLE_KEYS;
  localStorage.setItem(BOTTOM_NAV_STORAGE_KEY, JSON.stringify(clean));
  window.dispatchEvent(new Event('article-nav-updated'));
  return clean;
}

export function getBottomNavItems(isStaff = false, isTvMode = false, userRole = '') {
  const middleKeys = getStoredMiddleKeys(isStaff && !isTvMode);
  const homeItem = ALL_NAV_ITEMS.find((i) => i.key === 'home');
  const settingsItem = ALL_NAV_ITEMS.find((i) => i.key === 'settings');

  const middleItems = middleKeys
    .map((k) => ALL_NAV_ITEMS.find((i) => i.key === k))
    .filter(Boolean)
    .map((item) =>
      item.key === 'admin' && userRole === 'teacher'
        ? { ...item, label: 'Studio' }
        : item
    );

  // Guaranteed: Home far left, 0..3 middle items, Settings far right (min 2, max 5)
  return [homeItem, ...middleItems, settingsItem];
}
