import React from 'react';

export function CatSkyLayer() {
  return (
    <g id="cat-sky-layer">
      <rect width="1000" height="480" fill="url(#ncSkyGrad)" />

      <g className="nc-twinkle-a" fill="#ffffff">
        <circle cx="55" cy="48" r="1.8" />
        <circle cx="142" cy="88" r="2.2" />
        <circle cx="235" cy="42" r="1.5" />
        <circle cx="328" cy="112" r="2.0" />
        <circle cx="415" cy="54" r="1.7" />
        <circle cx="512" cy="96" r="2.3" />
        <circle cx="595" cy="38" r="1.6" />
        <circle cx="910" cy="64" r="2.1" />
        <circle cx="955" cy="145" r="1.7" />
        <circle cx="88" cy="195" r="1.6" />
        <circle cx="275" cy="215" r="1.9" />
        <circle cx="465" cy="182" r="1.5" />
      </g>

      <g className="nc-twinkle-b" fill="#ffeaa7">
        <circle cx="96" cy="132" r="2.1" />
        <circle cx="188" cy="68" r="1.6" />
        <circle cx="290" cy="155" r="2.2" />
        <circle cx="372" cy="36" r="1.8" />
        <circle cx="485" cy="138" r="2.0" />
        <circle cx="560" cy="78" r="1.5" />
        <circle cx="875" cy="110" r="1.8" />
        <circle cx="935" cy="225" r="2.0" />
        <circle cx="42" cy="255" r="1.7" />
        <circle cx="348" cy="245" r="1.5" />
        <circle cx="540" cy="220" r="1.9" />
      </g>

      <g id="nc-moon">
        <circle cx="750" cy="205" r="460" fill="url(#ncMoonWide)" className="nc-moon-pulse" />
        <circle cx="750" cy="205" r="265" fill="url(#ncMoonHalo)" className="nc-moon-pulse" />
        <circle cx="750" cy="205" r="112" fill="url(#ncMoonDisc)" />
        <circle cx="715" cy="175" r="22" fill="#d9be6c" opacity="0.38" />
        <circle cx="785" cy="160" r="14" fill="#d9be6c" opacity="0.32" />
        <circle cx="795" cy="225" r="28" fill="#cfa94e" opacity="0.35" />
        <circle cx="732" cy="245" r="17" fill="#d9be6c" opacity="0.3" />
        <circle cx="695" cy="215" r="11" fill="#cfa94e" opacity="0.35" />
        <circle cx="760" cy="198" r="9" fill="#c7a146" opacity="0.3" />
      </g>

      <g className="nc-meteor-1">
        <rect x="0" y="0" width="130" height="3" rx="1.5" fill="url(#ncMeteorTrail)" />
        <circle cx="130" cy="1.5" r="5.5" fill="#a8e6ff" opacity="0.45" />
        <circle cx="130" cy="1.5" r="2.6" fill="#ffffff" />
      </g>
      <g className="nc-meteor-2">
        <rect x="0" y="0" width="110" height="2.6" rx="1.3" fill="url(#ncMeteorTrail)" />
        <circle cx="110" cy="1.3" r="5" fill="#a8e6ff" opacity="0.45" />
        <circle cx="110" cy="1.3" r="2.4" fill="#ffffff" />
      </g>

      <g opacity="0.45" className="nc-cloud-1">
        <path d="M 20 130 Q 45 100 85 108 Q 115 80 160 98 Q 200 95 220 125 Q 250 132 245 150 L 10 150 Q -5 138 20 130 Z" fill="#23376b" />
      </g>
      <g opacity="0.38" className="nc-cloud-2">
        <path d="M 15 265 Q 50 235 95 245 Q 135 215 185 238 Q 230 238 250 265 L 5 265 Z" fill="#283e78" />
      </g>

      <g className="nc-plane-1">
        <rect x="-98" y="10.8" width="92" height="2" rx="1" fill="url(#ncContrailGrad)" />
        <polygon points="20,10 12,4 17,4 27,10" fill="#8fa3d4" />
        <rect x="20" y="14.2" width="6.5" height="2.4" rx="1.1" fill="#64748b" />
        <path d="M -5,11.5 L -3,10.2 L -6,1 L -1.5,1 L 10,10 L 36,10 C 42,10 47,11.5 47,12.5 C 47,13.6 42,14.5 35,14.5 L 9,14.5 L -5,12.8 Z" fill="#dce5fa" />
        <polygon points="2,12.2 -6,15.2 -3,15.2 5,12.5" fill="#9fb2e0" />
        <path d="M 37,10.6 L 42,11.9 L 37,12.1 Z" fill="#1e293b" />
        <rect x="15.5" y="17.2" width="7.5" height="2.8" rx="1.3" fill="#7c8da8" />
        <polygon points="18,13 9,21 14,21 26,13.5" fill="#a8b9e6" />
        <circle cx="11.5" cy="20.6" r="1.8" fill="#38ff88" className="nc-blink-a" />
        <circle cx="-3.5" cy="1.2" r="1.7" fill="#ff3355" className="nc-blink-b" />
      </g>

      <g className="nc-plane-2">
        <rect x="-98" y="10.8" width="92" height="2" rx="1" fill="url(#ncContrailGrad)" />
        <polygon points="20,10 12,4 17,4 27,10" fill="#7d91c4" />
        <rect x="20" y="14.2" width="6.5" height="2.4" rx="1.1" fill="#475569" />
        <path d="M -5,11.5 L -3,10.2 L -6,1 L -1.5,1 L 10,10 L 36,10 C 42,10 47,11.5 47,12.5 C 47,13.6 42,14.5 35,14.5 L 9,14.5 L -5,12.8 Z" fill="#c5d2f2" />
        <polygon points="2,12.2 -6,15.2 -3,15.2 5,12.5" fill="#8fa3d4" />
        <path d="M 37,10.6 L 42,11.9 L 37,12.1 Z" fill="#1e293b" />
        <rect x="15.5" y="17.2" width="7.5" height="2.8" rx="1.3" fill="#64748b" />
        <polygon points="18,13 9,21 14,21 26,13.5" fill="#95a8d9" />
        <circle cx="11.5" cy="20.6" r="1.8" fill="#ff3355" className="nc-blink-a" />
        <circle cx="-3.5" cy="1.2" r="1.7" fill="#ffffff" className="nc-blink-b" />
      </g>

      <g opacity="0.52" className="nc-cloud-3">
        <path d="M 30 225 Q 65 190 115 202 Q 160 172 215 195 Q 265 192 290 225 Q 315 235 305 248 L 15 248 Q 0 236 30 225 Z" fill="#1b2b57" />
      </g>
    </g>
  );
}
