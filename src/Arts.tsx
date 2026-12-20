import React from 'react';

export function StubArt({ icon, color }: { icon: number; color: string }) {
  switch (icon) {
    case 1:
      return (
        <svg className="avatar-placeholder-svg" viewBox="0 0 120 120" fill="none" style={{ color }}>
          <circle cx="60" cy="60" r="44" stroke="currentColor" strokeOpacity="0.12" strokeWidth="1" strokeDasharray="3 4" />
          <path d="M68 38A22 22 0 1 0 82 72A18 18 0 1 1 68 38Z" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1.6" strokeLinejoin="round" fill="currentColor" fillOpacity="0.06" />
          <circle cx="77" cy="46" r="2" fill="currentColor" fillOpacity="0.45" />
        </svg>
      );
    case 2:
      return (
        <svg className="avatar-placeholder-svg" viewBox="0 0 120 120" fill="none" style={{ color }}>
          <circle cx="60" cy="60" r="42" stroke="currentColor" strokeOpacity="0.14" strokeWidth="1" />
          <path d="M60 40A10 10 0 0 0 53 57.2L50 78H70L67 57.2A10 10 0 0 0 60 40Z" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1.6" strokeLinejoin="round" fill="currentColor" fillOpacity="0.06" />
        </svg>
      );
    case 3:
      return (
        <svg className="avatar-placeholder-svg" viewBox="0 0 120 120" fill="none" style={{ color }}>
          <circle cx="51" cy="60" r="21" stroke="currentColor" strokeOpacity="0.42" strokeWidth="1.5" fill="currentColor" fillOpacity="0.04" />
          <circle cx="69" cy="60" r="21" stroke="currentColor" strokeOpacity="0.42" strokeWidth="1.5" fill="currentColor" fillOpacity="0.04" />
          <circle cx="60" cy="60" r="2.2" fill="currentColor" fillOpacity="0.45" />
        </svg>
      );
    case 4:
      return (
        <svg className="avatar-placeholder-svg" viewBox="0 0 120 120" fill="none" style={{ color }}>
          <path d="M34 54C42 46 52 46 60 51C68 46 78 46 86 54C84 67 75 73 66 71C63 70 61 68 60 66C59 68 57 70 54 71C45 73 36 67 34 54Z" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1.6" strokeLinejoin="round" fill="currentColor" fillOpacity="0.06" />
          <ellipse cx="48" cy="59" rx="5.5" ry="3" stroke="currentColor" strokeOpacity="0.38" strokeWidth="1.2" />
          <ellipse cx="72" cy="59" rx="5.5" ry="3" stroke="currentColor" strokeOpacity="0.38" strokeWidth="1.2" />
        </svg>
      );
    case 5:
      return (
        <svg className="avatar-placeholder-svg" viewBox="0 0 120 120" fill="none" style={{ color }}>
          <circle cx="60" cy="60" r="44" stroke="currentColor" strokeOpacity="0.12" strokeWidth="1" strokeDasharray="3 4" />
          <path d="M60 79C60 79 39 65.5 39 51.5C39 44.5 44.5 39.5 51 39.5C55 39.5 58.3 41.5 60 44.5C61.7 41.5 65 39.5 69 39.5C75.5 39.5 81 44.5 81 51.5C81 65.5 60 79 60 79Z" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1.6" strokeLinejoin="round" fill="currentColor" fillOpacity="0.06" />
        </svg>
      );
    case 6:
      return (
        <svg className="avatar-placeholder-svg" viewBox="0 0 120 120" fill="none" style={{ color }}>
          <polygon points="60,34 80,60 60,86 40,60" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1.6" strokeLinejoin="round" fill="currentColor" fillOpacity="0.06" />
          <line x1="40" y1="60" x2="80" y2="60" stroke="currentColor" strokeOpacity="0.22" strokeWidth="1.1" />
          <line x1="60" y1="34" x2="60" y2="86" stroke="currentColor" strokeOpacity="0.22" strokeWidth="1.1" />
        </svg>
      );
    case 7:
      return (
        <svg className="avatar-placeholder-svg" viewBox="0 0 120 120" fill="none" style={{ color }}>
          <path d="M60 60C60 56.5 63 54 66 54C71 54 74 58.5 74 63.5C74 71 67.5 76 60 76C49.5 76 42 67.5 42 57.5C42 44.5 53 35 66 35C81.5 35 92 48 92 63" stroke="currentColor" strokeOpacity="0.42" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    case 8:
      return (
        <svg className="avatar-placeholder-svg" viewBox="0 0 120 120" fill="none" style={{ color }}>
          <circle cx="60" cy="60" r="42" stroke="currentColor" strokeOpacity="0.14" strokeWidth="1" />
          <path d="M35 52C43 45 52 59 60 52C68 45 77 59 85 52" stroke="currentColor" strokeOpacity="0.42" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M35 62C43 55 52 69 60 62C68 55 77 69 85 62" stroke="currentColor" strokeOpacity="0.32" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M35 72C43 65 52 79 60 72C68 65 77 79 85 72" stroke="currentColor" strokeOpacity="0.22" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    case 9:
      return (
        <svg className="avatar-placeholder-svg" viewBox="0 0 120 120" fill="none" style={{ color }}>
          <path d="M42 72L54 48L72 56L80 40M54 48L66 76" stroke="currentColor" strokeOpacity="0.32" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="42" cy="72" r="2.6" fill="currentColor" fillOpacity="0.5" />
          <circle cx="54" cy="48" r="3" fill="currentColor" fillOpacity="0.6" />
          <circle cx="72" cy="56" r="2.6" fill="currentColor" fillOpacity="0.5" />
          <circle cx="80" cy="40" r="2.4" fill="currentColor" fillOpacity="0.45" />
          <circle cx="66" cy="76" r="2.4" fill="currentColor" fillOpacity="0.45" />
        </svg>
      );
    default:
      return (
        <svg className="avatar-placeholder-svg" viewBox="0 0 120 120" fill="none" style={{ color }}>
          <circle cx="60" cy="60" r="44" stroke="currentColor" strokeOpacity="0.14" strokeWidth="1" strokeDasharray="3 4" />
          <circle cx="60" cy="60" r="30" stroke="currentColor" strokeOpacity="0.12" strokeWidth="1" />
          <path d="M60 36C61.2 49.5 70.5 58.8 84 60C70.5 61.2 61.2 70.5 60 84C58.8 70.5 49.5 61.2 36 60C49.5 58.8 58.8 49.5 60 36Z" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1.6" strokeLinejoin="round" fill="currentColor" fillOpacity="0.06" />
          <circle cx="83" cy="39" r="2.2" fill="currentColor" fillOpacity="0.35" />
          <circle cx="38" cy="80" r="1.8" fill="currentColor" fillOpacity="0.28" />
        </svg>
      );
  }
}
