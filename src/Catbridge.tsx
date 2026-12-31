import React from 'react';

const LEFT_LAMPS = [
  [22, 800, 738, 4.5],
  [164, 690, 646, 3.8],
  [276, 603, 572, 3.1],
  [364, 535, 513, 2.5],
  [432, 483, 469, 1.9],
];

const RIGHT_LAMPS = [
  [380, 800, 738, 4.5],
  [428, 690, 646, 3.8],
  [463, 603, 572, 3.1],
  [491, 535, 513, 2.5],
  [512, 483, 469, 1.9],
];

export function CatBridgeLayer() {
  return (
    <g id="cat-bridge-layer">
      <g fill="#0c1329">
        <rect x="444" y="470" width="8" height="45" />
        <rect x="478" y="470" width="8" height="45" />
        <rect x="330" y="510" width="14" height="90" />
        <rect x="394" y="510" width="14" height="90" />
        <rect x="175" y="575" width="20" height="150" />
        <rect x="275" y="575" width="20" height="150" />
      </g>

      <polygon points="-240,940 442,470 494,470 265,940" fill="#182240" />
      <polygon points="265,940 494,470 502,472 288,940" fill="#0d1326" />
      <polygon points="-240,940 442,470 446,471 -215,940" fill="#3a4d82" />
      <polygon points="260,940 492,470 496,471 272,940" fill="#3a4d82" />

      <line x1="12" y1="940" x2="468.5" y2="470" stroke="#fb923c" strokeWidth="4.5" />
      <line x1="18" y1="940" x2="469.5" y2="470" stroke="#fb923c" strokeWidth="2.5" opacity="0.7" />
      <line x1="-112" y1="940" x2="455.5" y2="470" stroke="#cbd5e1" strokeWidth="2.5" strokeDasharray="16 14" opacity="0.65" />
      <line x1="142" y1="940" x2="482" y2="470" stroke="#cbd5e1" strokeWidth="2.5" strokeDasharray="16 14" opacity="0.65" />

      <g>
        {LEFT_LAMPS.map(([x, y1, y2, r], i) => (
          <React.Fragment key={i}>
            <line x1={x} y1={y1} x2={x} y2={y2} stroke="#475569" strokeWidth={r * 0.65} />
            <circle cx={x} cy={y2} r={r} fill="#fde047" />
            <circle cx={x} cy={y2} r={r * 2.2} fill="#fde047" opacity="0.22" />
          </React.Fragment>
        ))}
        {RIGHT_LAMPS.map(([x, y1, y2, r], i) => (
          <React.Fragment key={i}>
            <line x1={x} y1={y1} x2={x} y2={y2} stroke="#475569" strokeWidth={r * 0.65} />
            <circle cx={x} cy={y2} r={r} fill="#fde047" />
            <circle cx={x} cy={y2} r={r * 2.2} fill="#fde047" opacity="0.22" />
          </React.Fragment>
        ))}
      </g>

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
