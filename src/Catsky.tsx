import React from 'react';

const STARS_A = [
  [45,42,1.6],[115,85,1.2],[190,32,2.1],[275,72,1.4],[355,28,1.8],[430,90,1.3],
  [510,45,2.2],[595,82,1.5],[680,25,1.7],[890,55,2.0],[955,95,1.4],[82,165,1.8],
  [235,145,1.3],[465,155,1.9],[615,135,1.4],[920,160,1.8],[145,225,1.2],[385,205,1.5]
];

const STARS_B = [
  [70,115,1.4],[155,55,1.7],[240,105,1.2],[320,52,2.0],[400,120,1.4],[485,68,1.6],
  [560,110,1.9],[645,58,1.3],[865,115,1.5],[935,38,1.9],[120,195,1.5],[305,175,1.8],
  [535,180,1.3],[945,215,1.6],[205,245,1.4],[445,235,1.7],[625,210,1.5]
];

export function CatSkyLayer() {
  return (
    <g id="cat-sky-layer">
      <rect width="1000" height="472" fill="url(#ncSkyGrad)" />

      <g className="nc-twinkle-a" fill="#ffffff">
        {STARS_A.map(([cx, cy, r], i) => (
          <circle key={i} cx={cx} cy={cy} r={r} />
        ))}
      </g>
      <g className="nc-twinkle-b" fill="#cfe4ff">
        {STARS_B.map(([cx, cy, r], i) => (
          <circle key={i} cx={cx} cy={cy} r={r} />
        ))}
      </g>

      <g className="nc-moon-pulse">
        <circle cx="745" cy="200" r="360" fill="url(#ncMoonWide)" />
        <circle cx="745" cy="200" r="210" fill="url(#ncMoonHalo)" />
      </g>
      <circle cx="745" cy="200" r="108" fill="url(#ncMoonDisc)" />
      <g fill="#e6cf65" opacity="0.55">
        <circle cx="712" cy="175" r="18" />
        <circle cx="768" cy="162" r="12" />
        <circle cx="775" cy="222" r="22" />
        <circle cx="722" cy="235" r="10" />
        <circle cx="746" cy="198" r="7" />
      </g>

      <g className="nc-meteor-1">
        <line x1="-110" y1="0" x2="0" y2="0" stroke="url(#ncMeteorTrail)" strokeWidth="3" strokeLinecap="round" />
        <circle cx="0" cy="0" r="2.6" fill="#ffffff" />
      </g>
      <g className="nc-meteor-2">
        <line x1="-95" y1="0" x2="0" y2="0" stroke="url(#ncMeteorTrail)" strokeWidth="2.5" strokeLinecap="round" />
        <circle cx="0" cy="0" r="2.2" fill="#ffffff" />
      </g>

      <g className="nc-plane-1">
        <line x1="-115" y1="0" x2="-24" y2="0" stroke="url(#ncContrailGrad)" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M-24,0 L12,0 C19,0 24,2.5 26,4 L-20,4 L-26,-8 L-19,-8 L-13,0 Z" fill="#cbd5e1" />
        <polygon points="-2,2 8,2 -4,11 -9,11" fill="#94a3b8" />
        <ellipse cx="-1" cy="5.5" rx="4.5" ry="2" fill="#64748b" />
        <circle cx="14" cy="1.8" r="1" fill="#38bdf8" />
        <circle cx="10" cy="1.8" r="1" fill="#38bdf8" />
        <circle cx="6" cy="1.8" r="1" fill="#38bdf8" />
        <circle cx="2" cy="1.8" r="1" fill="#38bdf8" />
        <circle cx="-22" cy="-8" r="2.2" fill="#ff3355" className="nc-blink-a" />
        <circle cx="-4" cy="10" r="2" fill="#34d399" className="nc-blink-b" />
      </g>

      <g className="nc-plane-2">
        <line x1="-100" y1="0" x2="-22" y2="0" stroke="url(#ncContrailGrad)" strokeWidth="2" strokeLinecap="round" />
        <path d="M-22,0 L10,0 C16,0 21,2 23,3.5 L-18,3.5 L-24,-7 L-18,-7 L-12,0 Z" fill="#cbd5e1" />
        <polygon points="-2,1.8 7,1.8 -4,10 -8,10" fill="#94a3b8" />
        <ellipse cx="-1" cy="5" rx="4" ry="1.8" fill="#64748b" />
        <circle cx="11" cy="1.5" r="0.9" fill="#fde047" />
        <circle cx="7" cy="1.5" r="0.9" fill="#fde047" />
        <circle cx="3" cy="1.5" r="0.9" fill="#fde047" />
        <circle cx="-20" cy="-7" r="2" fill="#ff3355" className="nc-blink-b" />
      </g>

      <g className="nc-cloud-1" fill="#172347" opacity="0.88">
        <path d="M10,145 Q25,112 60,115 Q82,92 122,98 Q162,92 182,118 Q215,118 225,145 Z" />
      </g>
      <g className="nc-cloud-2" fill="#152040" opacity="0.85">
        <path d="M15,235 Q35,205 72,208 Q102,185 148,192 Q188,185 212,212 Q248,212 260,235 Z" />
      </g>
      <g className="nc-cloud-3" fill="#18254a" opacity="0.8">
        <path d="M10,185 Q30,158 65,162 Q90,142 130,148 Q165,145 185,168 Q215,170 225,185 Z" />
      </g>
    </g>
  );
}
