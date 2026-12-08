import React from 'react';

export default function Logo({ variant = 'full', size = 34 }) {
  const showWordmark = variant === 'full' || variant === 'loading';

  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: variant === 'loading' ? 14 : 10,
        fontFamily: 'var(--font-display)',
        fontWeight: 800,
        letterSpacing: '-0.02em',
        lineHeight: 1,
      }}
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="ssBrandGrad" x1="6" y1="6" x2="58" y2="58" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#7C3AED" />
            <stop offset="100%" stopColor="#06B6D4" />
          </linearGradient>
        </defs>
        <circle cx="32" cy="32" r="22" stroke="url(#ssBrandGrad)" strokeWidth="4" />
        <ellipse
          cx="32"
          cy="32"
          rx="27"
          ry="11"
          transform="rotate(-24 32 32)"
          stroke="url(#ssBrandGrad)"
          strokeWidth="2.4"
          strokeOpacity="0.8"
        />
        <circle cx="32" cy="32" r="14" fill="url(#ssBrandGrad)" fillOpacity="0.22" />
        <path d="M27.5 24.5L41 32L27.5 39.5V24.5Z" fill="#F8FAFC" />
      </svg>

      {showWordmark && (
        <span style={{ fontSize: variant === 'loading' ? '1.85rem' : '1.25rem' }}>
          <span style={{ color: '#F8FAFC' }}>Stream</span>
          <span
            style={{
              background: 'linear-gradient(135deg, #7C3AED 0%, #06B6D4 100%)',
              WebkitBackgroundClip: 'text',
              backgroundClip: 'text',
              color: 'transparent',
            }}
          >
            Sphere
          </span>
        </span>
      )}
    </span>
  );
}
