import React, { useEffect, useMemo, useRef } from 'react';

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
  minDurHeavy: number;
  maxDurHeavy: number;
  truckChance: number;
  busChance: number;
}

type VehicleKind = 'car' | 'truck' | 'bus';

const DARK_BODY = '#131c2e';
const LIGHT_BODY = '#3b4963';
const SLOTS_PER_LANE = 3;

const LANES: LaneSpec[] = [
  {
    id: 'lane1',
    dir: 'away',
    startX: -120.0,
    startY: 948,
    startScale: 1.56,
    endX: 483.9,
    endY: 476,
    endScale: 0.11,
    minDurCar: 12.2,
    maxDurCar: 15.0,
    minDurHeavy: 15.6,
    maxDurHeavy: 18.8,
    truckChance: 0.2,
    busChance: 0.2,
  },
  {
    id: 'lane2',
    dir: 'away',
    startX: 10.0,
    startY: 948,
    startScale: 1.56,
    endX: 493.0,
    endY: 476,
    endScale: 0.11,
    minDurCar: 11.4,
    maxDurCar: 14.2,
    minDurHeavy: 14.8,
    maxDurHeavy: 18.0,
    truckChance: 0.09,
    busChance: 0,
  },
  {
    id: 'lane3',
    dir: 'toward',
    startX: 503.5,
    startY: 476,
    startScale: 0.11,
    endX: 147.0,
    endY: 948,
    endScale: 1.56,
    minDurCar: 11.4,
    maxDurCar: 14.2,
    minDurHeavy: 14.8,
    maxDurHeavy: 18.0,
    truckChance: 0.09,
    busChance: 0,
  },
  {
    id: 'lane4',
    dir: 'toward',
    startX: 512.5,
    startY: 476,
    startScale: 0.11,
    endX: 278.0,
    endY: 948,
    endScale: 1.56,
    minDurCar: 12.2,
    maxDurCar: 15.0,
    minDurHeavy: 15.6,
    maxDurHeavy: 18.8,
    truckChance: 0.2,
    busChance: 0.2,
  },
];

interface VehicleState {
  kind: VehicleKind;
  isLight: boolean;
  active: boolean;
  startTime: number;
  duration: number;
  nextLaunchTime: number;
}

interface DashPoly {
  points: string;
  opacity: number;
}

