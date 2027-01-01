import React from 'react';

const CONTAINERS: [number, number, number, number, string][] = [
  [36,1,13,6,'#9e2a2b'],[50,1,13,6,'#1d4e89'],[64,1,13,6,'#c87d32'],
  [78,1,13,6,'#2a6f68'],[92,1,13,6,'#b54434'],[106,1,13,6,'#3b5998'],
  [41,-5,13,6,'#2b6cb0'],[55,-5,13,6,'#b85d19'],[69,-5,13,6,'#8c2d19'],
  [83,-5,13,6,'#2c7a7b'],[97,-5,13,6,'#9c4221'],
  [52,-11,13,6,'#a8383b'],[66,-11,13,6,'#285e61'],[80,-11,13,6,'#b7791f']
];

export function CatCargoShip() {
  return (
    <g className="nc-ship-cargo">
      <g transform="translate(0, 504) scale(0.76)">
        <ellipse cx="82" cy="18" rx="94" ry="3.2" fill="#72efdd" opacity="0.2" />
        <line x1="168" y1="17" x2="215" y2="17" stroke="#90e0ef" strokeWidth="1.3" strokeDasharray="5,4" opacity="0.32" />
        <polygon points="4,6 24,6 26,8 142,8 145,5 162,5 156,17 16,17" fill="#0d1526" />
        <polygon points="16,14 156,14 154,17 18,17" fill="#7f1d1d" opacity="0.85" />
        <line x1="12" y1="10" x2="158" y2="10" stroke="#94a3b8" strokeWidth="0.9" opacity="0.45" />
        <line x1="13" y1="6" x2="13" y2="-6" stroke="#94a3b8" strokeWidth="1.2" />
        <circle cx="13" cy="-7" r="3" fill="#fff3b0" opacity="0.35" />
        <circle cx="13" cy="-7" r="1.4" fill="#fffdf2" />
        {CONTAINERS.map(([cx, cy, cw, ch, fill], idx) => (
          <rect key={idx} x={cx} y={cy} width={cw} height={ch} rx="0.6" fill={fill} stroke="#090f1d" strokeWidth="0.6" />
        ))}
        <rect x="126" y="-12" width="16" height="20" rx="1" fill="#cbd5e1" />
        <rect x="123" y="-15" width="21" height="4" rx="0.8" fill="#e2e8f0" />
        <rect x="124" y="-14" width="13" height="2" fill="#38bdf8" opacity="0.85" />
        {[129, 134, 139].map((wx) => (
          <React.Fragment key={wx}>
            <rect x={wx} y="-9" width="2.4" height="2" fill="#ffd166" />
            <rect x={wx} y="-4" width="2.4" height="2" fill="#ffd166" />
          </React.Fragment>
        ))}
        <rect x="145" y="-10" width="6" height="15" rx="0.8" fill="#991b1b" />
        <rect x="145" y="-10" width="6" height="3" fill="#0f172a" />
        <line x1="133" y1="-15" x2="133" y2="-24" stroke="#cbd5e1" strokeWidth="1.2" />
        <line x1="129" y1="-21" x2="137" y2="-21" stroke="#cbd5e1" strokeWidth="1" />
        <circle cx="133" cy="-25" r="2.8" fill="#ff3b5c" opacity="0.4" className="nc-blink-a" />
        <circle cx="133" cy="-25" r="1.4" fill="#ff3b5c" className="nc-blink-a" />
        <circle cx="8" cy="7" r="1.6" fill="#38ff88" />
        <circle cx="158" cy="7" r="1.6" fill="#ff4d6d" />
      </g>
    </g>
  );
}
