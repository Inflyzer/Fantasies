import React from 'react';
import './Catstyle.css';
import { CatSkyLayer } from './Catsky';
import { CatCityLayer } from './Catcity';
import { CatBridgeLayer } from './Catbridge';
import { CatHeroLayer } from './Cathero';

export function NightCatArt() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 1000 1000"
      className="nightcat-svg"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="skyGrad" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#040714" />
          <stop offset="45%" stopColor="#0d1838" />
          <stop offset="80%" stopColor="#1b2b59" />
          <stop offset="100%" stopColor="#2a3d73" />
        </linearGradient>

        <radialGradient id="moonWide" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#fff8d6" stopOpacity="0.48" />
          <stop offset="40%" stopColor="#ffe699" stopOpacity="0.22" />
          <stop offset="75%" stopColor="#ffd166" stopOpacity="0.08" />
          <stop offset="100%" stopColor="#ffd166" stopOpacity="0" />
        </radialGradient>

        <radialGradient id="moonHalo" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#fff8d6" stopOpacity="0.88" />
          <stop offset="45%" stopColor="#ffe699" stopOpacity="0.4" />
          <stop offset="100%" stopColor="#ffe699" stopOpacity="0" />
        </radialGradient>

        <radialGradient id="moonDisc" cx="38%" cy="35%" r="65%">
          <stop offset="0%" stopColor="#fffdf2" />
          <stop offset="55%" stopColor="#fceea7" />
          <stop offset="88%" stopColor="#e3ca76" />
          <stop offset="100%" stopColor="#c9ad57" />
        </radialGradient>

        <linearGradient id="riverGrad" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#132247" />
          <stop offset="30%" stopColor="#0d1936" />
          <stop offset="100%" stopColor="#060c1f" />
        </linearGradient>

        <linearGradient id="moonReflection" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#ffe89e" stopOpacity="0.65" />
          <stop offset="50%" stopColor="#ffd166" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#ffd166" stopOpacity="0" />
        </linearGradient>

        <linearGradient id="bridgeRoad" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#26314d" />
          <stop offset="100%" stopColor="#111729" />
        </linearGradient>

        <linearGradient id="roofGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#1b2238" />
          <stop offset="50%" stopColor="#101524" />
          <stop offset="100%" stopColor="#070a12" />
        </linearGradient>

        <linearGradient id="catFur" x1="20%" y1="0%" x2="80%" y2="100%">
          <stop offset="0%" stopColor="#1c2233" />
          <stop offset="60%" stopColor="#0e121c" />
          <stop offset="100%" stopColor="#06080d" />
        </linearGradient>

        <linearGradient id="catFurRight" x1="82%" y1="0%" x2="18%" y2="100%">
          <stop offset="0%" stopColor="#1f273b" />
          <stop offset="55%" stopColor="#0e121c" />
          <stop offset="100%" stopColor="#05070c" />
        </linearGradient>

        <linearGradient id="meteorTrail" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="70%" stopColor="#a8e6ff" stopOpacity="0.6" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="1" />
        </linearGradient>

        <linearGradient id="contrailGrad" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#cbd5e1" stopOpacity="0" />
          <stop offset="100%" stopColor="#e2e8f0" stopOpacity="0.32" />
        </linearGradient>

        <linearGradient id="cityHaze" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#1b2b59" stopOpacity="0" />
          <stop offset="100%" stopColor="#0b132b" stopOpacity="0.55" />
        </linearGradient>
      </defs>

      <CatSkyLayer />
      <CatCityLayer />
      <CatBridgeLayer />
      <CatHeroLayer />
    </svg>
  );
}