interface StayCable {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  width: number;
  opacity: number;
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

function pickVehicleKind(lane: LaneSpec, allowHeavy: boolean): VehicleKind {
  if (!allowHeavy) return 'car';
  const r = Math.random();
  if (r < lane.busChance) return 'bus';
  if (r < lane.busChance + lane.truckChance) return 'truck';
  return 'car';
}

function buildPerspectiveDashes(
  xNear: number,
  yNear: number,
  xFar: number,
  yFar: number
): DashPoly[] {
  const result: DashPoly[] = [];
  const stepCycle = 0.044;
  const dashRatio = 0.46;

  for (let u0 = 0.012; u0 < 0.96; u0 += stepCycle) {
    const u1 = Math.min(0.97, u0 + stepCycle * dashRatio);
    const p0 = easeProgress(u0, 'away');
    const p1 = easeProgress(u1, 'away');

    const cx0 = xNear + (xFar - xNear) * p0;
    const cy0 = yNear + (yFar - yNear) * p0;
    const cx1 = xNear + (xFar - xNear) * p1;
    const cy1 = yNear + (yFar - yNear) * p1;

    const w0 = 3.2 * (1 - p0) + 0.35 * p0;
    const w1 = 3.2 * (1 - p1) + 0.35 * p1;

    const fade = u0 > 0.78 ? Math.max(0.12, 1 - (u0 - 0.78) / 0.2) : 1;
    const opacity = Number((0.72 * fade).toFixed(3));

    const pts = [
      `${(cx0 - w0).toFixed(2)},${cy0.toFixed(2)}`,
      `${(cx0 + w0).toFixed(2)},${cy0.toFixed(2)}`,
      `${(cx1 + w1).toFixed(2)},${cy1.toFixed(2)}`,
      `${(cx1 - w1).toFixed(2)},${cy1.toFixed(2)}`,
    ].join(' ');

    result.push({ points: pts, opacity });
  }

  return result;
}

function leftDeckEdgeX(y: number): number {
  return -314 + (480 - -314) * ((y - 1020) / (474 - 1020));
}

function rightDeckEdgeX(y: number): number {
  return 353 + (521 - 353) * ((y - 1020) / (474 - 1020));
}

function buildTowerCables(
  apexLeftX: number,
  apexRightX: number,
  apexTopY: number,
  apexBotY: number,
  targetYs: number[],
  width: number,
  baseOpacity: number
): StayCable[] {
  const cables: StayCable[] = [];
  const count = targetYs.length;
  for (let i = 0; i < count; i++) {
    const t = count > 1 ? i / (count - 1) : 0;
    const ay = apexTopY + (apexBotY - apexTopY) * t;
    const ty = targetYs[i];
    cables.push({
      x1: Number(apexLeftX.toFixed(1)),
      y1: Number(ay.toFixed(1)),
      x2: Number(leftDeckEdgeX(ty).toFixed(1)),
      y2: Number(ty.toFixed(1)),
      width,
      opacity: baseOpacity,
    });
    cables.push({
      x1: Number(apexRightX.toFixed(1)),
      y1: Number(ay.toFixed(1)),
      x2: Number(rightDeckEdgeX(ty).toFixed(1)),
      y2: Number(ty.toFixed(1)),
      width,
      opacity: baseOpacity,
    });
  }
  return cables;
}

export function CatBridgeLayer() {
  const carDarkRefs = useRef<Record<string, SVGGElement | null>>({});
  const carLightRefs = useRef<Record<string, SVGGElement | null>>({});
  const truckDarkRefs = useRef<Record<string, SVGGElement | null>>({});
  const truckLightRefs = useRef<Record<string, SVGGElement | null>>({});
  const busDarkRefs = useRef<Record<string, SVGGElement | null>>({});
  const busLightRefs = useRef<Record<string, SVGGElement | null>>({});

  const laneMarkings = useMemo(() => {
    const leftDashes = buildPerspectiveDashes(-138, 1020, 491, 474);
    const rightDashes = buildPerspectiveDashes(173, 1020, 509, 474);
    return [...leftDashes, ...rightDashes];
  }, []);

  const nearBackCables = useMemo(
    () => buildTowerCables(258, 304, 345, 392, [656, 634, 613, 593, 574, 556], 1.45, 0.56),
    []
  );

  const nearFrontCables = useMemo(
    () => buildTowerCables(258, 304, 345, 392, [865, 832, 800, 770, 742, 715], 1.65, 0.68),
    []
  );

  const farCables = useMemo(
    () => [
      ...buildTowerCables(436, 456, 412, 434, [524, 515, 507, 499], 0.9, 0.42),
      ...buildTowerCables(436, 456, 412, 434, [574, 563, 553, 543], 1.0, 0.48),
    ],
    []
  );

  useEffect(() => {
    let rafId = 0;
    const now0 = performance.now() / 1000;

    const states: Record<string, VehicleState[]> = {};
    for (const lane of LANES) {
      const slot0Kind = pickVehicleKind(lane, true);
      const slot0Dur =
        slot0Kind === 'car'
          ? randBetween(lane.minDurCar, lane.maxDurCar)
          : randBetween(lane.minDurHeavy, lane.maxDurHeavy);
      const slot0Start = now0 - slot0Dur * randBetween(0.62, 0.78);

      const slot1Kind = pickVehicleKind(lane, slot0Kind === 'car');
      const slot1Min = slot1Kind === 'car' ? lane.minDurCar : lane.minDurHeavy;
      const slot1Max = slot1Kind === 'car' ? lane.maxDurCar : lane.maxDurHeavy;
      const slot1Dur = randBetween(slot1Min, slot1Max);
      const slot1Start = now0 - slot1Dur * randBetween(0.22, 0.38);

      const slot2Kind = pickVehicleKind(lane, slot1Kind === 'car');
      const slot2Min = slot2Kind === 'car' ? lane.minDurCar : lane.minDurHeavy;
      const slot2Max = slot2Kind === 'car' ? lane.maxDurCar : lane.maxDurHeavy;
      const slot2Dur = randBetween(slot2Min, slot2Max);
      const slot2Start = now0 + randBetween(0.2, 1.4);

      states[lane.id] = [
        {
          kind: slot0Kind,
          isLight: Math.random() < 0.45,
          active: true,
          startTime: slot0Start,
          duration: slot0Dur,
          nextLaunchTime: 0,
        },
        {
          kind: slot1Kind,
          isLight: Math.random() < 0.45,
          active: true,
          startTime: slot1Start,
          duration: slot1Dur,
          nextLaunchTime: 0,
        },
        {
          kind: slot2Kind,
          isLight: Math.random() < 0.45,
          active: false,
          startTime: slot2Start,
          duration: slot2Dur,
          nextLaunchTime: slot2Start,
        },
      ];
    }

    const hideAllForSlot = (key: string) => {
      const a = carDarkRefs.current[key];
      const b = carLightRefs.current[key];
      const c = truckDarkRefs.current[key];
      const d = truckLightRefs.current[key];
      const e = busDarkRefs.current[key];
      const f = busLightRefs.current[key];
      if (a) a.style.opacity = '0';
      if (b) b.style.opacity = '0';
      if (c) c.style.opacity = '0';
      if (d) d.style.opacity = '0';
      if (e) e.style.opacity = '0';
      if (f) f.style.opacity = '0';
    };

    const getActiveEl = (key: string, v: VehicleState) => {
      if (v.kind === 'bus') {
        return v.isLight ? busLightRefs.current[key] : busDarkRefs.current[key];
      }
      if (v.kind === 'truck') {
        return v.isLight ? truckLightRefs.current[key] : truckDarkRefs.current[key];
      }
      return v.isLight ? carLightRefs.current[key] : carDarkRefs.current[key];
    };

    const updateVehicle = (lane: LaneSpec, v: VehicleState, idx: number, t: number) => {
      const key = `${lane.id}_${idx}`;

      if (!v.active) {
        hideAllForSlot(key);
        if (t < v.nextLaunchTime) return;

        const others = states[lane.id].filter((_, i) => i !== idx && _.active);
        const minHeadway = 1.05;

        for (const o of others) {
          if (t - o.startTime < minHeadway) {
            v.nextLaunchTime = o.startTime + minHeadway;
            return;
          }
        }

        let latestLead: VehicleState | null = null;
        for (const o of others) {
          if (!latestLead || o.startTime > latestLead.startTime) {
            latestLead = o;
          }
        }

        const allowHeavy = !latestLead || latestLead.kind === 'car';
        const nextKind = pickVehicleKind(lane, allowHeavy);
        const minD = nextKind === 'car' ? lane.minDurCar : lane.minDurHeavy;
        const maxD = nextKind === 'car' ? lane.maxDurCar : lane.maxDurHeavy;
        let dur = randBetween(minD, maxD);

        for (const o of others) {
          const otherEnd = o.startTime + o.duration;
          const minAllowedDur = otherEnd + minHeadway - t;
          if (minAllowedDur > maxD) {
            v.nextLaunchTime = otherEnd + minHeadway - maxD;
            return;
          }
          if (dur < minAllowedDur) {
            dur = randBetween(Math.max(minD, minAllowedDur), maxD);
          }
        }

        v.kind = nextKind;
        v.isLight = Math.random() < 0.45;
        v.active = true;
        v.startTime = t;
        v.duration = dur;
      }

      const rawU = (t - v.startTime) / v.duration;
      if (rawU >= 1) {
        v.active = false;
        v.nextLaunchTime = t + randBetween(0.1, 0.75);
        hideAllForSlot(key);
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

      hideAllForSlot(key);
      const activeEl = getActiveEl(key, v);
      if (activeEl) {
        activeEl.style.opacity = alpha.toFixed(3);
        activeEl.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) scale(${scale.toFixed(4)})`;
      }
    };

    const tick = (nowMs: number) => {
      const t = nowMs / 1000;
      for (const lane of LANES) {
        const list = states[lane.id];
        for (let i = 0; i < SLOTS_PER_LANE; i++) {
          updateVehicle(lane, list[i], i, t);
        }
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  const awayLanes = ['lane1', 'lane2'] as const;
  const towardLanes = ['lane3', 'lane4'] as const;
  const slotIndices = [0, 1, 2] as const;

  return (
    <g id="bridge">
      <defs>
        <linearGradient id="headlightCone" x1="65%" y1="0%" x2="25%" y2="100%">
          <stop offset="0%" stopColor="#fff8d6" stopOpacity="0.45" />
          <stop offset="45%" stopColor="#fff3b0" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#fff3b0" stopOpacity="0" />
        </linearGradient>

        <linearGradient id="pylonBodyGrad" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#1b2744" />
          <stop offset="55%" stopColor="#121b33" />
          <stop offset="100%" stopColor="#090e1c" />
        </linearGradient>

        <linearGradient id="pylonPierGrad" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#162038" />
          <stop offset="65%" stopColor="#0d1426" />
          <stop offset="100%" stopColor="#070b17" />
        </linearGradient>
      </defs>

      {/* Опоры (быки) дальнего пилона, уходящие в реку */}
      <g id="bridge-far-piers">
        <polygon points="363,562 378,562 380,628 361,628" fill="url(#pylonPierGrad)" />
        <line x1="364" y1="562" x2="362" y2="628" stroke="#475c8a" strokeWidth="1.2" opacity="0.6" />
        <ellipse cx="370.5" cy="628" rx="14" ry="2.6" fill="#7dd3fc" opacity="0.22" />

        <polygon points="481,562 496,562 498,628 479,628" fill="url(#pylonPierGrad)" />
        <line x1="482" y1="562" x2="480" y2="628" stroke="#475c8a" strokeWidth="1.2" opacity="0.6" />
        <ellipse cx="488.5" cy="628" rx="14" ry="2.6" fill="#7dd3fc" opacity="0.22" />
      </g>

      {/* Опоры (быки) ближнего пилона, уходящие в реку */}
      <g id="bridge-near-piers">
        <polygon points="103,760 133,760 137,882 99,882" fill="url(#pylonPierGrad)" />
        <polygon points="133,760 144,756 148,876 137,882" fill="#070b14" />
        <line x1="104" y1="760" x2="100" y2="882" stroke="#5c74ab" strokeWidth="1.8" opacity="0.72" />
        <ellipse cx="122" cy="882" rx="28" ry="4.5" fill="#7dd3fc" opacity="0.26" />

        <polygon points="415,760 445,760 449,882 411,882" fill="url(#pylonPierGrad)" />
        <polygon points="445,760 456,756 460,876 449,882" fill="#070b14" />
        <line x1="416" y1="760" x2="412" y2="882" stroke="#5c74ab" strokeWidth="1.8" opacity="0.72" />
        <ellipse cx="434" cy="882" rx="28" ry="4.5" fill="#7dd3fc" opacity="0.26" />
      </g>

      {/* Промежуточные опорные колонны под полотном */}
      <polygon points="248,668 268,668 271,752 245,752" fill="#0b1121" />
      <polygon points="442,668 462,668 465,752 439,752" fill="#080d1a" />
      <polygon points="412,535 424,535 426,576 410,576" fill="#0b1121" />
      <polygon points="496,535 508,535 510,576 494,576" fill="#080d1a" />

      {/* Дальний пилон (за полотном моста) */}
      <g id="bridge-far-pylon">
        <polygon points="363,562 375,562 440,404 432,404" fill="url(#pylonBodyGrad)" />
        <line x1="363" y1="562" x2="432" y2="404" stroke="#6882bd" strokeWidth="1.3" opacity="0.7" />
        <polygon points="495,562 483,562 452,404 460,404" fill="url(#pylonBodyGrad)" />
        <line x1="483" y1="562" x2="452" y2="404" stroke="#6882bd" strokeWidth="1.2" opacity="0.62" />
        <rect x="432" y="399" width="28" height="11" rx="2" fill="#18233d" stroke="#5c74ab" strokeWidth="1" />
        <polygon points="415,442 467,442 469,450 413,450" fill="#141e36" />
        <line x1="415" y1="442" x2="467" y2="442" stroke="#6882bd" strokeWidth="1.1" opacity="0.65" />
        <line x1="438" y1="399" x2="438" y2="387" stroke="#6882bd" strokeWidth="1.4" strokeLinecap="round" />
        <line x1="454" y1="399" x2="454" y2="387" stroke="#6882bd" strokeWidth="1.4" strokeLinecap="round" />
        <circle cx="438" cy="386" r="3.4" fill="#ff3b5c" opacity="0.35" className="nc-blink-a" />
        <circle cx="438" cy="386" r="1.8" fill="#ff3b5c" className="nc-blink-a" />
        <circle cx="454" cy="386" r="3.4" fill="#ff3b5c" opacity="0.35" className="nc-blink-a" />
        <circle cx="454" cy="386" r="1.8" fill="#ff3b5c" className="nc-blink-a" />
      </g>

      {/* Ванты дальнего пилона */}
      <g id="bridge-far-cables">
        {farCables.map((c, idx) => (
          <line
            key={idx}
            x1={c.x1}
            y1={c.y1}
            x2={c.x2}
            y2={c.y2}
            stroke="#93c5fd"
            strokeWidth={c.width}
            opacity={c.opacity}
            strokeLinecap="round"
          />
        ))}
      </g>

      {/* Задний веер вант ближнего пилона (уходит к дальнему пролёту за спиной пилона) */}
      <g id="bridge-near-back-cables">
        {nearBackCables.map((c, idx) => (
          <line
            key={idx}
            x1={c.x1}
            y1={c.y1}
            x2={c.x2}
            y2={c.y2}
            stroke="#bae6fd"
            strokeWidth={c.width}
            opacity={c.opacity}
            strokeLinecap="round"
          />
        ))}
      </g>

      {/* Дорожное полотно моста */}
      <polygon points="-316,1020 480,474 522,474 373,1020" fill="#0c1222" />
      <polygon points="-300,1020 482,474 520,474 351,1020" fill="url(#bridgeRoad)" />

      {/* Отбойники */}
      <polygon points="-314,1020 -278,1020 484,474 480,474" fill="#3a4a73" />
      <polygon points="323,1020 353,1020 521,474 517,474" fill="#2d3b5e" />

      {/* Центральная двойная сплошная */}
      <polygon points="8,1020 22,1020 501,474 499,474" fill="#f4a261" opacity="0.9" />

      {/* Прерывистая разметка полос */}
      <g id="bridge-lane-markings">
        {laneMarkings.map((dash, idx) => (
          <polygon
            key={idx}
            points={dash.points}
            fill="#cbd5e1"
            opacity={dash.opacity}
          />
        ))}
      </g>

      {/* Фонари вдоль моста */}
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

      {/* Попутные полосы 1 и 2 */}
      {awayLanes.map((laneId) =>
        slotIndices.map((idx) => {
          const key = `${laneId}_${idx}`;
          return (
            <React.Fragment key={key}>
              <g ref={(el) => { carDarkRefs.current[key] = el; }} style={{ opacity: 0, willChange: 'transform, opacity' }}>
                <rect x="-13" y="-9" width="26" height="12" rx="3" fill={DARK_BODY} />
                <polygon points="-7.5,-15 7.5,-15 11,-8.5 -11,-8.5" fill="#7dd3fc" opacity="0.88" />
                <line x1="-5.5" y1="-13" x2="5.5" y2="-13" stroke="#e0f2fe" strokeWidth="1.2" opacity="0.9" strokeLinecap="round" />
                <circle cx="-8.5" cy="-2.5" r="4.8" fill="#ff2a4b" opacity="0.35" />
                <circle cx="-8.5" cy="-2.5" r="2.6" fill="#ff2a4b" />
                <circle cx="8.5" cy="-2.5" r="4.8" fill="#ff2a4b" opacity="0.35" />
                <circle cx="8.5" cy="-2.5" r="2.6" fill="#ff2a4b" />
              </g>

              <g ref={(el) => { carLightRefs.current[key] = el; }} style={{ opacity: 0, willChange: 'transform, opacity' }}>
                <rect x="-13" y="-9" width="26" height="12" rx="3" fill={LIGHT_BODY} />
                <polygon points="-7.5,-15 7.5,-15 11,-8.5 -11,-8.5" fill="#bae6fd" opacity="0.92" />
                <line x1="-5.5" y1="-13" x2="5.5" y2="-13" stroke="#ffffff" strokeWidth="1.2" opacity="0.95" strokeLinecap="round" />
                <circle cx="-8.5" cy="-2.5" r="4.8" fill="#ff2a4b" opacity="0.35" />
                <circle cx="-8.5" cy="-2.5" r="2.6" fill="#ff2a4b" />
                <circle cx="8.5" cy="-2.5" r="4.8" fill="#ff2a4b" opacity="0.35" />
                <circle cx="8.5" cy="-2.5" r="2.6" fill="#ff2a4b" />
              </g>

              <g ref={(el) => { truckDarkRefs.current[key] = el; }} style={{ opacity: 0, willChange: 'transform, opacity' }}>
                <rect x="-15" y="-32" width="30" height="35" rx="3" fill={DARK_BODY} />
                <rect x="-12" y="-28" width="24" height="22" rx="1.5" fill={LIGHT_BODY} />
                <circle cx="-11" cy="-29.5" r="1.5" fill="#ff2a4b" />
                <circle cx="0" cy="-29.5" r="1.5" fill="#ff2a4b" />
                <circle cx="11" cy="-29.5" r="1.5" fill="#ff2a4b" />
                <circle cx="-10.5" cy="-2.5" r="5" fill="#ff2a4b" opacity="0.38" />
                <circle cx="-10.5" cy="-2.5" r="2.7" fill="#ff2a4b" />
                <circle cx="10.5" cy="-2.5" r="5" fill="#ff2a4b" opacity="0.38" />
                <circle cx="10.5" cy="-2.5" r="2.7" fill="#ff2a4b" />
              </g>

              <g ref={(el) => { truckLightRefs.current[key] = el; }} style={{ opacity: 0, willChange: 'transform, opacity' }}>
                <rect x="-15" y="-32" width="30" height="35" rx="3" fill={LIGHT_BODY} />
                <rect x="-12" y="-28" width="24" height="22" rx="1.5" fill={DARK_BODY} />
                <circle cx="-11" cy="-29.5" r="1.5" fill="#ff2a4b" />
                <circle cx="0" cy="-29.5" r="1.5" fill="#ff2a4b" />
                <circle cx="11" cy="-29.5" r="1.5" fill="#ff2a4b" />
                <circle cx="-10.5" cy="-2.5" r="5" fill="#ff2a4b" opacity="0.38" />
                <circle cx="-10.5" cy="-2.5" r="2.7" fill="#ff2a4b" />
                <circle cx="10.5" cy="-2.5" r="5" fill="#ff2a4b" opacity="0.38" />
                <circle cx="10.5" cy="-2.5" r="2.7" fill="#ff2a4b" />
              </g>

              <g ref={(el) => { busDarkRefs.current[key] = el; }} style={{ opacity: 0, willChange: 'transform, opacity' }}>
                <rect x="-15" y="-32" width="30" height="35" rx="3" fill={DARK_BODY} />
                <rect x="-11.5" y="-27" width="23" height="14" rx="2" fill="#7dd3fc" opacity="0.88" />
                <line x1="-8.5" y1="-24.5" x2="8.5" y2="-24.5" stroke="#e0f2fe" strokeWidth="1.3" opacity="0.9" strokeLinecap="round" />
                <circle cx="-11" cy="-29.5" r="1.5" fill="#ff2a4b" />
                <circle cx="0" cy="-29.5" r="1.5" fill="#ff2a4b" />
                <circle cx="11" cy="-29.5" r="1.5" fill="#ff2a4b" />
                <circle cx="-10.5" cy="-2.5" r="5" fill="#ff2a4b" opacity="0.38" />
                <circle cx="-10.5" cy="-2.5" r="2.7" fill="#ff2a4b" />
                <circle cx="10.5" cy="-2.5" r="5" fill="#ff2a4b" opacity="0.38" />
                <circle cx="10.5" cy="-2.5" r="2.7" fill="#ff2a4b" />
              </g>

              <g ref={(el) => { busLightRefs.current[key] = el; }} style={{ opacity: 0, willChange: 'transform, opacity' }}>
                <rect x="-15" y="-32" width="30" height="35" rx="3" fill={LIGHT_BODY} />
                <rect x="-11.5" y="-27" width="23" height="14" rx="2" fill="#bae6fd" opacity="0.92" />
                <line x1="-8.5" y1="-24.5" x2="8.5" y2="-24.5" stroke="#ffffff" strokeWidth="1.3" opacity="0.95" strokeLinecap="round" />
                <circle cx="-11" cy="-29.5" r="1.5" fill="#ff2a4b" />
                <circle cx="0" cy="-29.5" r="1.5" fill="#ff2a4b" />
                <circle cx="11" cy="-29.5" r="1.5" fill="#ff2a4b" />
                <circle cx="-10.5" cy="-2.5" r="5" fill="#ff2a4b" opacity="0.38" />
                <circle cx="-10.5" cy="-2.5" r="2.7" fill="#ff2a4b" />
                <circle cx="10.5" cy="-2.5" r="5" fill="#ff2a4b" opacity="0.38" />
                <circle cx="10.5" cy="-2.5" r="2.7" fill="#ff2a4b" />
              </g>
            </React.Fragment>
          );
        })
      )}

      {/* Встречные полосы 3 и 4 */}
      {towardLanes.map((laneId) =>
        slotIndices.map((idx) => {
          const key = `${laneId}_${idx}`;
          return (
            <React.Fragment key={key}>
              <g ref={(el) => { carDarkRefs.current[key] = el; }} style={{ opacity: 0, willChange: 'transform, opacity' }}>
                <polygon points="-10,-1 -7,-1 -35,34 -12,34" fill="url(#headlightCone)" />
                <polygon points="7,-1 10,-1 -10,34 13,34" fill="url(#headlightCone)" />
                <rect x="-13" y="-9" width="26" height="12" rx="3" fill={DARK_BODY} />
                <polygon points="-7.5,-15 7.5,-15 11,-8.5 -11,-8.5" fill="#7dd3fc" opacity="0.88" />
                <line x1="-5.5" y1="-13" x2="5.5" y2="-13" stroke="#e0f2fe" strokeWidth="1.2" opacity="0.9" strokeLinecap="round" />
                <circle cx="-8.5" cy="-2.5" r="5" fill="#ffffff" opacity="0.38" />
                <circle cx="-8.5" cy="-2.5" r="2.8" fill="#ffffff" />
                <circle cx="8.5" cy="-2.5" r="5" fill="#ffffff" opacity="0.38" />
                <circle cx="8.5" cy="-2.5" r="2.8" fill="#ffffff" />
              </g>

              <g ref={(el) => { carLightRefs.current[key] = el; }} style={{ opacity: 0, willChange: 'transform, opacity' }}>
                <polygon points="-10,-1 -7,-1 -35,34 -12,34" fill="url(#headlightCone)" />
                <polygon points="7,-1 10,-1 -10,34 13,34" fill="url(#headlightCone)" />
                <rect x="-13" y="-9" width="26" height="12" rx="3" fill={LIGHT_BODY} />
                <polygon points="-7.5,-15 7.5,-15 11,-8.5 -11,-8.5" fill="#bae6fd" opacity="0.92" />
                <line x1="-5.5" y1="-13" x2="5.5" y2="-13" stroke="#ffffff" strokeWidth="1.2" opacity="0.95" strokeLinecap="round" />
                <circle cx="-8.5" cy="-2.5" r="5" fill="#ffffff" opacity="0.38" />
                <circle cx="-8.5" cy="-2.5" r="2.8" fill="#ffffff" />
                <circle cx="8.5" cy="-2.5" r="5" fill="#ffffff" opacity="0.38" />
                <circle cx="8.5" cy="-2.5" r="2.8" fill="#ffffff" />
              </g>

              <g ref={(el) => { truckDarkRefs.current[key] = el; }} style={{ opacity: 0, willChange: 'transform, opacity' }}>
                <polygon points="-11.5,-1 -8.5,-1 -40,40 -14,40" fill="url(#headlightCone)" />
                <polygon points="8.5,-1 11.5,-1 -12,40 14,40" fill="url(#headlightCone)" />
                <rect x="-15" y="-32" width="30" height="35" rx="3" fill={DARK_BODY} />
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

              <g ref={(el) => { truckLightRefs.current[key] = el; }} style={{ opacity: 0, willChange: 'transform, opacity' }}>
                <polygon points="-11.5,-1 -8.5,-1 -40,40 -14,40" fill="url(#headlightCone)" />
                <polygon points="8.5,-1 11.5,-1 -12,40 14,40" fill="url(#headlightCone)" />
                <rect x="-15" y="-32" width="30" height="35" rx="3" fill={LIGHT_BODY} />
                <rect x="-11.5" y="-23" width="23" height="9" rx="1.5" fill="#bae6fd" opacity="0.94" />
                <line x1="-9" y1="-20.5" x2="9" y2="-20.5" stroke="#ffffff" strokeWidth="1.3" strokeLinecap="round" />
                <circle cx="-10" cy="-29.5" r="1.5" fill="#ffbe0b" />
                <circle cx="0" cy="-29.5" r="1.5" fill="#ffbe0b" />
                <circle cx="10" cy="-29.5" r="1.5" fill="#ffbe0b" />
                <circle cx="-10" cy="-2.5" r="5.5" fill="#ffffff" opacity="0.4" />
                <circle cx="-10" cy="-2.5" r="3" fill="#ffffff" />
                <circle cx="10" cy="-2.5" r="5.5" fill="#ffffff" opacity="0.4" />
                <circle cx="10" cy="-2.5" r="3" fill="#ffffff" />
              </g>

              <g ref={(el) => { busDarkRefs.current[key] = el; }} style={{ opacity: 0, willChange: 'transform, opacity' }}>
                <polygon points="-11.5,-1 -8.5,-1 -40,40 -14,40" fill="url(#headlightCone)" />
                <polygon points="8.5,-1 11.5,-1 -12,40 14,40" fill="url(#headlightCone)" />
                <rect x="-15" y="-32" width="30" height="35" rx="3" fill={DARK_BODY} />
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

              <g ref={(el) => { busLightRefs.current[key] = el; }} style={{ opacity: 0, willChange: 'transform, opacity' }}>
                <polygon points="-11.5,-1 -8.5,-1 -40,40 -14,40" fill="url(#headlightCone)" />
                <polygon points="8.5,-1 11.5,-1 -12,40 14,40" fill="url(#headlightCone)" />
                <rect x="-15" y="-32" width="30" height="35" rx="3" fill={LIGHT_BODY} />
                <rect x="-11.5" y="-23" width="23" height="9" rx="1.5" fill="#bae6fd" opacity="0.94" />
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
          );
        })
      )}

      {/* Передний веер вант ближнего пилона (идёт от верхушки к ближнему пролёту поверх машин) */}
      <g id="bridge-near-front-cables">
        {nearFrontCables.map((c, idx) => (
          <line
            key={idx}
            x1={c.x1}
            y1={c.y1}
            x2={c.x2}
            y2={c.y2}
            stroke="#bae6fd"
            strokeWidth={c.width}
            opacity={c.opacity}
            strokeLinecap="round"
          />
        ))}
      </g>

      {/* Ближний А-образный пилон поверх полотна и машин */}
      <g id="bridge-near-pylon">
        {/* Левая наклонная стойка пилона */}
        <polygon points="103,760 128,760 264,335 248,335" fill="url(#pylonBodyGrad)" />
        <polygon points="128,760 136,757 270,335 264,335" fill="#080c17" />
        <line x1="103" y1="760" x2="248" y2="335" stroke="#7aa2f7" strokeWidth="2.1" opacity="0.78" />
        <line x1="128" y1="760" x2="264" y2="335" stroke="#4f6aa3" strokeWidth="1.2" opacity="0.55" />

        {/* Правая наклонная стойка пилона */}
        <polygon points="445,760 420,760 298,335 314,335" fill="url(#pylonBodyGrad)" />
        <polygon points="445,760 453,757 320,335 314,335" fill="#080c17" />
        <line x1="420" y1="760" x2="298" y2="335" stroke="#7aa2f7" strokeWidth="1.9" opacity="0.72" />

        {/* Верхняя портальная перемычка и оголовки анкеровки вант */}
        <polygon points="248,325 314,325 320,342 242,342" fill="#182442" stroke="#6c8cd1" strokeWidth="1.3" />
        <rect x="252" y="342" width="12" height="52" rx="2" fill="#131c33" stroke="#5a76b5" strokeWidth="1.1" />
        <rect x="298" y="342" width="12" height="52" rx="2" fill="#131c33" stroke="#5a76b5" strokeWidth="1.1" />

        {/* Средняя поперечная балка (ригель) портала */}
        <polygon points="205,455 349,455 354,471 200,471" fill="#16213d" />
        <line x1="205" y1="455" x2="349" y2="455" stroke="#7aa2f7" strokeWidth="1.6" opacity="0.75" />
        <line x1="200" y1="471" x2="354" y2="471" stroke="#080c17" strokeWidth="2" />

        {/* Шпили и авиационные сигнальные огни на вершине ближнего пилона */}
        <line x1="258" y1="325" x2="258" y2="302" stroke="#7aa2f7" strokeWidth="2.2" strokeLinecap="round" />
        <line x1="304" y1="325" x2="304" y2="302" stroke="#7aa2f7" strokeWidth="2.2" strokeLinecap="round" />
        <circle cx="258" cy="300" r="5.5" fill="#ff3b5c" opacity="0.38" className="nc-blink-b" />
        <circle cx="258" cy="300" r="2.8" fill="#ff3b5c" className="nc-blink-b" />
        <circle cx="304" cy="300" r="5.5" fill="#ff3b5c" opacity="0.38" className="nc-blink-b" />
        <circle cx="304" cy="300" r="2.8" fill="#ff3b5c" className="nc-blink-b" />
      </g>
    </g>
  );
}
