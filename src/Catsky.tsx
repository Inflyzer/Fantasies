import React from 'react';

const STARS_A = [
  [669,72,0.94,'#ffffff'],[707,394,2.33,'#ffffff'],[110,126,1.27,'#ffe8f5'],[240,244,1.84,'#fff9d6'],
  [363,157,1.15,'#ffffff'],[404,64,1.47,'#ffffff'],[564,78,2.46,'#d6ecff'],[606,113,2.03,'#d6ecff'],
  [96,134,2.29,'#d6ecff'],[181,204,1.47,'#ffffff'],[638,340,1.17,'#ffe8f5'],[291,342,2.0,'#ffffff'],
  [249,435,0.95,'#fff9d6'],[950,305,2.3,'#ffe8f5'],[920,344,1.63,'#d6ecff'],[453,313,1.54,'#ffe8f5'],
  [108,401,0.98,'#ffe8f5'],[625,47,1.52,'#d6ecff'],[581,20,1.99,'#d6ecff'],[802,343,1.44,'#ffffff'],
  [754,383,1.32,'#ffffff'],[906,335,1.38,'#fff9d6'],[397,405,1.16,'#ffffff'],[515,24,1.08,'#d6ecff'],
  [260,44,1.29,'#ffe8f5'],[850,50,2.46,'#ffe8f5'],[984,296,1.16,'#fff9d6'],[966,291,2.11,'#ffe8f5'],
  [702,347,1.5,'#fff9d6'],[245,47,1.44,'#fff9d6'],[22,51,2.03,'#ffffff'],[895,184,1.01,'#fff9d6'],
  [567,82,2.06,'#fff9d6'],[209,63,1.06,'#ffe8f5'],[899,388,0.99,'#ffffff'],[427,387,1.44,'#fff9d6'],
  [564,244,1.12,'#ffffff'],[468,428,2.28,'#ffffff'],[110,400,2.26,'#fff9d6'],[900,220,2.34,'#ffe8f5'],
  [286,416,2.16,'#ffe8f5'],[173,112,1.37,'#ffffff'],[73,40,1.83,'#fff9d6'],[73,275,1.03,'#fff9d6'],
  [428,76,2.41,'#ffffff'],[649,56,1.57,'#d6ecff'],[224,357,2.05,'#d6ecff'],[483,176,2.39,'#ffffff'],
  [90,290,1.24,'#ffffff'],[915,140,1.49,'#d6ecff'],[641,428,1.95,'#d6ecff'],[969,354,1.07,'#ffffff'],
  [174,154,1.35,'#d6ecff'],[532,265,1.3,'#ffe8f5'],[60,16,1.43,'#fff9d6']
] as const;

