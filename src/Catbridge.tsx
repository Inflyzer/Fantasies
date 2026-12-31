import React from 'react';

export function CatBridgeLayer() {
  return (
    <g id="bridge">
      <polygon points="180,765 215,765 220,1020 175,1020" fill="#0b1121" />
      <polygon points="325,765 360,765 365,1020 320,1020" fill="#080d1a" />
      <polygon points="320,635 342,635 345,705 317,705" fill="#0b1121" />
      <polygon points="410,635 432,635 435,705 407,705" fill="#080d1a" />
      <polygon points="412,545 426,545 428,592 410,592" fill="#0b1121" />
      <polygon points="466,545 480,545 482,592 464,592" fill="#080d1a" />

      <polygon points="-316,1020 480,474 522,474 373,1020" fill="#0c1222" />
      <polygon points="-300,1020 482,474 520,474 351,1020" fill="url(#bridgeRoad)" />

      <polygon points="-314,1020 -278,1020 484,474 480,474" fill="#3a4a73" />
      <polygon points="323,1020 353,1020 521,474 517,474" fill="#2d3b5e" />

      <polygon points="8,1020 22,1020 501,474 499,474" fill="#f4a261" opacity="0.9" />

      <line x1="-138" y1="1020" x2="491" y2="474" stroke="#cbd5e1" strokeWidth="2" strokeDasharray="14,14" opacity="0.65" />
      <line x1="173" y1="1020" x2="509" y2="474" stroke="#cbd5e1" strokeWidth="2" strokeDasharray="14,14" opacity="0.65" />

      <g id="bridge-lights">
        <line x1="25" y1="795" x2="25" y2="735" stroke="#64748b" strokeWidth="3.6" strokeLinecap="round" />
        <line x1="25" y1="735" x2="36" y2="735" stroke="#64748b" strokeWidth="3" strokeLinecap="round" />
        <circle cx="38" cy="735" r="9" fill="#ffe89e" opacity="0.28" />
        <circle cx="38" cy="735" r="4.6" fill="#ffe89e" />

        <line x1="168" y1="694" x2="168" y2="648" stroke="#64748b" strokeWidth="2.9" strokeLinecap="round" />
        <line x1="168" y1="648" x2="177" y2="648" stroke="#64748b" strokeWidth="2.4" strokeLinecap="round" />
        <circle cx="178" cy="648" r="7" fill="#ffe89e" opacity="0.28" />
        <circle cx="178" cy="648" r="3.7" fill="#ffe89e" />

        <line x1="278" y1="617" x2="278" y2="582" stroke="#64748b" strokeWidth="2.2" strokeLinecap="round" />
        <line x1="278" y1="582" x2="285" y2="582" stroke="#64748b" strokeWidth="1.9" strokeLinecap="round" />
        <circle cx="286" cy="582" r="5.2" fill="#ffe89e" opacity="0.26" />
        <circle cx="286" cy="582" r="2.8" fill="#ffe89e" />

        <line x1="362" y1="558" x2="362" y2="532" stroke="#64748b" strokeWidth="1.7" strokeLinecap="round" />
        <line x1="362" y1="532" x2="367" y2="532" stroke="#64748b" strokeWidth="1.4" strokeLinecap="round" />
        <circle cx="368" cy="532" r="2.2" fill="#ffe89e" />

        <line x1="425" y1="514" x2="425" y2="496" stroke="#64748b" strokeWidth="1.2" strokeLinecap="round" />
        <line x1="425" y1="496" x2="429" y2="496" stroke="#64748b" strokeWidth="1.1" strokeLinecap="round" />
        <circle cx="430" cy="496" r="1.6" fill="#ffe89e" />

        <line x1="215" y1="795" x2="215" y2="733" stroke="#64748b" strokeWidth="3.6" strokeLinecap="round" />
        <line x1="205" y1="733" x2="225" y2="733" stroke="#64748b" strokeWidth="2.8" strokeLinecap="round" />
        <circle cx="204" cy="733" r="8" fill="#ffe89e" opacity="0.26" />
        <circle cx="204" cy="733" r="4.2" fill="#ffe89e" />
        <circle cx="226" cy="733" r="8" fill="#ffe89e" opacity="0.26" />
        <circle cx="226" cy="733" r="4.2" fill="#ffe89e" />

        <line x1="305" y1="694" x2="305" y2="646" stroke="#64748b" strokeWidth="2.9" strokeLinecap="round" />
        <line x1="297" y1="646" x2="313" y2="646" stroke="#64748b" strokeWidth="2.3" strokeLinecap="round" />
        <circle cx="296" cy="646" r="6.2" fill="#ffe89e" opacity="0.26" />
        <circle cx="296" cy="646" r="3.4" fill="#ffe89e" />
        <circle cx="314" cy="646" r="6.2" fill="#ffe89e" opacity="0.26" />
        <circle cx="314" cy="646" r="3.4" fill="#ffe89e" />

        <line x1="373" y1="617" x2="373" y2="581" stroke="#64748b" strokeWidth="2.2" strokeLinecap="round" />
        <line x1="367" y1="581" x2="379" y2="581" stroke="#64748b" strokeWidth="1.8" strokeLinecap="round" />
        <circle cx="366" cy="581" r="4.8" fill="#ffe89e" opacity="0.24" />
        <circle cx="366" cy="581" r="2.6" fill="#ffe89e" />
        <circle cx="380" cy="581" r="4.8" fill="#ffe89e" opacity="0.24" />
        <circle cx="380" cy="581" r="2.6" fill="#ffe89e" />

        <line x1="425" y1="558" x2="425" y2="531" stroke="#64748b" strokeWidth="1.7" strokeLinecap="round" />
        <line x1="421" y1="531" x2="429" y2="531" stroke="#64748b" strokeWidth="1.4" strokeLinecap="round" />
        <circle cx="420" cy="531" r="2" fill="#ffe89e" />
        <circle cx="430" cy="531" r="2" fill="#ffe89e" />

        <line x1="464" y1="514" x2="464" y2="496" stroke="#64748b" strokeWidth="1.2" strokeLinecap="round" />
        <line x1="461" y1="496" x2="467" y2="496" stroke="#64748b" strokeWidth="1" strokeLinecap="round" />
        <circle cx="460" cy="496" r="1.5" fill="#ffe89e" />
        <circle cx="468" cy="496" r="1.5" fill="#ffe89e" />

        <line x1="406" y1="795" x2="406" y2="735" stroke="#64748b" strokeWidth="3.6" strokeLinecap="round" />
        <line x1="406" y1="735" x2="395" y2="735" stroke="#64748b" strokeWidth="3" strokeLinecap="round" />
        <circle cx="393" cy="735" r="9" fill="#ffe89e" opacity="0.28" />
        <circle cx="393" cy="735" r="4.6" fill="#ffe89e" />

        <line x1="442" y1="694" x2="442" y2="648" stroke="#64748b" strokeWidth="2.9" strokeLinecap="round" />
        <line x1="442" y1="648" x2="433" y2="648" stroke="#64748b" strokeWidth="2.4" strokeLinecap="round" />
        <circle cx="432" cy="648" r="7" fill="#ffe89e" opacity="0.28" />
        <circle cx="432" cy="648" r="3.7" fill="#ffe89e" />

        <line x1="469" y1="617" x2="469" y2="582" stroke="#64748b" strokeWidth="2.2" strokeLinecap="round" />
        <line x1="469" y1="582" x2="462" y2="582" stroke="#64748b" strokeWidth="1.9" strokeLinecap="round" />
        <circle cx="461" cy="582" r="5.2" fill="#ffe89e" opacity="0.26" />
        <circle cx="461" cy="582" r="2.8" fill="#ffe89e" />

        <line x1="490" y1="558" x2="490" y2="532" stroke="#64748b" strokeWidth="1.7" strokeLinecap="round" />
        <line x1="490" y1="532" x2="485" y2="532" stroke="#64748b" strokeWidth="1.4" strokeLinecap="round" />
        <circle cx="484" cy="532" r="2.2" fill="#ffe89e" />

        <line x1="505" y1="514" x2="505" y2="496" stroke="#64748b" strokeWidth="1.2" strokeLinecap="round" />
        <line x1="505" y1="496" x2="501" y2="496" stroke="#64748b" strokeWidth="1.1" strokeLinecap="round" />
        <circle cx="500" cy="496" r="1.6" fill="#ffe89e" />
      </g>

      <g className="nc-car-1a">
        <rect x="-13" y="-9" width="26" height="12" rx="3" fill="#1e293b" />
        <rect x="-10" y="-14.5" width="20" height="6.5" rx="2" fill="#7dd3fc" opacity="0.88" />
        <line x1="-7" y1="-12.5" x2="7" y2="-12.5" stroke="#e0f2fe" strokeWidth="1.2" opacity="0.9" strokeLinecap="round" />
        <circle cx="-8.5" cy="-2.5" r="4.8" fill="#ff2a4b" opacity="0.35" />
        <circle cx="-8.5" cy="-2.5" r="2.6" fill="#ff2a4b" />
        <circle cx="8.5" cy="-2.5" r="4.8" fill="#ff2a4b" opacity="0.35" />
        <circle cx="8.5" cy="-2.5" r="2.6" fill="#ff2a4b" />
      </g>
      <g className="nc-car-1b">
        <rect x="-13" y="-9" width="26" height="12" rx="3" fill="#0f172a" />
        <rect x="-10" y="-14.5" width="20" height="6.5" rx="2" fill="#93c5fd" opacity="0.88" />
        <line x1="-7" y1="-12.5" x2="7" y2="-12.5" stroke="#eff6ff" strokeWidth="1.2" opacity="0.9" strokeLinecap="round" />
        <circle cx="-8.5" cy="-2.5" r="4.8" fill="#ff2a4b" opacity="0.35" />
        <circle cx="-8.5" cy="-2.5" r="2.6" fill="#ff2a4b" />
        <circle cx="8.5" cy="-2.5" r="4.8" fill="#ff2a4b" opacity="0.35" />
        <circle cx="8.5" cy="-2.5" r="2.6" fill="#ff2a4b" />
      </g>

      <g className="nc-car-2a">
        <rect x="-13" y="-9" width="26" height="12" rx="3" fill="#1e293b" />
        <rect x="-10" y="-14.5" width="20" height="6.5" rx="2" fill="#bae6fd" opacity="0.9" />
        <line x1="-7" y1="-12.5" x2="7" y2="-12.5" stroke="#ffffff" strokeWidth="1.2" opacity="0.92" strokeLinecap="round" />
        <circle cx="-8.5" cy="-2.5" r="4.8" fill="#ff2a4b" opacity="0.35" />
        <circle cx="-8.5" cy="-2.5" r="2.6" fill="#ff2a4b" />
        <circle cx="8.5" cy="-2.5" r="4.8" fill="#ff2a4b" opacity="0.35" />
        <circle cx="8.5" cy="-2.5" r="2.6" fill="#ff2a4b" />
      </g>
      <g className="nc-car-2b">
        <rect x="-13" y="-9" width="26" height="12" rx="3" fill="#0f172a" />
        <rect x="-10" y="-14.5" width="20" height="6.5" rx="2" fill="#7dd3fc" opacity="0.88" />
        <line x1="-7" y1="-12.5" x2="7" y2="-12.5" stroke="#e0f2fe" strokeWidth="1.2" opacity="0.9" strokeLinecap="round" />
        <circle cx="-8.5" cy="-2.5" r="4.8" fill="#ff2a4b" opacity="0.35" />
        <circle cx="-8.5" cy="-2.5" r="2.6" fill="#ff2a4b" />
        <circle cx="8.5" cy="-2.5" r="4.8" fill="#ff2a4b" opacity="0.35" />
        <circle cx="8.5" cy="-2.5" r="2.6" fill="#ff2a4b" />
      </g>

      <g className="nc-car-3a">
        <polygon points="-13,0 -5,0 -16,20 1,20" fill="#fff3b0" opacity="0.28" />
        <polygon points="5,0 13,0 -1,20 16,20" fill="#fff3b0" opacity="0.28" />
        <rect x="-13" y="-9" width="26" height="12" rx="3" fill="#1e293b" />
        <rect x="-10" y="-14.5" width="20" height="6.5" rx="2" fill="#bae6fd" opacity="0.9" />
        <line x1="-7" y1="-12.5" x2="7" y2="-12.5" stroke="#ffffff" strokeWidth="1.2" opacity="0.92" strokeLinecap="round" />
        <circle cx="-8.5" cy="-2.5" r="5" fill="#ffffff" opacity="0.38" />
        <circle cx="-8.5" cy="-2.5" r="2.8" fill="#ffffff" />
        <circle cx="8.5" cy="-2.5" r="5" fill="#ffffff" opacity="0.38" />
        <circle cx="8.5" cy="-2.5" r="2.8" fill="#ffffff" />
      </g>
      <g className="nc-car-3b">
        <polygon points="-13,0 -5,0 -16,20 1,20" fill="#fff3b0" opacity="0.28" />
        <polygon points="5,0 13,0 -1,20 16,20" fill="#fff3b0" opacity="0.28" />
        <rect x="-13" y="-9" width="26" height="12" rx="3" fill="#0f172a" />
        <rect x="-10" y="-14.5" width="20" height="6.5" rx="2" fill="#93c5fd" opacity="0.88" />
        <line x1="-7" y1="-12.5" x2="7" y2="-12.5" stroke="#eff6ff" strokeWidth="1.2" opacity="0.9" strokeLinecap="round" />
        <circle cx="-8.5" cy="-2.5" r="5" fill="#fff9d6" opacity="0.38" />
        <circle cx="-8.5" cy="-2.5" r="2.8" fill="#fff9d6" />
        <circle cx="8.5" cy="-2.5" r="5" fill="#fff9d6" opacity="0.38" />
        <circle cx="8.5" cy="-2.5" r="2.8" fill="#fff9d6" />
      </g>

      <g className="nc-car-4a">
        <polygon points="-13,0 -5,0 -16,20 1,20" fill="#fff3b0" opacity="0.26" />
        <polygon points="5,0 13,0 -1,20 16,20" fill="#fff3b0" opacity="0.26" />
        <rect x="-13" y="-9" width="26" height="12" rx="3" fill="#1e293b" />
        <rect x="-10" y="-14.5" width="20" height="6.5" rx="2" fill="#7dd3fc" opacity="0.88" />
        <line x1="-7" y1="-12.5" x2="7" y2="-12.5" stroke="#e0f2fe" strokeWidth="1.2" opacity="0.9" strokeLinecap="round" />
        <circle cx="-8.5" cy="-2.5" r="5" fill="#ffffff" opacity="0.38" />
        <circle cx="-8.5" cy="-2.5" r="2.8" fill="#ffffff" />
        <circle cx="8.5" cy="-2.5" r="5" fill="#ffffff" opacity="0.38" />
        <circle cx="8.5" cy="-2.5" r="2.8" fill="#ffffff" />
      </g>
      <g className="nc-car-4b">
        <polygon points="-13,0 -5,0 -16,20 1,20" fill="#fff3b0" opacity="0.26" />
        <polygon points="5,0 13,0 -1,20 16,20" fill="#fff3b0" opacity="0.26" />
        <rect x="-13" y="-9" width="26" height="12" rx="3" fill="#0f172a" />
        <rect x="-10" y="-14.5" width="20" height="6.5" rx="2" fill="#bae6fd" opacity="0.9" />
        <line x1="-7" y1="-12.5" x2="7" y2="-12.5" stroke="#ffffff" strokeWidth="1.2" opacity="0.92" strokeLinecap="round" />
        <circle cx="-8.5" cy="-2.5" r="5" fill="#fff9d6" opacity="0.38" />
        <circle cx="-8.5" cy="-2.5" r="2.8" fill="#fff9d6" />
        <circle cx="8.5" cy="-2.5" r="5" fill="#fff9d6" opacity="0.38" />
        <circle cx="8.5" cy="-2.5" r="2.8" fill="#fff9d6" />
      </g>
    </g>
  );
}
