import React from 'react';

export function CatLinerShip() {
  return (
    <g className="nc-ship-liner">
      <g transform="translate(0, 566) scale(1.06)">
        <ellipse cx="88" cy="24" rx="102" ry="4.2" fill="#ffd166" opacity="0.18" />
        <ellipse cx="88" cy="24" rx="94" ry="3.2" fill="#72efdd" opacity="0.2" />
        <line x1="-28" y1="23" x2="18" y2="23" stroke="#bae6fd" strokeWidth="1.5" strokeDasharray="6,4" opacity="0.35" />

        <polygon points="12,12 168,12 152,24 20,24" fill="#0f172a" />
        <line x1="16" y1="15" x2="162" y2="15" stroke="#38bdf8" strokeWidth="1.4" opacity="0.85" />
        <line x1="18" y1="18" x2="158" y2="18" stroke="#ffd166" strokeWidth="0.9" opacity="0.65" />

        <path d="M 22 5 L 146 5 L 156 12 L 20 12 Z" fill="#e2e8f0" />
        <path d="M 32 -2 L 132 -2 L 142 5 L 30 5 Z" fill="#f1f5f9" />
        <path d="M 46 -8 L 116 -8 L 125 -2 L 44 -2 Z" fill="#cbd5e1" />
        <polygon points="114,-8 124,-2 114,-2" fill="#38bdf8" opacity="0.85" />

        <polygon points="62,-8 72,-8 70,-17 60,-17" fill="#1e293b" />
        <polygon points="60.5,-15 70.5,-15 70,-17 60,-17" fill="#e11d48" />
        <polygon points="82,-8 92,-8 90,-17 80,-17" fill="#1e293b" />
        <polygon points="80.5,-15 90.5,-15 90,-17 80,-17" fill="#e11d48" />

        {[28, 37, 46, 55, 64, 73, 82, 91, 100, 109, 118, 127, 136].map((wx) => (
          <rect key={`d1-${wx}`} x={wx} y="7" width="5.5" height="2.8" rx="0.6" fill="#ffe89e" />
        ))}
        {[38, 47, 56, 65, 74, 83, 92, 101, 110, 119, 126].map((wx) => (
          <rect key={`d2-${wx}`} x={wx} y="0" width="5" height="2.6" rx="0.6" fill="#ffd166" />
        ))}
        {[52, 61, 70, 79, 88, 97, 106].map((wx) => (
          <rect key={`d3-${wx}`} x={wx} y="-6" width="4.5" height="2.4" rx="0.6" fill="#fff3b0" />
        ))}

        <line x1="138" y1="5" x2="138" y2="-9" stroke="#e2e8f0" strokeWidth="1.3" />
        <circle cx="138" cy="-10" r="3.4" fill="#fff3b0" opacity="0.38" />
        <circle cx="138" cy="-10" r="1.7" fill="#ffffff" />
        <line x1="36" y1="-2" x2="36" y2="-13" stroke="#cbd5e1" strokeWidth="1.2" />
        <circle cx="36" cy="-14" r="2.8" fill="#ff3b5c" opacity="0.38" className="nc-blink-b" />
        <circle cx="36" cy="-14" r="1.4" fill="#ff3b5c" className="nc-blink-b" />
        <circle cx="163" cy="12" r="2" fill="#38ff88" />
      </g>
    </g>
  );
}