const STARS_B = [
  [579,376,1.58,'#fff9d6'],[573,33,2.24,'#fff9d6'],[57,172,1.48,'#ffffff'],[935,198,1.24,'#ffe8f5'],
  [650,398,1.15,'#fff9d6'],[917,226,0.94,'#ffe8f5'],[836,357,2.28,'#ffffff'],[406,34,2.27,'#ffe8f5'],
  [373,171,2.21,'#fff9d6'],[423,183,1.35,'#d6ecff'],[424,362,2.47,'#ffffff'],[913,148,1.19,'#ffffff'],
  [368,388,2.16,'#ffffff'],[409,310,1.2,'#fff9d6'],[387,235,1.01,'#d6ecff'],[694,78,2.05,'#ffe8f5'],
  [349,221,2.02,'#ffe8f5'],[708,398,2.34,'#ffffff'],[326,161,1.24,'#d6ecff'],[491,241,1.61,'#fff9d6'],
  [689,58,1.35,'#ffffff'],[853,399,1.28,'#fff9d6'],[40,38,1.29,'#ffffff'],[481,227,2.32,'#ffe8f5'],
  [521,219,1.29,'#ffffff'],[239,105,2.19,'#fff9d6'],[954,77,1.63,'#d6ecff'],[642,432,2.05,'#ffe8f5'],
  [933,96,2.09,'#fff9d6'],[875,341,1.34,'#fff9d6'],[296,240,1.02,'#d6ecff'],[929,291,1.03,'#fff9d6'],
  [80,227,1.55,'#fff9d6'],[413,409,1.83,'#ffe8f5'],[503,18,2.41,'#ffe8f5'],[566,397,2.08,'#ffe8f5'],
  [239,154,1.6,'#ffe8f5'],[875,254,2.37,'#ffe8f5'],[621,303,1.96,'#ffe8f5'],[201,40,1.32,'#d6ecff'],
  [299,400,2.42,'#ffe8f5'],[34,398,1.76,'#ffffff'],[814,348,0.96,'#ffffff'],[651,93,1.28,'#fff9d6'],
  [491,373,1.31,'#ffffff'],[811,434,1.16,'#d6ecff'],[604,361,2.35,'#fff9d6'],[92,318,2.0,'#d6ecff'],
  [885,365,1.86,'#ffffff'],[370,287,1.59,'#d6ecff'],[27,230,2.22,'#ffe8f5'],[460,105,2.07,'#ffe8f5'],
  [491,238,2.22,'#fff9d6'],[865,59,1.35,'#ffe8f5'],[359,29,1.69,'#d6ecff']
] as const;

const RING_BANDS: [number, number, string, number][] = [
  [264, 250, '#e3ca76', 0.92],
  [241, 214, '#fff4cc', 0.98],
  [208, 185, '#f5df94', 0.94],
  [178, 162, '#d8bc68', 0.78],
  [156, 146, '#e8d086', 0.46],
];

const FLOCK_1_BIRDS: [number, number, number, 'a' | 'b' | 'c'][] = [
  [0, 0, 1.08, 'a'],
  [-24, -12, 0.92, 'b'],
  [-28, 13, 0.9, 'c'],
  [-50, -21, 0.78, 'c'],
  [-54, 22, 0.76, 'a'],
];

const FLOCK_2_BIRDS: [number, number, number, 'a' | 'b' | 'c'][] = [
  [0, 0, 1.02, 'b'],
  [-22, -10, 0.88, 'a'],
  [-25, 11, 0.86, 'c'],
  [-46, -18, 0.74, 'c'],
];

function ringHalfPath(rOut: number, rIn: number, isFront: boolean): string {
  const ryOut = Number((rOut * 0.25).toFixed(2));
  const ryIn = Number((rIn * 0.25).toFixed(2));
  if (isFront) {
    return `M ${-rOut} 0 A ${rOut} ${ryOut} 0 0 0 ${rOut} 0 L ${rIn} 0 A ${rIn} ${ryIn} 0 0 1 ${-rIn} 0 Z`;
  }
  return `M ${-rOut} 0 A ${rOut} ${ryOut} 0 0 1 ${rOut} 0 L ${rIn} 0 A ${rIn} ${ryIn} 0 0 0 ${-rIn} 0 Z`;
}

function renderStar(cx: number, cy: number, r: number, fill: string, key: number) {
  if (r >= 1.8) {
    const outer = Number((r * 3.1).toFixed(2));
    const inner = Number((r * 0.62).toFixed(2));
    const d = `M ${cx} ${cy - outer} Q ${cx} ${cy} ${cx + outer} ${cy} Q ${cx} ${cy} ${cx} ${cy + outer} Q ${cx} ${cy} ${cx - outer} ${cy} Q ${cx} ${cy} ${cx} ${cy - outer} Z`;
    const core = `M ${cx} ${cy - inner} L ${cx + inner} ${cy} L ${cx} ${cy + inner} L ${cx - inner} ${cy} Z`;
    return (
      <g key={key}>
        <path d={d} fill={fill} />
        <path d={core} fill="#ffffff" opacity="0.85" />
      </g>
    );
  }
  return <circle key={key} cx={cx} cy={cy} r={r} fill={fill} />;
}

