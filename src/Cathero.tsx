import React from 'react';

export function CatHeroLayer() {
  return (
    <g id="foreground-hero">
      <g id="foreground-roof">
        <polygon points="0,845 565,775 1000,825 1000,1000 0,1000" fill="url(#roofGrad)" />
        <polyline points="0,845 565,775 1000,825" fill="none" stroke="#4a6099" strokeWidth="3.5" opacity="0.7" />
        <line x1="0" y1="885" x2="1000" y2="862" stroke="#1f2942" strokeWidth="2" />
        <line x1="0" y1="928" x2="1000" y2="908" stroke="#171f33" strokeWidth="2" />
        <line x1="0" y1="970" x2="1000" y2="955" stroke="#111726" strokeWidth="2" />

        <g id="antenna-group">
          <polygon points="825,805 895,813 895,915 825,905" fill="#13192b" />
          <polygon points="895,813 925,803 925,905 895,915" fill="#0b0f1c" />
          <polygon points="820,803 895,811 930,801 855,794" fill="#232d4a" />

          <line x1="872" y1="805" x2="872" y2="575" stroke="#3c4c75" strokeWidth="5" strokeLinecap="round" />
          <line x1="870" y1="805" x2="870" y2="575" stroke="#8da5db" strokeWidth="1.5" opacity="0.6" />

          <line x1="872" y1="680" x2="828" y2="803" stroke="#3c4c75" strokeWidth="1.2" opacity="0.7" />
          <line x1="872" y1="680" x2="922" y2="801" stroke="#3c4c75" strokeWidth="1.2" opacity="0.7" />

          <line x1="818" y1="600" x2="926" y2="585" stroke="#4d6091" strokeWidth="3.5" strokeLinecap="round" />
          <line x1="826" y1="582" x2="826" y2="618" stroke="#687eb8" strokeWidth="2.5" />
          <line x1="844" y1="578" x2="844" y2="616" stroke="#687eb8" strokeWidth="2.5" />
          <line x1="862" y1="575" x2="862" y2="613" stroke="#687eb8" strokeWidth="2.5" />
          <line x1="884" y1="572" x2="884" y2="610" stroke="#687eb8" strokeWidth="2.5" />
          <line x1="904" y1="569" x2="904" y2="607" stroke="#687eb8" strokeWidth="2.5" />
          <line x1="920" y1="567" x2="920" y2="603" stroke="#687eb8" strokeWidth="2.5" />

          <line x1="835" y1="652" x2="910" y2="642" stroke="#4d6091" strokeWidth="3" strokeLinecap="round" />
          <line x1="842" y1="638" x2="842" y2="664" stroke="#687eb8" strokeWidth="2" />
          <line x1="902" y1="630" x2="902" y2="656" stroke="#687eb8" strokeWidth="2" />

          <circle cx="872" cy="572" r="6.5" fill="#ff3b5c" opacity="0.35" className="nc-blink-b" />
          <circle cx="872" cy="572" r="3.5" fill="#ff3b5c" className="nc-blink-b" />
        </g>
      </g>

      <g id="cat-closeup" transform="translate(632, 776) scale(1.42)">
        <ellipse cx="10" cy="112" rx="72" ry="14" fill="#04060a" opacity="0.75" />

        <g className="nc-cat-tail">
          <path d="M 45 96 C 95 95, 130 62, 118 22 C 112 2, 92 -4, 88 12 C 85 24, 98 35, 95 54 C 92 72, 68 82, 42 84 Z" fill="url(#catFur)" />
          <path d="M 118 22 C 112 2, 92 -4, 88 12" fill="none" stroke="#89a7e6" strokeWidth="2" opacity="0.55" strokeLinecap="round" />
        </g>

        <path d="M -42 110 C -48 65, -36 12, -18 -18 L 28 -18 C 46 15, 56 68, 48 110 Z" fill="url(#catFur)" />

        <ellipse cx="-26" cy="110" rx="14" ry="8" fill="#0a0d14" />
        <ellipse cx="4" cy="111" rx="14" ry="8" fill="#0c1018" />

        <path d="M -42 106 C -47 65, -36 14, -19 -16" fill="none" stroke="#9bb8f2" strokeWidth="2.5" opacity="0.65" strokeLinecap="round" />

        <g className="nc-cat-head">
          <ellipse cx="4" cy="-36" rx="34" ry="29" fill="url(#catFur)" />

          <polygon points="-27,-48 -33,-86 -5,-60" fill="#131826" />
          <polyline points="-27,-48 -33,-86 -5,-60" fill="none" stroke="#9bb8f2" strokeWidth="2" opacity="0.7" strokeLinejoin="round" />

          <g className="nc-cat-ear">
            <polygon points="12,-60 39,-86 34,-48" fill="#0d111c" />
            <polyline points="12,-60 39,-86" fill="none" stroke="#7c98d4" strokeWidth="1.5" opacity="0.55" strokeLinecap="round" />
          </g>

          <path d="M -25 -52 Q 4 -68 31 -52" fill="none" stroke="#9bb8f2" strokeWidth="2.2" opacity="0.65" strokeLinecap="round" />

          <g stroke="#b8ccf5" strokeWidth="1.2" opacity="0.65" strokeLinecap="round">
            <line x1="-26" y1="-34" x2="-54" y2="-38" />
            <line x1="-27" y1="-29" x2="-56" y2="-29" />
            <line x1="-25" y1="-24" x2="-52" y2="-20" />

            <line x1="34" y1="-34" x2="60" y2="-38" />
            <line x1="35" y1="-29" x2="62" y2="-29" />
            <line x1="33" y1="-24" x2="58" y2="-20" />
          </g>
        </g>
      </g>
    </g>
  );
}
