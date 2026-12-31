import React from 'react';

export function CatHeroLayer() {
  return (
    <g id="cat-hero-layer">
      <polygon points="0,805 1000,775 1000,1000 0,1000" fill="#080c1c" />
      <polygon points="0,805 1000,775 1000,788 0,818" fill="#1b274d" />

      <g id="nc-tv-antenna">
        <line x1="175" y1="802" x2="175" y2="545" stroke="#1e293b" strokeWidth="10" strokeLinecap="round" />
        <line x1="172" y1="802" x2="172" y2="545" stroke="#475569" strokeWidth="3" />
        <line x1="175" y1="775" x2="125" y2="804" stroke="#1e293b" strokeWidth="6" strokeLinecap="round" />
        <line x1="175" y1="775" x2="225" y2="801" stroke="#1e293b" strokeWidth="6" strokeLinecap="round" />
        <line x1="105" y1="590" x2="265" y2="565" stroke="#334155" strokeWidth="6" strokeLinecap="round" />
        <line x1="120" y1="560" x2="125" y2="615" stroke="#475569" strokeWidth="4" strokeLinecap="round" />
        <line x1="145" y1="556" x2="150" y2="611" stroke="#475569" strokeWidth="4" strokeLinecap="round" />
        <line x1="175" y1="552" x2="180" y2="607" stroke="#475569" strokeWidth="4" strokeLinecap="round" />
        <line x1="205" y1="548" x2="210" y2="603" stroke="#475569" strokeWidth="4" strokeLinecap="round" />
        <line x1="235" y1="544" x2="240" y2="599" stroke="#475569" strokeWidth="4" strokeLinecap="round" />
        <circle cx="175" cy="542" r="5" fill="#ff3355" className="nc-blink-a" />
      </g>

      <g id="nc-cat-silhouette">
        <path
          d="M 555 788 C 635 765 705 715 735 660 C 750 632 728 612 710 626 C 695 638 708 665 692 695 C 668 740 605 768 535 780 Z"
          fill="#060914"
          className="nc-cat-tail"
        />
        <path
          d="M 385 802 C 380 730 398 635 435 588 L 520 588 C 555 635 572 725 568 796 Z"
          fill="#060914"
        />
        <path
          d="M 485 595 C 525 630 542 700 542 775"
          fill="none"
          stroke="#4f74bd"
          strokeWidth="3.5"
          strokeLinecap="round"
          opacity="0.55"
        />
        <g className="nc-cat-head">
          <ellipse cx="478" cy="542" rx="64" ry="56" fill="#060914" />
          <polygon points="422,512 414,442 462,492" fill="#060914" />
          <polygon points="494,492 542,442 534,512" fill="#060914" className="nc-cat-ear" />
          <path d="M 498 492 L 540 445 L 533 508" fill="none" stroke="#648ce0" strokeWidth="2.5" opacity="0.6" />
          <path d="M 538 518 C 546 535 545 560 532 578" fill="none" stroke="#648ce0" strokeWidth="3" strokeLinecap="round" opacity="0.55" />
          <g stroke="#33487a" strokeWidth="2" strokeLinecap="round" opacity="0.75">
            <line x1="422" y1="548" x2="365" y2="542" />
            <line x1="422" y1="558" x2="362" y2="564" />
            <line x1="534" y1="548" x2="592" y2="542" />
            <line x1="534" y1="558" x2="594" y2="564" />
          </g>
        </g>
      </g>
    </g>
  );
}
