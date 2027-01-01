import React from 'react';

export function CatYachtShip() {
  return (
    <g className="nc-ship-yacht">
      <g transform="translate(0, 654) scale(1.25)">
        <ellipse cx="48" cy="19" rx="58" ry="3.6" fill="#bae6fd" opacity="0.22" />
        <polygon points="18,20 76,20 66,34 28,34" fill="#dbeafe" opacity="0.1" />
        <line x1="88" y1="18" x2="128" y2="18" stroke="#e0f2fe" strokeWidth="1.5" strokeDasharray="6,4" opacity="0.36" />

        <line x1="46" y1="10" x2="46" y2="-56" stroke="#e2e8f0" strokeWidth="1.8" strokeLinecap="round" />
        <line x1="46" y1="6" x2="82" y2="5" stroke="#cbd5e1" strokeWidth="1.5" strokeLinecap="round" />

        <path d="M 44 -50 Q 24 -22 10 9 L 44 8 Z" fill="#dbeafe" opacity="0.92" />
        <path d="M 44 -50 Q 24 -22 10 9" fill="none" stroke="#ffffff" strokeWidth="1" opacity="0.8" />
        <path d="M 48 -54 Q 68 -24 81 4 L 48 6 Z" fill="#f8fafc" opacity="0.96" />
        <path d="M 48 -54 Q 68 -24 81 4" fill="none" stroke="#ffe89e" strokeWidth="1.1" opacity="0.7" />

        <path d="M 4 9 L 88 8 L 83 18 L 19 18 Q 10 15 4 9 Z" fill="#0f172a" />
        <path d="M 6 10 L 87 9" stroke="#f8fafc" strokeWidth="1.6" strokeLinecap="round" />
        <path d="M 14 14 L 84 13" stroke="#38bdf8" strokeWidth="1" opacity="0.8" />

        <path d="M 34 8 L 42 4 L 64 4 L 70 8 Z" fill="#e2e8f0" />
        <rect x="44" y="5.2" width="6" height="1.8" rx="0.6" fill="#ffd166" />
        <rect x="53" y="5.2" width="6" height="1.8" rx="0.6" fill="#ffd166" />

        <circle cx="46" cy="-58" r="3.8" fill="#fff3b0" opacity="0.42" className="nc-blink-a" />
        <circle cx="46" cy="-58" r="1.8" fill="#ffffff" />
        <circle cx="9" cy="9.5" r="1.8" fill="#38ff88" />
      </g>
    </g>
  );
}
