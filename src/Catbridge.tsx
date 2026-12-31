import React, { useEffect, useRef } from 'react';

interface LaneSpec {
  id: string;
  dir: 'away' | 'toward';
  startX: number;
  startY: number;
  startScale: number;
  endX: number;
  endY: number;
  endScale: number;
  minDurCar: number;
  maxDurCar: number;
  minDurTruck: number;
  maxDurTruck: number;
  truckChance: number;
}

const LANES: LaneSpec[] = [
  {
    id: 'lane1',
    dir: 'away',
    startX: -10.2,
    startY: 862,
    startScale: 1.32,
    endX: 483.9,
    endY: 476,
    endScale: 0.11,
    minDurCar: 12.2,
    maxDurCar: 15.2,
    minDurTruck: 16.0,
    maxDurTruck: 19.2,
    truckChance: 0.28,
  },
  {
    id: 'lane2',
    dir: 'away',
    startX: 98.1,
    startY: 862,
    startScale: 1.32,
    endX: 493.0,
    endY: 476,
    endScale: 0.11,
    minDurCar: 11.4,
    maxDurCar: 14.4,
    minDurTruck: 15.2,
    maxDurTruck: 18.4,
    truckChance: 0.08,
  },
  {
    id: 'lane3',
    dir: 'toward',
    startX: 503.5,
    startY: 476,
    startScale: 0.11,
    endX: 212.3,
    endY: 862,
    endScale: 1.32,
    minDurCar: 11.4,
    maxDurCar: 14.4,
    minDurTruck: 15.2,
    maxDurTruck: 18.4,
    truckChance: 0.08,
  },
  {
    id: 'lane4',
    dir: 'toward',
    startX: 512.5,
    startY: 476,
    startScale: 0.11,
    endX: 320.5,
    endY: 862,
    endScale: 1.32,
    minDurCar: 12.2,
    maxDurCar: 15.2,
    minDurTruck: 16.0,
    maxDurTruck: 19.2,
    truckChance: 0.28,
  },
];

interface VehicleState {
  isTruck: boolean;
  active: boolean;
  startTime: number;
  duration: number;
  nextLaunchTime: number;
}

function easeProgress(u: number, dir: 'away' | 'toward'): number {
  const c = Math.max(0, Math.min(1, u));
  if (dir === 'away') {
    return 1 - Math.pow(1 - c, 2.35);
  }
  return Math.pow(c, 2.35);
}

