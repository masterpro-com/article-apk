import React from 'react';

export const PREMIUM_GRADIENTS = [
  { key: 'midnight', label: 'Midnight Navy', bg: 'linear-gradient(135deg, #0B1F3A 0%, #1E3A8A 100%)', text: '#FFFFFF', sub: '#CBD5E1' },
  { key: 'indigo', label: 'Royal Indigo', bg: 'linear-gradient(135deg, #312E81 0%, #6366F1 100%)', text: '#FFFFFF', sub: '#E0E7FF' },
  { key: 'emerald', label: 'Emerald Aura', bg: 'linear-gradient(135deg, #064E3B 0%, #10B981 100%)', text: '#FFFFFF', sub: '#D1FAE5' },
  { key: 'sunset', label: 'Sunset Gold', bg: 'linear-gradient(135deg, #92400E 0%, #F59E0B 100%)', text: '#FFFFFF', sub: '#FEF3C7' },
  { key: 'rose', label: 'Rose Quartz', bg: 'linear-gradient(135deg, #881337 0%, #F43F5E 100%)', text: '#FFFFFF', sub: '#FFE4E6' },
  { key: 'teal', label: 'Arctic Teal', bg: 'linear-gradient(135deg, #134E4A 0%, #14B8A6 100%)', text: '#FFFFFF', sub: '#CCFBF1' },
  { key: 'obsidian', label: 'Obsidian', bg: 'linear-gradient(135deg, #0F172A 0%, #334155 100%)', text: '#FFFFFF', sub: '#CBD5E1' },
  { key: 'crimson', label: 'Crimson Velvet', bg: 'linear-gradient(135deg, #7F1D1D 0%, #DC2626 100%)', text: '#FFFFFF', sub: '#FEE2E2' },
  { key: 'violet', label: 'Cosmic Violet', bg: 'linear-gradient(135deg, #4C1D95 0%, #A855F7 100%)', text: '#FFFFFF', sub: '#F3E8FF' },
  { key: 'ocean', label: 'Deep Ocean', bg: 'linear-gradient(135deg, #0C4A6E 0%, #0284C7 100%)', text: '#FFFFFF', sub: '#E0F2FE' },
];

export const PREMIUM_PATTERNS = [
  { key: 'diamonds', label: 'Diamonds', glyph: '💎' },
  { key: 'stars', label: 'Stars', glyph: '⭐' },
  { key: 'books', label: 'Books', glyph: '📚' },
  { key: 'gradcap', label: 'Scholar', glyph: '🎓' },
  { key: 'lightning', label: 'Bolt', glyph: '⚡' },
  { key: 'sparkles', label: 'Sparkles', glyph: '✨' },
  { key: 'crown', label: 'Crown', glyph: '👑' },
  { key: 'flame', label: 'Flame', glyph: '🔥' },
  { key: 'compass', label: 'Compass', glyph: '🧭' },
  { key: 'feather', label: 'Quill', glyph: '🪶' },
  { key: 'music', label: 'Music', glyph: '🎵' },
  { key: 'planet', label: 'Planet', glyph: '🪐' },
  { key: 'infinity', label: 'Infinity', glyph: '∞' },
  { key: 'hexagon', label: 'Hexagon', glyph: '⬡' },
  { key: 'waves', label: 'Waves', glyph: '〰' },
  { key: 'dots', label: 'Constellation', glyph: '✦' },
  { key: 'grid', label: 'Grid', glyph: '❖' },
  { key: 'hearts', label: 'Hearts', glyph: '♥' },
  { key: 'trophy', label: 'Trophy', glyph: '🏆' },
  { key: 'rocket', label: 'Rocket', glyph: '🚀' },
];

export const CHAT_ACCENTS = [
  { key: 'blue', label: 'Classic Blue', bg: '#2563EB', light: '#EFF6FF', text: '#1D4ED8' },
  { key: 'purple', label: 'Royal Purple', bg: '#7C3AED', light: '#F5F3FF', text: '#6D28D9' },
  { key: 'emerald', label: 'Emerald', bg: '#059669', light: '#ECFDF5', text: '#047857' },
  { key: 'gold', label: 'Amber Gold', bg: '#D97706', light: '#FFFBEB', text: '#B45309' },
  { key: 'rose', label: 'Rose Pink', bg: '#E11D48', light: '#FFF1F2', text: '#BE123C' },
  { key: 'teal', label: 'Ocean Teal', bg: '#0D9488', light: '#F0FDFA', text: '#0F766E' },
];

export const MESSAGE_EFFECTS = [
  { key: 'confetti', icon: '🎉', label: 'Confetti' },
  { key: 'fire', icon: '🔥', label: 'Fire' },
  { key: 'gems', icon: '💎', label: 'Gems' },
  { key: 'sparkles', icon: '✨', label: 'Sparkles' },
  { key: 'heart', icon: '❤️', label: 'Heart' },
];

export const STATUS_EMOJIS = ['👑', '🔥', '💎', '🎓', '⚡', '🚀', '✨', '🎯', '🦁', '🌙', '☕', '🎧'];

export function isUserPremium(user) {
  if (!user) return false;
  if (user.is_premium) return true;
  if (['admin', 'super_admin'].includes(user.role)) return true;
  if (user.premium_until && new Date(user.premium_until).getTime() > Date.now()) return true;
  return false;
}

export function getGradientObj(key) {
  return PREMIUM_GRADIENTS.find((g) => g.key === key) || null;
}

export function getChatAccentObj(key) {
  return CHAT_ACCENTS.find((a) => a.key === key) || CHAT_ACCENTS[0];
}

export function getPatternBgStyle(patternKey) {
  const p = PREMIUM_PATTERNS.find((x) => x.key === patternKey);
  if (!p) return {};
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="84" height="84" viewBox="0 0 84 84"><text x="14" y="28" font-size="16" opacity="0.16" fill="#ffffff">${p.glyph}</text><text x="52" y="68" font-size="14" opacity="0.12" fill="#ffffff">${p.glyph}</text></svg>`;
  return {
    backgroundImage: `url("data:image/svg+xml,${encodeURIComponent(svg)}")`,
    backgroundRepeat: 'repeat',
  };
}

export function compressSquareStatusImage(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file'));
      img.onload = () => {
        const size = 64;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        let dataUrl = canvas.toDataURL('image/webp', 0.8);
        if (!dataUrl.startsWith('data:image/webp') || dataUrl.length > 20000) {
          dataUrl = canvas.toDataURL('image/png');
        }
        if (dataUrl.length > 24000) {
          dataUrl = canvas.toDataURL('image/jpeg', 0.72);
        }
        resolve(dataUrl);
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

export function StatusIcon({ user, size = 18 }) {
  if (!user || !isUserPremium(user)) return null;
  if (user.status_type === 'image' && user.status_value) {
    return (
      <img
        src={user.status_value}
        alt="status"
        style={{
          width: size,
          height: size,
          borderRadius: Math.max(3, Math.round(size * 0.22)),
          objectFit: 'cover',
          display: 'inline-block',
          verticalAlign: 'middle',
          flexShrink: 0,
        }}
      />
    );
  }
  if (user.status_type === 'emoji' && user.status_value) {
    return (
      <span
        style={{
          fontSize: `${size}px`,
          lineHeight: 1,
          display: 'inline-flex',
          alignItems: 'center',
          verticalAlign: 'middle',
        }}
      >
        {user.status_value}
      </span>
    );
  }
  return null;
}
