import React from 'react';

interface ZyqoraLogoProps {
  size?: number;
  showWordmark?: boolean;
  animated?: boolean;
}

export function ZyqoraLogo({
  size = 34,
  showWordmark = true,
  animated = false,
}: ZyqoraLogoProps) {
  return (
    <span className="inline-flex items-center gap-3 whitespace-nowrap shrink-0">
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={animated ? 'transition-transform duration-500 hover:scale-105' : ''}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="zyqoraRingGrad" x1="6" y1="8" x2="58" y2="56" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#00D9FF" />
            <stop offset="50%" stopColor="#A855F7" />
            <stop offset="100%" stopColor="#2563EB" />
          </linearGradient>
          <linearGradient id="zyqoraZGrad" x1="18" y1="18" x2="46" y2="46" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="55%" stopColor="#00D9FF" />
            <stop offset="100%" stopColor="#A855F7" />
          </linearGradient>
        </defs>

        {/* Outer orbital ring */}
        <circle
          cx="32"
          cy="32"
          r="27"
          stroke="url(#zyqoraRingGrad)"
          strokeWidth="1.75"
          strokeOpacity="0.65"
          strokeDasharray="110 24"
        />
        {/* Tilted energy ring */}
        <ellipse
          cx="32"
          cy="32"
          rx="28"
          ry="12"
          transform="rotate(-24 32 32)"
          stroke="#00D9FF"
          strokeOpacity="0.45"
          strokeWidth="1.4"
        />
        {/* Inner core hexagon/circle */}
        <circle cx="32" cy="32" r="18" fill="#080817" stroke="url(#zyqoraRingGrad)" strokeWidth="1.5" />
        {/* Abstract Z letterform */}
        <path
          d="M22 23H42L23.5 41H42"
          stroke="url(#zyqoraZGrad)"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Digital node accents */}
        <circle cx="42" cy="23" r="2.3" fill="#00D9FF" />
        <circle cx="23.5" cy="41" r="2.3" fill="#A855F7" />
      </svg>
      {showWordmark && (
        <span className="font-display text-lg font-semibold tracking-[0.06em] text-white">
          ZYQORA <span className="text-[#00D9FF] font-medium">AI</span>
        </span>
      )}
    </span>
  );
}