function randBetween(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

export function CatBridgeLayer() {
  const carRefs = useRef<Record<string, SVGGElement | null>>({});
  const truckRefs = useRef<Record<string, SVGGElement | null>>({});

  useEffect(() => {
    let rafId = 0;
    const now0 = performance.now() / 1000;

    const states: Record<string, VehicleState[]> = {};
    for (const lane of LANES) {
      const leadDur = randBetween(lane.minDurCar, lane.maxDurCar);
      const leadStart = now0 - leadDur * randBetween(0.45, 0.65);

      const secondIsTruck = Math.random() < lane.truckChance;
      const minD = secondIsTruck ? lane.minDurTruck : lane.minDurCar;
      const maxD = secondIsTruck ? lane.maxDurTruck : lane.maxDurCar;
      const chosenDur = randBetween(minD, maxD);
      const leadEnd = leadStart + leadDur;
      const safeStart = Math.max(now0 + 0.15, leadEnd + 1.35 - chosenDur);

      states[lane.id] = [
        {
          isTruck: false,
          active: true,
          startTime: leadStart,
          duration: leadDur,
          nextLaunchTime: 0,
        },
        {
          isTruck: secondIsTruck,
          active: false,
          startTime: safeStart,
          duration: chosenDur,
          nextLaunchTime: safeStart,
        },
      ];
    }

    const updateVehicle = (lane: LaneSpec, v: VehicleState, idx: number, t: number) => {
      const key = `${lane.id}_${idx}`;
      const carEl = carRefs.current[key];
      const truckEl = truckRefs.current[key];
      if (!carEl || !truckEl) return;

      if (!v.active) {
        carEl.style.opacity = '0';
        truckEl.style.opacity = '0';
        if (t < v.nextLaunchTime) return;

        const other = states[lane.id][1 - idx];
        const nextIsTruck = !other.isTruck && Math.random() < lane.truckChance;
        const minD = nextIsTruck ? lane.minDurTruck : lane.minDurCar;
        const maxD = nextIsTruck ? lane.maxDurTruck : lane.maxDurCar;
        let dur = randBetween(minD, maxD);

        if (other.active) {
          const otherEnd = other.startTime + other.duration;
          const minSafeGap = 1.35;
          const minAllowedDur = otherEnd + minSafeGap - t;

          if (minAllowedDur > maxD) {
            v.nextLaunchTime = otherEnd + minSafeGap - maxD;
            return;
          }
          if (dur < minAllowedDur) {
            dur = randBetween(Math.max(minD, minAllowedDur), maxD);
          }
        }

        v.isTruck = nextIsTruck;
        v.active = true;
        v.startTime = t;
        v.duration = dur;
      }

      const rawU = (t - v.startTime) / v.duration;
      if (rawU >= 1) {
        v.active = false;
        v.nextLaunchTime = t + randBetween(0.4, 2.2);
        carEl.style.opacity = '0';
        truckEl.style.opacity = '0';
        return;
      }

      const p = easeProgress(rawU, lane.dir);
      const x = lane.startX + (lane.endX - lane.startX) * p;
      const y = lane.startY + (lane.endY - lane.startY) * p;
      const scale = lane.startScale + (lane.endScale - lane.startScale) * p;

      let alpha = 1;
      if (lane.dir === 'away') {
        if (rawU > 0.9) alpha = Math.max(0, 1 - (rawU - 0.9) / 0.1);
      } else {
        if (rawU < 0.08) alpha = Math.max(0, rawU / 0.08);
      }

      const activeEl = v.isTruck ? truckEl : carEl;
      const hiddenEl = v.isTruck ? carEl : truckEl;

      hiddenEl.style.opacity = '0';
      activeEl.style.opacity = alpha.toFixed(3);
      activeEl.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) scale(${scale.toFixed(4)})`;
    };

    const tick = (nowMs: number) => {
      const t = nowMs / 1000;
      for (const lane of LANES) {
        const list = states[lane.id];
        updateVehicle(lane, list[0], 0, t);
        updateVehicle(lane, list[1], 1, t);
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  return (
    <g id="bridge">
      <defs>
        <linearGradient id="headlightCone" x1="65%" y1="0%" x2="25%" y2="100%">
          <stop offset="0%" stopColor="#fff8d6" stopOpacity="0.45" />
          <stop offset="45%" stopColor="#fff3b0" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#fff3b0" stopOpacity="0" />
        </linearGradient>
      </defs>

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
        <line x1="25" y1="795" x2="25" y2="735" stroke="#64748b" strokeWidth="3.6" strokeLinecap="round" />
        <line x1="25" y1="735" x2="36" y2="735" stroke="#64748b" strokeWidth="3" strokeLinecap="round" />
        <circle cx="38" cy="735" r="9" fill="#ffe89e" opacity="0.28" />
        <circle cx="38" cy="735" r="4.6" fill="#ffe89e" />

        <line x1="168" y1="694" x2="168" y2="648" stroke="#64748b" strokeWidth="2.9" strokeLinecap="round" />
        <line x1="168" y1="648" x2="177" y2="648" stroke="#64748b" strokeWidth="2.4" strokeLinecap="round" />
        <circle cx="178" cy="648" r="7" fill="#ffe89e" opacity="0.28" />
        <circle cx="178" cy="648" r="3.7" fill="#ffe89e" />

        <line x1="278" y1="617" x2="278" y2="582" stroke="#64748b" strokeWidth="2.2" strokeLinecap="round" />
        <line x1="278" y1="582" x2="285" y2="582" stroke="#64748b" strokeWidth="1.9" strokeLinecap="round" />
        <circle cx="286" cy="582" r="5.2" fill="#ffe89e" opacity="0.26" />
        <circle cx="286" cy="582" r="2.8" fill="#ffe89e" />

        <line x1="362" y1="558" x2="362" y2="532" stroke="#64748b" strokeWidth="1.7" strokeLinecap="round" />
        <line x1="362" y1="532" x2="367" y2="532" stroke="#64748b" strokeWidth="1.4" strokeLinecap="round" />
        <circle cx="368" cy="532" r="2.2" fill="#ffe89e" />

        <line x1="425" y1="514" x2="425" y2="496" stroke="#64748b" strokeWidth="1.2" strokeLinecap="round" />
        <line x1="425" y1="496" x2="429" y2="496" stroke="#64748b" strokeWidth="1.1" strokeLinecap="round" />
        <circle cx="430" cy="496" r="1.6" fill="#ffe89e" />

        <line x1="215" y1="795" x2="215" y2="733" stroke="#64748b" strokeWidth="3.6" strokeLinecap="round" />
        <line x1="205" y1="733" x2="225" y2="733" stroke="#64748b" strokeWidth="2.8" strokeLinecap="round" />
        <circle cx="204" cy="733" r="8" fill="#ffe89e" opacity="0.26" />
        <circle cx="204" cy="733" r="4.2" fill="#ffe89e" />
        <circle cx="226" cy="733" r="8" fill="#ffe89e" opacity="0.26" />
        <circle cx="226" cy="733" r="4.2" fill="#ffe89e" />

        <line x1="305" y1="694" x2="305" y2="646" stroke="#64748b" strokeWidth="2.9" strokeLinecap="round" />
        <line x1="297" y1="646" x2="313" y2="646" stroke="#64748b" strokeWidth="2.3" strokeLinecap="round" />
        <circle cx="296" cy="646" r="6.2" fill="#ffe89e" opacity="0.26" />
        <circle cx="296" cy="646" r="3.4" fill="#ffe89e" />
        <circle cx="314" cy="646" r="6.2" fill="#ffe89e" opacity="0.26" />
        <circle cx="314" cy="646" r="3.4" fill="#ffe89e" />

        <line x1="373" y1="617" x2="373" y2="581" stroke="#64748b" strokeWidth="2.2" strokeLinecap="round" />
        <line x1="367" y1="581" x2="379" y2="581" stroke="#64748b" strokeWidth="1.8" strokeLinecap="round" />
        <circle cx="366" cy="581" r="4.8" fill="#ffe89e" opacity="0.24" />
        <circle cx="366" cy="581" r="2.6" fill="#ffe89e" />
        <circle cx="380" cy="581" r="4.8" fill="#ffe89e" opacity="0.24" />
        <circle cx="380" cy="581" r="2.6" fill="#ffe89e" />

        <line x1="425" y1="558" x2="425" y2="531" stroke="#64748b" strokeWidth="1.7" strokeLinecap="round" />
        <line x1="421" y1="531" x2="429" y2="531" stroke="#64748b" strokeWidth="1.4" strokeLinecap="round" />
        <circle cx="420" cy="531" r="2" fill="#ffe89e" />
        <circle cx="430" cy="531" r="2" fill="#ffe89e" />

        <line x1="464" y1="514" x2="464" y2="496" stroke="#64748b" strokeWidth="1.2" strokeLinecap="round" />
        <line x1="461" y1="496" x2="467" y2="496" stroke="#64748b" strokeWidth="1" strokeLinecap="round" />
        <circle cx="460" cy="496" r="1.5" fill="#ffe89e" />
        <circle cx="468" cy="496" r="1.5" fill="#ffe89e" />

        <line x1="406" y1="795" x2="406" y2="735" stroke="#64748b" strokeWidth="3.6" strokeLinecap="round" />
        <line x1="406" y1="735" x2="395" y2="735" stroke="#64748b" strokeWidth="3" strokeLinecap="round" />
        <circle cx="393" cy="735" r="9" fill="#ffe89e" opacity="0.28" />
        <circle cx="393" cy="735" r="4.6" fill="#ffe89e" />

        <line x1="442" y1="694" x2="442" y2="648" stroke="#64748b" strokeWidth="2.9" strokeLinecap="round" />
        <line x1="442" y1="648" x2="433" y2="648" stroke="#64748b" strokeWidth="2.4" strokeLinecap="round" />
        <circle cx="432" cy="648" r="7" fill="#ffe89e" opacity="0.28" />
        <circle cx="432" cy="648" r="3.7" fill="#ffe89e" />

        <line x1="469" y1="617" x2="469" y2="582" stroke="#64748b" strokeWidth="2.2" strokeLinecap="round" />
        <line x1="469" y1="582" x2="462" y2="582" stroke="#64748b" strokeWidth="1.9" strokeLinecap="round" />
        <circle cx="461" cy="582" r="5.2" fill="#ffe89e" opacity="0.26" />
        <circle cx="461" cy="582" r="2.8" fill="#ffe89e" />

        <line x1="490" y1="558" x2="490" y2="532" stroke="#64748b" strokeWidth="1.7" strokeLinecap="round" />
        <line x1="490" y1="532" x2="485" y2="532" stroke="#64748b" strokeWidth="1.4" strokeLinecap="round" />
        <circle cx="484" cy="532" r="2.2" fill="#ffe89e" />

        <line x1="505" y1="514" x2="505" y2="496" stroke="#64748b" strokeWidth="1.2" strokeLinecap="round" />
        <line x1="505" y1="496" x2="501" y2="496" stroke="#64748b" strokeWidth="1.1" strokeLinecap="round" />
        <circle cx="500" cy="496" r="1.6" fill="#ffe89e" />
      </g>

      {/* Попутная полоса 1 */}
      {[0, 1].map((idx) => (
        <React.Fragment key={`l1_${idx}`}>
          <g ref={(el) => { carRefs.current[`lane1_${idx}`] = el; }} style={{ opacity: 0, willChange: 'transform, opacity' }}>
            <rect x="-13" y="-9" width="26" height="12" rx="3" fill="#1e293b" />
            <polygon points="-7.5,-15 7.5,-15 11,-8.5 -11,-8.5" fill="#7dd3fc" opacity="0.88" />
            <line x1="-5.5" y1="-13" x2="5.5" y2="-13" stroke="#e0f2fe" strokeWidth="1.2" opacity="0.9" strokeLinecap="round" />
            <circle cx="-8.5" cy="-2.5" r="4.8" fill="#ff2a4b" opacity="0.35" />
            <circle cx="-8.5" cy="-2.5" r="2.6" fill="#ff2a4b" />
            <circle cx="8.5" cy="-2.5" r="4.8" fill="#ff2a4b" opacity="0.35" />
            <circle cx="8.5" cy="-2.5" r="2.6" fill="#ff2a4b" />
          </g>
          <g ref={(el) => { truckRefs.current[`lane1_${idx}`] = el; }} style={{ opacity: 0, willChange: 'transform, opacity' }}>
            <rect x="-15" y="-32" width="30" height="35" rx="3" fill="#1e293b" stroke="#334155" strokeWidth="1" />
            <rect x="-12" y="-28" width="24" height="22" rx="1.5" fill="#0f172a" />
            <circle cx="-11" cy="-29.5" r="1.5" fill="#ff2a4b" />
            <circle cx="0" cy="-29.5" r="1.5" fill="#ff2a4b" />
            <circle cx="11" cy="-29.5" r="1.5" fill="#ff2a4b" />
            <circle cx="-10.5" cy="-2.5" r="5" fill="#ff2a4b" opacity="0.38" />
            <circle cx="-10.5" cy="-2.5" r="2.7" fill="#ff2a4b" />
            <circle cx="10.5" cy="-2.5" r="5" fill="#ff2a4b" opacity="0.38" />
            <circle cx="10.5" cy="-2.5" r="2.7" fill="#ff2a4b" />
          </g>
        </React.Fragment>
      ))}

      {/* Попутная полоса 2 */}
      {[0, 1].map((idx) => (
        <React.Fragment key={`l2_${idx}`}>
          <g ref={(el) => { carRefs.current[`lane2_${idx}`] = el; }} style={{ opacity: 0, willChange: 'transform, opacity' }}>
            <rect x="-13" y="-9" width="26" height="12" rx="3" fill="#1e293b" />
            <polygon points="-7.5,-15 7.5,-15 11,-8.5 -11,-8.5" fill="#bae6fd" opacity="0.9" />
            <line x1="-5.5" y1="-13" x2="5.5" y2="-13" stroke="#ffffff" strokeWidth="1.2" opacity="0.92" strokeLinecap="round" />
            <circle cx="-8.5" cy="-2.5" r="4.8" fill="#ff2a4b" opacity="0.35" />
            <circle cx="-8.5" cy="-2.5" r="2.6" fill="#ff2a4b" />
            <circle cx="8.5" cy="-2.5" r="4.8" fill="#ff2a4b" opacity="0.35" />
            <circle cx="8.5" cy="-2.5" r="2.6" fill="#ff2a4b" />
          </g>
          <g ref={(el) => { truckRefs.current[`lane2_${idx}`] = el; }} style={{ opacity: 0, willChange: 'transform, opacity' }}>
            <rect x="-15" y="-32" width="30" height="35" rx="3" fill="#0f172a" stroke="#475569" strokeWidth="1" />
            <rect x="-12" y="-28" width="24" height="22" rx="1.5" fill="#1e293b" />
            <circle cx="-11" cy="-29.5" r="1.5" fill="#ff2a4b" />
            <circle cx="0" cy="-29.5" r="1.5" fill="#ff2a4b" />
            <circle cx="11" cy="-29.5" r="1.5" fill="#ff2a4b" />
            <circle cx="-10.5" cy="-2.5" r="5" fill="#ff2a4b" opacity="0.38" />
            <circle cx="-10.5" cy="-2.5" r="2.7" fill="#ff2a4b" />
            <circle cx="10.5" cy="-2.5" r="5" fill="#ff2a4b" opacity="0.38" />
            <circle cx="10.5" cy="-2.5" r="2.7" fill="#ff2a4b" />
          </g>
        </React.Fragment>
      ))}

      {/* Встречная полоса 3 */}
      {[0, 1].map((idx) => (
        <React.Fragment key={`l3_${idx}`}>
          <g ref={(el) => { carRefs.current[`lane3_${idx}`] = el; }} style={{ opacity: 0, willChange: 'transform, opacity' }}>
            <polygon points="-10,-1 -7,-1 -35,34 -12,34" fill="url(#headlightCone)" />
            <polygon points="7,-1 10,-1 -10,34 13,34" fill="url(#headlightCone)" />
            <rect x="-13" y="-9" width="26" height="12" rx="3" fill="#1e293b" />
            <polygon points="-7.5,-15 7.5,-15 11,-8.5 -11,-8.5" fill="#bae6fd" opacity="0.9" />
            <line x1="-5.5" y1="-13" x2="5.5" y2="-13" stroke="#ffffff" strokeWidth="1.2" opacity="0.92" strokeLinecap="round" />
            <circle cx="-8.5" cy="-2.5" r="5" fill="#ffffff" opacity="0.38" />
            <circle cx="-8.5" cy="-2.5" r="2.8" fill="#ffffff" />
            <circle cx="8.5" cy="-2.5" r="5" fill="#ffffff" opacity="0.38" />
            <circle cx="8.5" cy="-2.5" r="2.8" fill="#ffffff" />
          </g>
          <g ref={(el) => { truckRefs.current[`lane3_${idx}`] = el; }} style={{ opacity: 0, willChange: 'transform, opacity' }}>
            <polygon points="-11.5,-1 -8.5,-1 -40,40 -14,40" fill="url(#headlightCone)" />
            <polygon points="8.5,-1 11.5,-1 -12,40 14,40" fill="url(#headlightCone)" />
            <rect x="-15" y="-32" width="30" height="35" rx="3" fill="#0f172a" stroke="#334155" strokeWidth="1" />
            <rect x="-11.5" y="-23" width="23" height="9" rx="1.5" fill="#93c5fd" opacity="0.9" />
            <line x1="-9" y1="-20.5" x2="9" y2="-20.5" stroke="#eff6ff" strokeWidth="1.3" strokeLinecap="round" />
            <circle cx="-10" cy="-29.5" r="1.5" fill="#ffbe0b" />
            <circle cx="0" cy="-29.5" r="1.5" fill="#ffbe0b" />
            <circle cx="10" cy="-29.5" r="1.5" fill="#ffbe0b" />
            <circle cx="-10" cy="-2.5" r="5.5" fill="#fff9d6" opacity="0.4" />
            <circle cx="-10" cy="-2.5" r="3" fill="#fff9d6" />
            <circle cx="10" cy="-2.5" r="5.5" fill="#fff9d6" opacity="0.4" />
            <circle cx="10" cy="-2.5" r="3" fill="#fff9d6" />
          </g>
        </React.Fragment>
      ))}

      {/* Встречная полоса 4 */}
      {[0, 1].map((idx) => (
        <React.Fragment key={`l4_${idx}`}>
          <g ref={(el) => { carRefs.current[`lane4_${idx}`] = el; }} style={{ opacity: 0, willChange: 'transform, opacity' }}>
            <polygon points="-10,-1 -7,-1 -35,34 -12,34" fill="url(#headlightCone)" />
            <polygon points="7,-1 10,-1 -10,34 13,34" fill="url(#headlightCone)" />
            <rect x="-13" y="-9" width="26" height="12" rx="3" fill="#1e293b" />
            <polygon points="-7.5,-15 7.5,-15 11,-8.5 -11,-8.5" fill="#7dd3fc" opacity="0.88" />
            <line x1="-5.5" y1="-13" x2="5.5" y2="-13" stroke="#e0f2fe" strokeWidth="1.2" opacity="0.9" strokeLinecap="round" />
            <circle cx="-8.5" cy="-2.5" r="5" fill="#ffffff" opacity="0.38" />
            <circle cx="-8.5" cy="-2.5" r="2.8" fill="#ffffff" />
            <circle cx="8.5" cy="-2.5" r="5" fill="#ffffff" opacity="0.38" />
            <circle cx="8.5" cy="-2.5" r="2.8" fill="#ffffff" />
          </g>
          <g ref={(el) => { truckRefs.current[`lane4_${idx}`] = el; }} style={{ opacity: 0, willChange: 'transform, opacity' }}>
            <polygon points="-11.5,-1 -8.5,-1 -40,40 -14,40" fill="url(#headlightCone)" />
            <polygon points="8.5,-1 11.5,-1 -12,40 14,40" fill="url(#headlightCone)" />
            <rect x="-15" y="-32" width="30" height="35" rx="3" fill="#1e293b" stroke="#475569" strokeWidth="1" />
            <rect x="-11.5" y="-23" width="23" height="9" rx="1.5" fill="#bae6fd" opacity="0.92" />
            <line x1="-9" y1="-20.5" x2="9" y2="-20.5" stroke="#ffffff" strokeWidth="1.3" strokeLinecap="round" />
            <circle cx="-10" cy="-29.5" r="1.5" fill="#ffbe0b" />
            <circle cx="0" cy="-29.5" r="1.5" fill="#ffbe0b" />
            <circle cx="10" cy="-29.5" r="1.5" fill="#ffbe0b" />
            <circle cx="-10" cy="-2.5" r="5.5" fill="#ffffff" opacity="0.4" />
            <circle cx="-10" cy="-2.5" r="3" fill="#ffffff" />
            <circle cx="10" cy="-2.5" r="5.5" fill="#ffffff" opacity="0.4" />
            <circle cx="10" cy="-2.5" r="3" fill="#ffffff" />
          </g>
        </React.Fragment>
      ))}
    </g>
  );
}
