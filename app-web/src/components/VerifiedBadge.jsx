import React from 'react';

export function VerifiedBadge({ size = 16, title = 'Verified' }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-label={title}
      title={title}
      style={{ display: 'inline-block', verticalAlign: 'middle', flexShrink: 0 }}
    >
      <path
        d="M12 2L14.8 4.1L18.3 3.7L19.4 7L22.3 9L21.3 12.3L22.3 15.6L19.4 17.6L18.3 20.9L14.8 20.5L12 22.6L9.2 20.5L5.7 20.9L4.6 17.6L1.7 15.6L2.7 12.3L1.7 9L4.6 7L5.7 3.7L9.2 4.1L12 2Z"
        fill="#2563EB"
      />
      <path
        d="M8.8 12.3L11 14.5L15.6 9.8"
        stroke="#FFFFFF"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
