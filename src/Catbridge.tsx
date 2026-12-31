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
        <line x1="18" y1="795" x2="18" y2="738" stroke="#475569" strokeWidth="3.5" />
        <circle cx="24" cy="738" r="8.5" fill="#ffe89e" opacity="0.28" />
        <circle cx="24" cy="738" r="4.5" fill="#ffe89e" />

        <line x1="162" y1="694" x2="162" y2="650" stroke="#475569" strokeWidth="2.8" />
        <circle cx="167" cy="650" r="6.8" fill="#ffe89e" opacity="0.28" />
        <circle cx="167" cy="650" r="3.6" fill="#ffe89e" />

        <line x1="274" y1="617" x2="274" y2="584" stroke="#475569" strokeWidth="2.2" />
        <circle cx="278" cy="584" r="2.8" fill="#ffe89e" />

        <line x1="360" y1="558" x2="360" y2="533" stroke="#475569" strokeWidth="1.6" />
        <circle cx="363" cy="533" r="2.2" fill="#ffe89e" />

        <line x1="424" y1="514" x2="424" y2="497" stroke="#475569" strokeWidth="1.2" />
        <circle cx="426" cy="497" r="1.6" fill="#ffe89e" />

        <line x1="388" y1="795" x2="388" y2="738" stroke="#475569" strokeWidth="3.5" />
        <circle cx="382" cy="738" r="8.5" fill="#ffe89e" opacity="0.28" />
        <circle cx="382" cy="738" r="4.5" fill="#ffe89e" />

        <line x1="431" y1="694" x2="431" y2="650" stroke="#475569" strokeWidth="2.8" />
        <circle cx="426" cy="650" r="6.8" fill="#ffe89e" opacity="0.28" />
        <circle cx="426" cy="650" r="3.6" fill="#ffe89e" />

        <line x1="461" y1="617" x2="461" y2="584" stroke="#475569" strokeWidth="2.2" />
        <circle cx="457" cy="584" r="2.8" fill="#ffe89e" />

        <line x1="484" y1="558" x2="484" y2="533" stroke="#475569" strokeWidth="1.6" />
        <circle cx="481" cy="533" r="2.2" fill="#ffe89e" />

        <line x1="501" y1="514" x2="501" y2="497" stroke="#475569" strokeWidth="1.2" />
        <circle cx="499" cy="497" r="1.6" fill="#ffe89e" />
      </g>

      <g className="nc-car-1a">
        <rect x="-13" y="-9" width="26" height="12" rx="3" fill="#1e293b" />
        <rect x="-10" y="-14" width="20" height="6" rx="2" fill="#334155" />
        <circle cx="-8.5" cy="-2.5" r="4.8" fill="#ff2a4b" opacity="0.35" />
        <circle cx="-8.5" cy="-2.5" r="2.6" fill="#ff2a4b" />
        <circle cx="8.5" cy="-2.5" r="4.8" fill="#ff2a4b" opacity="0.35" />
        <circle cx="8.5" cy="-2.5" r="2.6" fill="#ff2a4b" />
      </g>
      <g className="nc-car-1b">
        <rect x="-13" y="-9" width="26" height="12" rx="3" fill="#0f172a" />
        <rect x="-10" y="-14" width="20" height="6" rx="2" fill="#1e293b" />
        <circle cx="-8.5" cy="-2.5" r="4.8" fill="#ff2a4b" opacity="0.35" />
        <circle cx="-8.5" cy="-2.5" r="2.6" fill="#ff2a4b" />
        <circle cx="8.5" cy="-2.5" r="4.8" fill="#ff2a4b" opacity="0.35" />
        <circle cx="8.5" cy="-2.5" r="2.6" fill="#ff2a4b" />
      </g>

      <g className="nc-car-2a">
        <rect x="-13" y="-9" width="26" height="12" rx="3" fill="#1e293b" />
        <rect x="-10" y="-14" width="20" height="6" rx="2" fill="#475569" />
        <circle cx="-8.5" cy="-2.5" r="4.8" fill="#ff2a4b" opacity="0.35" />
        <circle cx="-8.5" cy="-2.5" r="2.6" fill="#ff2a4b" />
        <circle cx="8.5" cy="-2.5" r="4.8" fill="#ff2a4b" opacity="0.35" />
        <circle cx="8.5" cy="-2.5" r="2.6" fill="#ff2a4b" />
      </g>
      <g className="nc-car-2b">
        <rect x="-13" y="-9" width="26" height="12" rx="3" fill="#0f172a" />
        <rect x="-10" y="-14" width="20" height="6" rx="2" fill="#334155" />
        <circle cx="-8.5" cy="-2.5" r="4.8" fill="#ff2a4b" opacity="0.35" />
        <circle cx="-8.5" cy="-2.5" r="2.6" fill="#ff2a4b" />
        <circle cx="8.5" cy="-2.5" r="4.8" fill="#ff2a4b" opacity="0.35" />
        <circle cx="8.5" cy="-2.5" r="2.6" fill="#ff2a4b" />
      </g>

      <g className="nc-car-3a">
        <polygon points="-13,0 -5,0 -16,20 1,20" fill="#fff3b0" opacity="0.28" />
        <polygon points="5,0 13,0 -1,20 16,20" fill="#fff3b0" opacity="0.28" />
        <rect x="-13" y="-9" width="26" height="12" rx="3" fill="#1e293b" />
        <rect x="-10" y="-14" width="20" height="6" rx="2" fill="#475569" />
        <circle cx="-8.5" cy="-2.5" r="5" fill="#ffffff" opacity="0.38" />
        <circle cx="-8.5" cy="-2.5" r="2.8" fill="#ffffff" />
        <circle cx="8.5" cy="-2.5" r="5" fill="#ffffff" opacity="0.38" />
        <circle cx="8.5" cy="-2.5" r="2.8" fill="#ffffff" />
      </g>
      <g className="nc-car-3b">
        <polygon points="-13,0 -5,0 -16,20 1,20" fill="#fff3b0" opacity="0.28" />
        <polygon points="5,0 13,0 -1,20 16,20" fill="#fff3b0" opacity="0.28" />
        <rect x="-13" y="-9" width="26" height="12" rx="3" fill="#0f172a" />
        <rect x="-10" y="-14" width="20" height="6" rx="2" fill="#334155" />
        <circle cx="-8.5" cy="-2.5" r="5" fill="#fff9d6" opacity="0.38" />
        <circle cx="-8.5" cy="-2.5" r="2.8" fill="#fff9d6" />
        <circle cx="8.5" cy="-2.5" r="5" fill="#fff9d6" opacity="0.38" />
        <circle cx="8.5" cy="-2.5" r="2.8" fill="#fff9d6" />
      </g>

      <g className="nc-car-4a">
        <polygon points="-13,0 -5,0 -16,20 1,20" fill="#fff3b0" opacity="0.26" />
        <polygon points="5,0 13,0 -1,20 16,20" fill="#fff3b0" opacity="0.26" />
        <rect x="-13" y="-9" width="26" height="12" rx="3" fill="#1e293b" />
        <rect x="-10" y="-14" width="20" height="6" rx="2" fill="#334155" />
        <circle cx="-8.5" cy="-2.5" r="5" fill="#ffffff" opacity="0.38" />
        <circle cx="-8.5" cy="-2.5" r="2.8" fill="#ffffff" />
        <circle cx="8.5" cy="-2.5" r="5" fill="#ffffff" opacity="0.38" />
        <circle cx="8.5" cy="-2.5" r="2.8" fill="#ffffff" />
      </g>
      <g className="nc-car-4b">
        <polygon points="-13,0 -5,0 -16,20 1,20" fill="#fff3b0" opacity="0.26" />
        <polygon points="5,0 13,0 -1,20 16,20" fill="#fff3b0" opacity="0.26" />
        <rect x="-13" y="-9" width="26" height="12" rx="3" fill="#0f172a" />
        <rect x="-10" y="-14" width="20" height="6" rx="2" fill="#1e293b" />
        <circle cx="-8.5" cy="-2.5" r="5" fill="#fff9d6" opacity="0.38" />
        <circle cx="-8.5" cy="-2.5" r="2.8" fill="#fff9d6" />
        <circle cx="8.5" cy="-2.5" r="5" fill="#fff9d6" opacity="0.38" />
        <circle cx="8.5" cy="-2.5" r="2.8" fill="#fff9d6" />
      </g>
    </g>
  );
}
