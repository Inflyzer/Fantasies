import React, { useEffect, useMemo, useRef } from 'react';
import { BridgeGoldenGateStructure } from './Bridgelights';
import { BridgeTrafficLayer } from './Bridgetraffic';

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

function easeProgress(u: number, dir: 'away' | 'toward'): number {
  const c = Math.max(0, Math.min(1, u));
  return dir === 'away' ? 1 - Math.pow(1 - c, 2.35) : Math.pow(c, 2.35);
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

function buildPerspectiveDashes(xNear: number, yNear: number, xFar: number, yFar: number): DashPoly[] {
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

    const pts = [
      `${(cx0 - w0).toFixed(2)},${cy0.toFixed(2)}`,
      `${(cx0 + w0).toFixed(2)},${cy0.toFixed(2)}`,
      `${(cx1 + w1).toFixed(2)},${cy1.toFixed(2)}`,
      `${(cx1 - w1).toFixed(2)},${cy1.toFixed(2)}`,
    ].join(' ');

    result.push({ points: pts, opacity: Number((0.72 * fade).toFixed(3)) });
  }
  return result;
}

export function CatBridgeLayer() {
  const carDarkRefs = useRef<Record<string, SVGGElement | null>>({});
  const carLightRefs = useRef<Record<string, SVGGElement | null>>({});
  const truckDarkRefs = useRef<Record<string, SVGGElement | null>>({});
  const truckLightRefs = useRef<Record<string, SVGGElement | null>>({});
  const busDarkRefs = useRef<Record<string, SVGGElement | null>>({});
  const busLightRefs = useRef<Record<string, SVGGElement | null>>({});

  const laneMarkings = useMemo(() => {
    return [
      ...buildPerspectiveDashes(-138, 1020, 491, 474),
      ...buildPerspectiveDashes(173, 1020, 509, 474),
    ];
  }, []);

  useEffect(() => {
    let rafId = 0;
    const now0 = performance.now() / 1000;

    const states: Record<string, VehicleState[]> = {};
    for (const lane of LANES) {
      const slot0Kind = pickVehicleKind(lane, true);
      const slot0Dur = slot0Kind === 'car'
        ? randBetween(lane.minDurCar, lane.maxDurCar)
        : randBetween(lane.minDurHeavy, lane.maxDurHeavy);

      const slot1Kind = pickVehicleKind(lane, slot0Kind === 'car');
      const slot1Dur = randBetween(
        slot1Kind === 'car' ? lane.minDurCar : lane.minDurHeavy,
        slot1Kind === 'car' ? lane.maxDurCar : lane.maxDurHeavy
      );

      const slot2Kind = pickVehicleKind(lane, slot1Kind === 'car');
      const slot2Dur = randBetween(
        slot2Kind === 'car' ? lane.minDurCar : lane.minDurHeavy,
        slot2Kind === 'car' ? lane.maxDurCar : lane.maxDurHeavy
      );
      const slot2Start = now0 + randBetween(0.2, 1.4);

      states[lane.id] = [
        { kind: slot0Kind, isLight: Math.random() < 0.45, active: true, startTime: now0 - slot0Dur * randBetween(0.62, 0.78), duration: slot0Dur, nextLaunchTime: 0 },
        { kind: slot1Kind, isLight: Math.random() < 0.45, active: true, startTime: now0 - slot1Dur * randBetween(0.22, 0.38), duration: slot1Dur, nextLaunchTime: 0 },
        { kind: slot2Kind, isLight: Math.random() < 0.45, active: false, startTime: slot2Start, duration: slot2Dur, nextLaunchTime: slot2Start },
      ];
    }

    const hideAllForSlot = (key: string) => {
      const refs = [carDarkRefs, carLightRefs, truckDarkRefs, truckLightRefs, busDarkRefs, busLightRefs];
      for (const r of refs) {
        const el = r.current[key];
        if (el) el.style.opacity = '0';
      }
    };

    const getActiveEl = (key: string, v: VehicleState) => {
      if (v.kind === 'bus') return v.isLight ? busLightRefs.current[key] : busDarkRefs.current[key];
      if (v.kind === 'truck') return v.isLight ? truckLightRefs.current[key] : truckDarkRefs.current[key];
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
          if (!latestLead || o.startTime > latestLead.startTime) latestLead = o;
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
          if (dur < minAllowedDur) dur = randBetween(Math.max(minD, minAllowedDur), maxD);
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
      if (lane.dir === 'away' && rawU > 0.9) alpha = Math.max(0, 1 - (rawU - 0.9) / 0.1);
      else if (lane.dir === 'toward' && rawU < 0.08) alpha = Math.max(0, rawU / 0.08);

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
        for (let i = 0; i < SLOTS_PER_LANE; i++) updateVehicle(lane, states[lane.id][i], i, t);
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
      </defs>

      <polygon points="-316,1020 480,474 522,474 373,1020" fill="#2b0c09" />
      <polygon points="-300,1020 482,474 520,474 351,1020" fill="url(#bridgeRoad)" />

      <polygon points="-314,1020 -278,1020 484,474 480,474" fill="#9a3412" />
      <polygon points="323,1020 353,1020 521,474 517,474" fill="#7c281e" />

      <polygon points="8,1020 22,1020 501,474 499,474" fill="#f4a261" opacity="0.9" />

      <g id="bridge-lane-markings">
        {laneMarkings.map((dash, idx) => (
          <polygon key={idx} points={dash.points} fill="#cbd5e1" opacity={dash.opacity} />
        ))}
      </g>

      <BridgeGoldenGateStructure />

      <BridgeTrafficLayer
        awayLanes={awayLanes}
        towardLanes={towardLanes}
        slotIndices={slotIndices}
        carDarkRefs={carDarkRefs}
        carLightRefs={carLightRefs}
        truckDarkRefs={truckDarkRefs}
        truckLightRefs={truckLightRefs}
        busDarkRefs={busDarkRefs}
        busLightRefs={busLightRefs}
      />
    </g>
  );
}
