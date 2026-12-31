import React from 'react';

export function CatBridgeLayer() {
  return (
    <g id="cat-bridge-layer">
      <g fill="#0c1329">
        <rect x="444" y="458" width="12" height="58" />
        <rect x="478" y="458" width="12" height="58" />
        <rect x="330" y="492" width="18" height="108" />
        <rect x="394" y="492" width="18" height="108" />
        <rect x="175" y="545" width="24" height="185" />
        <rect x="275" y="545" width="24" height="185" />
      </g>

      <polygon points="-240,860 442,458 494,458 265,930" fill="#1b2647" />
      <polygon points="265,930 494,458 502,462 292,950" fill="#0d1326" />
      <polygon points="-240,860 442,458 446,460 -205,872" fill="#3a4d82" />
      <polygon points="260,928 492,458 496,459 272,934" fill="#3a4d82" />

      <line x1="-10" y1="895" x2="469" y2="458.5" stroke="#fbbf24" strokeWidth="3.5" />
      <line x1="-125" y1="877" x2="455.5" y2="458.2" stroke="#cbd5e1" strokeWidth="2.5" strokeDasharray="16 14" opacity="0.65" />
      <line x1="128" y1="912" x2="482" y2="458.8" stroke="#cbd5e1" strokeWidth="2.5" strokeDasharray="16 14" opacity="0.65" />

      <g className="nc-car-up-1">
        <polygon points="-16,-8 16,-8 12,10 -12,10" fill="#ef4444" />
        <circle cx="-8" cy="9" r="3" fill="#ff3355" />
        <circle cx="8" cy="9" r="3" fill="#ff3355" />
      </g>
      <g className="nc-car-up-2">
        <polygon points="-15,-7 15,-7 11,9 -11,9" fill="#38bdf8" />
        <circle cx="-7" cy="8" r="2.8" fill="#ff3355" />
        <circle cx="7" cy="8" r="2.8" fill="#ff3355" />
      </g>
      <g className="nc-car-down-1">
        <polygon points="-12,-9 12,-9 16,9 -16,9" fill="#f8fafc" />
        <polygon points="-14,9 -6,9 -11,26 -21,26" fill="#fff3b0" opacity="0.4" />
        <polygon points="6,9 14,9 21,26 11,26" fill="#fff3b0" opacity="0.4" />
        <circle cx="-9" cy="8" r="3" fill="#ffffff" />
        <circle cx="9" cy="8" r="3" fill="#ffffff" />
      </g>
      <g className="nc-car-down-2">
        <polygon points="-11,-8 11,-8 15,8 -15,8" fill="#fbbf24" />
        <polygon points="-13,8 -5,8 -10,23 -19,23" fill="#fff3b0" opacity="0.38" />
        <polygon points="5,8 13,8 19,23 10,23" fill="#fff3b0" opacity="0.38" />
        <circle cx="-8" cy="7" r="2.8" fill="#ffffff" />
        <circle cx="8" cy="7" r="2.8" fill="#ffffff" />
      </g>
    </g>
  );
}