export function CatSkyLayer() {
  return (
    <g id="cat-sky-layer">
      <defs>
        <linearGradient id="saturnRingFade" x1="0" y1="-66" x2="0" y2="66" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.45" />
          <stop offset="45%" stopColor="#ffffff" stopOpacity="0.88" />
          <stop offset="55%" stopColor="#ffffff" stopOpacity="0.96" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="1" />
        </linearGradient>
        <mask id="saturnRingMask" maskUnits="userSpaceOnUse" x="-300" y="-100" width="600" height="200">
          <rect x="-300" y="-100" width="600" height="200" fill="url(#saturnRingFade)" />
        </mask>

        <filter id="softCloudBlur" x="-15%" y="-20%" width="130%" height="140%">
          <feGaussianBlur stdDeviation="4.5" />
        </filter>
      </defs>

      <rect width="1000" height="480" fill="url(#skyGrad)" />

      <g id="stars">
        <g className="nc-twinkle-a">
          {STARS_A.map(([cx, cy, r, fill], i) => renderStar(cx, cy, r, fill, i))}
        </g>
        <g className="nc-twinkle-b">
          {STARS_B.map(([cx, cy, r, fill], i) => renderStar(cx, cy, r, fill, i))}
        </g>
      </g>

      {/* Верхние облака позади Сатурна */}
      <g opacity="0.54" className="nc-cloud-4" filter="url(#softCloudBlur)">
        <path d="M 10 88 Q 48 64 96 72 Q 142 52 192 70 Q 238 72 258 92 L 4 92 Z" fill="#1e3163" />
      </g>
      <g opacity="0.48" className="nc-cloud-5" filter="url(#softCloudBlur)">
        <path d="M 15 112 Q 55 86 105 94 Q 150 76 198 95 Q 235 98 245 115 L 8 115 Z" fill="#253b73" />
      </g>

      <g id="moon">
        <circle cx="750" cy="205" r="420" fill="url(#moonWide)" className="nc-moon-halo" />
        <circle cx="750" cy="205" r="265" fill="url(#moonHalo)" className="nc-moon-halo" />

        <g transform="translate(750, 205) rotate(24)" mask="url(#saturnRingMask)">
          {RING_BANDS.map(([rOut, rIn, fill, op], i) => (
            <path
              key={i}
              d={ringHalfPath(rOut, rIn, false)}
              fill={fill}
              fillOpacity={op}
            />
          ))}
        </g>

        <circle cx="750" cy="205" r="112" fill="url(#moonDisc)" />
        <circle cx="715" cy="175" r="22" fill="#d9be6c" opacity="0.38" />
        <circle cx="785" cy="160" r="14" fill="#d9be6c" opacity="0.32" />
        <circle cx="795" cy="225" r="28" fill="#cfa94e" opacity="0.35" />
        <circle cx="732" cy="245" r="17" fill="#d9be6c" opacity="0.3" />
        <circle cx="695" cy="215" r="11" fill="#cfa94e" opacity="0.35" />
        <circle cx="760" cy="198" r="9" fill="#c7a146" opacity="0.3" />

        <g transform="translate(750, 205) rotate(24)" mask="url(#saturnRingMask)">
          {RING_BANDS.map(([rOut, rIn, fill, op], i) => (
            <path
              key={i}
              d={ringHalfPath(rOut, rIn, true)}
              fill={fill}
              fillOpacity={op}
            />
          ))}
        </g>
      </g>

      <g className="nc-meteor-1">
        <rect x="0" y="0" width="130" height="3" rx="1.5" fill="url(#meteorTrail)" />
        <circle cx="130" cy="1.5" r="4.5" fill="#ffffff" opacity="0.35" />
        <circle cx="130" cy="1.5" r="2.8" fill="#ffffff" />
      </g>
      <g className="nc-meteor-2">
        <rect x="0" y="0" width="110" height="2.6" rx="1.3" fill="url(#meteorTrail)" />
        <circle cx="110" cy="1.3" r="4.2" fill="#ffffff" opacity="0.35" />
        <circle cx="110" cy="1.3" r="2.5" fill="#ffffff" />
      </g>
      <g className="nc-meteor-3">
        <rect x="0" y="0" width="95" height="2.4" rx="1.2" fill="url(#meteorTrail)" />
        <circle cx="95" cy="1.2" r="3.8" fill="#e0f7ff" opacity="0.35" />
        <circle cx="95" cy="1.2" r="2.2" fill="#e0f7ff" />
      </g>

      {/* Средний ярус облаков */}
      <g opacity="0.68" className="nc-cloud-1" filter="url(#softCloudBlur)">
        <path d="M 20 130 Q 45 100 85 108 Q 115 80 160 98 Q 200 95 220 125 Q 250 132 245 150 L 10 150 Q -5 138 20 130 Z" fill="#283e78" />
      </g>
      <g opacity="0.6" className="nc-cloud-6" filter="url(#softCloudBlur)">
        <path d="M 18 175 Q 52 146 98 156 Q 140 132 190 152 Q 232 154 248 178 L 12 178 Z" fill="#2c4482" />
      </g>
      <g opacity="0.58" className="nc-cloud-2" filter="url(#softCloudBlur)">
        <path d="M 15 265 Q 50 235 95 245 Q 135 215 185 238 Q 230 238 250 265 L 5 265 Z" fill="#30488a" />
      </g>

      {/* Светлые стаи птиц с раздельным взмахом левого и правого крыла */}
      <g className="nc-birds-1">
        {FLOCK_1_BIRDS.map(([bx, by, sc, phase], i) => (
          <g key={i} transform={`translate(${bx}, ${by}) scale(${sc})`}>
            <circle cx="0" cy="0" r="1.5" fill="#dce5fa" opacity="0.92" />
            <g className={`nc-wing-l-${phase}`}>
              <path
                d="M 0 0 Q -5.5 -4.5 -11 -1"
                fill="none"
                stroke="#dce5fa"
                strokeWidth="2.1"
                strokeLinecap="round"
                opacity="0.92"
              />
            </g>
            <g className={`nc-wing-r-${phase}`}>
              <path
                d="M 0 0 Q 5.5 -4.5 11 -1"
                fill="none"
                stroke="#dce5fa"
                strokeWidth="2.1"
                strokeLinecap="round"
                opacity="0.92"
              />
            </g>
          </g>
        ))}
      </g>

      <g className="nc-birds-2">
        {FLOCK_2_BIRDS.map(([bx, by, sc, phase], i) => (
          <g key={i} transform={`translate(${bx}, ${by}) scale(${sc})`}>
            <circle cx="0" cy="0" r="1.4" fill="#c5d2f2" opacity="0.88" />
            <g className={`nc-wing-l-${phase}`}>
              <path
                d="M 0 0 Q -5.5 -4.5 -11 -1"
                fill="none"
                stroke="#c5d2f2"
                strokeWidth="2.0"
                strokeLinecap="round"
                opacity="0.88"
              />
            </g>
            <g className={`nc-wing-r-${phase}`}>
              <path
                d="M 0 0 Q 5.5 -4.5 11 -1"
                fill="none"
                stroke="#c5d2f2"
                strokeWidth="2.0"
                strokeLinecap="round"
                opacity="0.88"
              />
            </g>
          </g>
        ))}
      </g>

      <g className="nc-plane-1">
        <rect x="-98" y="10.8" width="92" height="2" rx="1" fill="url(#contrailGrad)" />
        <polygon points="20,10 12,4 17,4 27,10" fill="#8fa3d4" />
        <rect x="20" y="14.2" width="6.5" height="2.4" rx="1.1" fill="#64748b" />
        <path d="M -5,11.5 L -3,10.2 L -6,1 L -1.5,1 L 10,10 L 36,10 C 42,10 47,11.5 47,12.5 C 47,13.6 42,14.5 35,14.5 L 9,14.5 L -5,12.8 Z" fill="#dce5fa" />
        <polygon points="2,12.2 -6,15.2 -3,15.2 5,12.5" fill="#9fb2e0" />
        <path d="M 37,10.6 L 42,11.9 L 37,12.1 Z" fill="#1e293b" />
        <line x1="13" y1="12" x2="33" y2="12" stroke="#334155" strokeWidth="1" strokeDasharray="1.5,1.5" />
        <rect x="15.5" y="17.2" width="7.5" height="2.8" rx="1.3" fill="#7c8da8" />
        <rect x="21.5" y="17.4" width="1.6" height="2.4" rx="0.6" fill="#cbd5e1" />
        <polygon points="18,13 9,21 14,21 26,13.5" fill="#a8b9e6" />
        <circle cx="11.5" cy="20.6" r="1.7" fill="#38ff88" className="nc-blink-a" />
        <circle cx="-3.5" cy="1.2" r="1.6" fill="#ff3355" className="nc-blink-b" />
      </g>

      <g className="nc-plane-2">
        <rect x="-98" y="10.8" width="92" height="2" rx="1" fill="url(#contrailGrad)" />
        <polygon points="20,10 12,4 17,4 27,10" fill="#7d91c4" />
        <rect x="20" y="14.2" width="6.5" height="2.4" rx="1.1" fill="#475569" />
        <path d="M -5,11.5 L -3,10.2 L -6,1 L -1.5,1 L 10,10 L 36,10 C 42,10 47,11.5 47,12.5 C 47,13.6 42,14.5 35,14.5 L 9,14.5 L -5,12.8 Z" fill="#c5d2f2" />
        <polygon points="2,12.2 -6,15.2 -3,15.2 5,12.5" fill="#8fa3d4" />
        <path d="M 37,10.6 L 42,11.9 L 37,12.1 Z" fill="#1e293b" />
        <line x1="13" y1="12" x2="33" y2="12" stroke="#334155" strokeWidth="1" strokeDasharray="1.5,1.5" />
        <rect x="15.5" y="17.2" width="7.5" height="2.8" rx="1.3" fill="#64748b" />
        <rect x="21.5" y="17.4" width="1.6" height="2.4" rx="0.6" fill="#94a3b8" />
        <polygon points="18,13 9,21 14,21 26,13.5" fill="#95a8d9" />
        <circle cx="11.5" cy="20.6" r="1.7" fill="#ff3355" className="nc-blink-a" />
        <circle cx="-3.5" cy="1.2" r="1.6" fill="#ffffff" className="nc-blink-b" />
      </g>

      {/* Нижний ярус облаков переднего плана */}
      <g opacity="0.72" className="nc-cloud-3" filter="url(#softCloudBlur)">
        <path d="M 30 225 Q 65 190 115 202 Q 160 172 215 195 Q 265 192 290 225 Q 315 235 305 248 L 15 248 Q 0 236 30 225 Z" fill="#23376b" />
      </g>
      <g opacity="0.64" className="nc-cloud-7" filter="url(#softCloudBlur)">
        <path d="M 12 204 Q 44 176 88 184 Q 128 164 175 182 Q 214 184 228 206 L 6 206 Z" fill="#283e78" />
      </g>
      <g opacity="0.62" className="nc-cloud-8" filter="url(#softCloudBlur)">
        <path d="M 22 288 Q 62 256 112 266 Q 158 242 210 264 Q 256 266 274 290 L 10 290 Z" fill="#1e3163" />
      </g>
    </g>
  );
}
