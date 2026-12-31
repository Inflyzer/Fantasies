import React from 'react';
import { CatRoofAnt } from './Catroof';

export function CatHeroLayer() {
  return (
    <g id="cat-hero-layer">
      <CatRoofAnt />

      <g id="nc-cat-silhouette">
        <ellipse cx="660" cy="908" rx="74" ry="12" fill="#04060d" opacity="0.6" />
        <path
          d="M 692 894 C 742 896 774 868 770 830 C 768 812 752 806 746 820 C 742 830 752 842 746 858 C 738 876 716 882 686 882 Z"
          fill="#070a14"
          className="nc-cat-tail"
        />
        <path
          d="M 605 908 C 600 854 612 804 632 778 L 678 778 C 698 804 710 854 705 908 Z"
          fill="url(#ncCatGrad)"
        />
        <ellipse cx="628" cy="906" rx="14" ry="7" fill="#070a14" />
        <ellipse cx="668" cy="906" rx="14" ry="7" fill="#070a14" />
        <path
          d="M 632 782 C 614 812 608 854 610 902"
          fill="none"
          stroke="#93c5fd"
          strokeWidth="2.5"
          strokeLinecap="round"
          opacity="0.55"
        />
        <g className="nc-cat-head">
          <ellipse cx="655" cy="752" rx="36" ry="30" fill="#070a14" />
          <polygon points="622,738 618,705 644,726" fill="#070a14" />
          <polygon points="666,726 692,705 688,738" fill="#070a14" className="nc-cat-ear" />
          <path d="M 620 736 L 619 707 L 642 725" fill="none" stroke="#93c5fd" strokeWidth="2" opacity="0.65" />
          <path d="M 668 725 L 691 707 L 689 736" fill="none" stroke="#93c5fd" strokeWidth="2" opacity="0.65" />
          <path d="M 624 742 Q 655 726 686 742" fill="none" stroke="#93c5fd" strokeWidth="2" opacity="0.45" />
          <g stroke="#cbd5e1" strokeWidth="1.6" strokeLinecap="round" opacity="0.75">
            <line x1="622" y1="752" x2="594" y2="748" />
            <line x1="621" y1="758" x2="592" y2="758" />
            <line x1="623" y1="764" x2="596" y2="768" />
            <line x1="688" y1="752" x2="716" y2="748" />
            <line x1="689" y1="758" x2="718" y2="758" />
            <line x1="687" y1="764" x2="714" y2="768" />
          </g>
        </g>
      </g>
    </g>
  );
}
