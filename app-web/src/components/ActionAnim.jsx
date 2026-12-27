import React, { useEffect } from 'react';

const VALID_ANIMS = ['like', 'success', 'send', 'bookmark'];
const preloaded = new Set();

function preloadGif(name) {
  if (typeof window === 'undefined' || preloaded.has(name)) return;
  preloaded.add(name);
  const img = new Image();
  img.src = `/animations/${name}.gif`;
}

/**
 * 3-state button micro-animation:
 * - active=true  -> plays /animations/<name>.gif immediately from cache
 * - settled=true -> shows /animations/<name>-last.png (pressed/completed state)
 * - settled=false -> shows /animations/<name>-first.png (default/unpressed state)
 */
export function ActionAnim({
  name,
  active = false,
  settled = false,
  size = 18,
  playKey = 0,
  useFrames = true,
  fallback = null,
  style = {},
  filter,
}) {
  useEffect(() => {
    if (VALID_ANIMS.includes(name)) preloadGif(name);
  }, [name]);

  if (!VALID_ANIMS.includes(name)) {
    return fallback;
  }

  let src = null;
  if (active) {
    src = `/animations/${name}.gif`;
  } else if (useFrames) {
    src = settled ? `/animations/${name}-last.png` : `/animations/${name}-first.png`;
  }

  if (!src) {
    return (
      <span
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: size,
          height: size,
          flexShrink: 0,
          ...style,
        }}
      >
        {fallback}
      </span>
    );
  }

  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: size,
        height: size,
        flexShrink: 0,
        animation: active ? 'artBtnPop 0.28s cubic-bezier(0.22, 1, 0.36, 1)' : undefined,
        ...style,
      }}
    >
      {active && (
        <style>{`@keyframes artBtnPop{0%{transform:scale(0.65)}60%{transform:scale(1.18)}100%{transform:scale(1)}}`}</style>
      )}
      <img
        key={active ? `${name}-play-${playKey}` : `${name}-${settled ? 'last' : 'first'}`}
        src={src}
        alt=""
        width={size}
        height={size}
        style={{
          width: size,
          height: size,
          objectFit: 'contain',
          display: 'block',
          filter: filter || undefined,
        }}
      />
    </span>
  );
}
