import React from 'react';
import './Catstyle.css';
import { CatSkyLayer } from './Catsky';
import { CatCityLayer } from './Catcity';
import { CatBridgeLayer } from './Catbridge';
import { CatHeroLayer } from './Cathero';

export function NightCatArt() {
  return (
    <svg
      className="nightcat-svg"
      viewBox="0 0 1000 1000"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="ncSkyGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#050814" />
          <stop offset="55%" stopColor="#0b132b" />
          <stop offset="100%" stopColor="#16213e" />
        </linearGradient>

        <radialGradient id="ncMoonWide" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#fff3b0" stopOpacity="0.45" />
          <stop offset="35%" stopColor="#fde047" stopOpacity="0.22" />
          <stop offset="70%" stopColor="#93c5fd" stopOpacity="0.08" />
          <stop offset="100%" stopColor="#93c5fd" stopOpacity="0" />
        </radialGradient>

        <radialGradient id="ncMoonHalo" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#fef08a" stopOpacity="0.85" />
          <stop offset="45%" stopColor="#fde047" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#fde047" stopOpacity="0" />
        </radialGradient>

        <radialGradient id="ncMoonDisc" cx="38%" cy="35%" r="65%">
          <stop offset="0%" stopColor="#fffbeb" />
          <stop offset="55%" stopColor="#fef08a" />
          <stop offset="100%" stopColor="#eab308" />
        </radialGradient>

        <linearGradient id="ncHazeGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1e3a8a" stopOpacity="0" />
          <stop offset="100%" stopColor="#1e3a8a" stopOpacity="0.35" />
        </linearGradient>

        <linearGradient id="ncRiverGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0f172a" />
          <stop offset="50%" stopColor="#090e1c" />
          <stop offset="100%" stopColor="#04070f" />
        </linearGradient>

        <linearGradient id="ncMoonWaterGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fef08a" stopOpacity="0.52" />
          <stop offset="45%" stopColor="#fde047" stopOpacity="0.24" />
          <stop offset="100%" stopColor="#fde047" stopOpacity="0.02" />
        </linearGradient>

        <linearGradient id="ncMeteorTrail" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="100%" stopColor="#e0f2fe" stopOpacity="0.95" />
        </linearGradient>

        <linearGradient id="ncContrailGrad" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#e2e8f0" stopOpacity="0" />
          <stop offset="100%" stopColor="#e2e8f0" stopOpacity="0.45" />
        </linearGradient>

        <linearGradient id="ncCatGrad" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#0f172a" />
          <stop offset="35%" stopColor="#070a14" />
          <stop offset="100%" stopColor="#04060c" />
        </linearGradient>
      </defs>

      <CatSkyLayer />
      <CatCityLayer />
      <CatBridgeLayer />
      <CatHeroLayer />
    </svg>
  );
}
