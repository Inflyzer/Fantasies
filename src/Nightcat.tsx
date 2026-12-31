import React from 'react';
import { CatSkyLayer } from './Catsky';
import { CatCityLayer } from './Catcity';
import { CatBridgeLayer } from './Catbridge';
import { CatHeroLayer } from './Cathero';
import './Catstyle.css';

export function NightCatArt() {
  return (
    <svg
      className="avatar-placeholder-svg night-cat-svg"
      viewBox="0 0 1000 1000"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="ncSkyGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#040712" />
          <stop offset="55%" stopColor="#0c1433" />
          <stop offset="100%" stopColor="#1b2654" />
        </linearGradient>

        <radialGradient id="ncMoonWide" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#fff7c2" stopOpacity="0.65" />
          <stop offset="30%" stopColor="#ffe57f" stopOpacity="0.38" />
          <stop offset="65%" stopColor="#ffd24c" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#ffd24c" stopOpacity="0" />
        </radialGradient>

        <radialGradient id="ncMoonHalo" cx="50%" cy="50%" r="50%">
          <stop offset="15%" stopColor="#fff9d6" stopOpacity="0.92" />
          <stop offset="48%" stopColor="#ffe680" stopOpacity="0.52" />
          <stop offset="80%" stopColor="#ffd24c" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#ffd24c" stopOpacity="0" />
        </radialGradient>

        <radialGradient id="ncMoonDisc" cx="38%" cy="35%" r="65%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="45%" stopColor="#fff3b0" />
          <stop offset="85%" stopColor="#ffd966" />
          <stop offset="100%" stopColor="#f4c44e" />
        </radialGradient>

        <linearGradient id="ncRiverGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#101a40" />
          <stop offset="40%" stopColor="#080e24" />
          <stop offset="100%" stopColor="#040714" />
        </linearGradient>

        <linearGradient id="ncHazeGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1b2654" stopOpacity="0" />
          <stop offset="100%" stopColor="#1f2e63" stopOpacity="0.55" />
        </linearGradient>

        <linearGradient id="ncMeteorTrail" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#70d6ff" stopOpacity="0" />
          <stop offset="70%" stopColor="#b8ebff" stopOpacity="0.65" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="1" />
        </linearGradient>

        <linearGradient id="ncContrailGrad" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0.45" />
        </linearGradient>
      </defs>

      <CatSkyLayer />
      <CatCityLayer />
      <CatBridgeLayer />
      <CatHeroLayer />
    </svg>
  );
}
