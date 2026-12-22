import React from 'react';

export function SparkArt() {
  return (
    <svg className="avatar-placeholder-svg" viewBox="0 0 120 120" fill="none" aria-hidden="true">
      <circle cx="60" cy="60" r="44" stroke="currentColor" strokeOpacity="0.14" strokeWidth="1" strokeDasharray="3 4" />
      <circle cx="60" cy="60" r="30" stroke="currentColor" strokeOpacity="0.12" strokeWidth="1" />
      <path
        d="M60 36C61.2 49.5 70.5 58.8 84 60C70.5 61.2 61.2 70.5 60 84C58.8 70.5 49.5 61.2 36 60C49.5 58.8 58.8 49.5 60 36Z"
        stroke="currentColor"
        strokeOpacity="0.45"
        strokeWidth="1.6"
        strokeLinejoin="round"
        fill="currentColor"
        fillOpacity="0.06"
      />
      <circle cx="83" cy="39" r="2.2" fill="currentColor" fillOpacity="0.35" />
      <circle cx="38" cy="80" r="1.8" fill="currentColor" fillOpacity="0.28" />
    </svg>
  );
}

export function MoonArt() {
  return (
    <svg className="avatar-placeholder-svg" viewBox="0 0 120 120" fill="none" aria-hidden="true">
      <circle cx="60" cy="60" r="44" stroke="currentColor" strokeOpacity="0.12" strokeWidth="1" strokeDasharray="3 4" />
      <path
        d="M68 38A22 22 0 1 0 82 72A18 18 0 1 1 68 38Z"
        stroke="currentColor"
        strokeOpacity="0.45"
        strokeWidth="1.8"
        strokeLinejoin="round"
        fill="currentColor"
        fillOpacity="0.06"
      />
      <circle cx="77" cy="46" r="2.2" fill="currentColor" fillOpacity="0.45" />
    </svg>
  );
}
