import React from 'react';

export function CatHeroLayer() {
  return (
    <g id="foreground-hero">
      <defs>
        <linearGradient id="catFurRightLit" x1="80%" y1="0%" x2="20%" y2="100%">
          <stop offset="0%" stopColor="#242e47" />
          <stop offset="55%" stopColor="#101522" />
          <stop offset="100%" stopColor="#06080d" />
        </linearGradient>
      </defs>

      <g id="foreground-roof">
        <polygon points="0,905 565,845 1000,890 1000,1000 0,1000" fill="url(#roofGrad)" />
        <polyline points="0,905 565,845 1000,890" fill="none" stroke="#4a6099" strokeWidth="3.5" opacity="0.7" />
        <line x1="0" y1="938" x2="1000" y2="922" stroke="#1f2942" strokeWidth="2" />
        <line x1="0" y1="972" x2="1000" y2="958" stroke="#171f33" strokeWidth="2" />

        <g id="antenna-group">
          <polygon points="824,860 895,867 895,942 824,932" fill="#13192b" />
          <polygon points="895,867 926,858 926,932 895,942" fill="#0b0f1c" />
          <polygon points="820,860 895,868 930,858 855,851" fill="#232d4a" />

          {/* Диагональные связи (крестовина) по крышке тумбы между точками крепления оттяжек */}
          <line x1="824" y1="860" x2="926" y2="858" stroke="#5c71a8" strokeWidth="2.2" strokeLinecap="round" opacity="0.9" />
          <line x1="856" y1="852" x2="895" y2="868" stroke="#5c71a8" strokeWidth="2.2" strokeLinecap="round" opacity="0.9" />
          <ellipse cx="875" cy="859.5" rx="6" ry="2.2" fill="#3c4c75" stroke="#8da5db" strokeWidth="1" />

          {/* Ствол мачты ровно из точки пересечения диагоналей (X=875, Y=859.5) */}
          <line x1="875" y1="859.5" x2="875" y2="625" stroke="#3c4c75" strokeWidth="5" strokeLinecap="round" />
          <line x1="873" y1="859.5" x2="873" y2="625" stroke="#8da5db" strokeWidth="1.5" opacity="0.6" />

          {/* Оттяжки от мачты к 4 углам крышки тумбы */}
          <line x1="875" y1="725" x2="824" y2="860" stroke="#4d6091" strokeWidth="1.3" opacity="0.8" />
          <line x1="875" y1="725" x2="926" y2="858" stroke="#4d6091" strokeWidth="1.3" opacity="0.8" />
          <line x1="875" y1="725" x2="895" y2="868" stroke="#687eb8" strokeWidth="1.3" opacity="0.85" />
          <line x1="875" y1="725" x2="856" y2="852" stroke="#3c4c75" strokeWidth="1.2" opacity="0.65" />
          <circle cx="875" cy="725" r="3" fill="#687eb8" />

          {/* Верхняя траверса с вибраторами, отцентрированная на X=875 */}
          <line x1="821" y1="650" x2="929" y2="635" stroke="#4d6091" strokeWidth="3.5" strokeLinecap="round" />
          <line x1="829" y1="632" x2="829" y2="668" stroke="#687eb8" strokeWidth="2.5" />
          <line x1="847" y1="628" x2="847" y2="666" stroke="#687eb8" strokeWidth="2.5" />
          <line x1="865" y1="625" x2="865" y2="663" stroke="#687eb8" strokeWidth="2.5" />
          <line x1="887" y1="622" x2="887" y2="660" stroke="#687eb8" strokeWidth="2.5" />
          <line x1="907" y1="619" x2="907" y2="657" stroke="#687eb8" strokeWidth="2.5" />
          <line x1="923" y1="617" x2="923" y2="653" stroke="#687eb8" strokeWidth="2.5" />

          {/* Нижняя траверса, отцентрированная на X=875 */}
          <line x1="838" y1="702" x2="913" y2="692" stroke="#4d6091" strokeWidth="3" strokeLinecap="round" />
          <line x1="845" y1="688" x2="845" y2="714" stroke="#687eb8" strokeWidth="2" />
          <line x1="905" y1="680" x2="905" y2="706" stroke="#687eb8" strokeWidth="2" />

          {/* Сигнальный огонь на вершине */}
          <circle cx="875" cy="622" r="6.5" fill="#ff3b5c" opacity="0.35" className="nc-blink-b" />
          <circle cx="875" cy="622" r="3.5" fill="#ff3b5c" className="nc-blink-b" />
        </g>
      </g>

      <g id="cat-closeup" transform="translate(632, 782) scale(1.42)">
        <ellipse cx="10" cy="112" rx="72" ry="14" fill="#04060a" opacity="0.75" />

        <g className="nc-cat-tail">
          <path d="M 45 96 C 95 95, 130 62, 118 22 C 112 2, 92 -4, 88 12 C 85 24, 98 35, 95 54 C 92 72, 68 82, 42 84 Z" fill="url(#catFurRightLit)" />
          <path d="M 118 22 C 112 2, 92 -4, 88 12" fill="none" stroke="#9bb8f2" strokeWidth="2.2" opacity="0.72" strokeLinecap="round" />
        </g>

        <path d="M -42 110 C -48 65, -36 12, -18 -18 L 28 -18 C 46 15, 56 68, 48 110 Z" fill="url(#catFurRightLit)" />

        <path d="M 48 106 C 55 66, 45 14, 28 -16" fill="none" stroke="#9bb8f2" strokeWidth="2.6" opacity="0.75" strokeLinecap="round" />

        <g className="nc-cat-head">
          <ellipse cx="4" cy="-36" rx="34" ry="29" fill="url(#catFurRightLit)" />

          <polygon points="-27,-48 -33,-86 -5,-60" fill="#0d111c" />
          <line x1="-33" y1="-86" x2="-5" y2="-60" stroke="#9bb8f2" strokeWidth="2" opacity="0.75" strokeLinecap="round" />

          <g className="nc-cat-ear">
            <polygon points="12,-60 39,-86 34,-48" fill="#131826" />
            <polyline points="12,-60 39,-86 34,-48" fill="none" stroke="#9bb8f2" strokeWidth="2.1" opacity="0.82" strokeLinejoin="round" />
          </g>

          <path d="M -12 -57 Q 10 -65 31 -52" fill="none" stroke="#9bb8f2" strokeWidth="2.2" opacity="0.72" strokeLinecap="round" />

          <g stroke="#7c98d4" strokeWidth="1.1" opacity="0.34" strokeLinecap="round">
            <line x1="-26" y1="-34" x2="-54" y2="-38" />
            <line x1="-27" y1="-29" x2="-56" y2="-29" />
            <line x1="-25" y1="-24" x2="-52" y2="-20" />
          </g>

          <g stroke="#d4e3ff" strokeWidth="1.35" opacity="0.88" strokeLinecap="round">
            <line x1="34" y1="-34" x2="60" y2="-38" />
            <line x1="35" y1="-29" x2="62" y2="-29" />
            <line x1="33" y1="-24" x2="58" y2="-20" />
          </g>
        </g>
      </g>
    </g>
  );
}
