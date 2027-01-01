export interface LaneSpec {
  id: string;
  dir: 'away' | 'toward';
  startX: number;
  startY: number;
  startScale: number;
  endX: number;
  endY: number;
  endScale: number;
}

export type VehicleKind = 'car' | 'truck' | 'bus';

export const DARK_BODY = '#131c2e';
export const LIGHT_BODY = '#3b4963';
export const SLOTS_PER_LANE = 12;

export const MIN_DURATION = 10.0;
export const MAX_DURATION = 15.0;
export const TRUCK_CHANCE = 0.2;
export const BUS_CHANCE = 0.2;
export const WARMUP_SECONDS = 30.0;
export const WARMUP_STEP = 0.05;

export const LANES: LaneSpec[] = [
  {
    id: 'lane1',
    dir: 'toward',
    startX: 483.9,
    startY: 476,
    startScale: 0.11,
    endX: -120.0,
    endY: 948,
    endScale: 1.56,
  },
  {
    id: 'lane2',
    dir: 'toward',
    startX: 493.0,
    startY: 476,
    startScale: 0.11,
    endX: 10.0,
    endY: 948,
    endScale: 1.56,
  },
  {
    id: 'lane3',
    dir: 'away',
    startX: 147.0,
    startY: 948,
    startScale: 1.56,
    endX: 503.5,
    endY: 476,
    endScale: 0.11,
  },
  {
    id: 'lane4',
    dir: 'away',
    startX: 278.0,
    startY: 948,
    startScale: 1.56,
    endX: 512.5,
    endY: 476,
    endScale: 0.11,
  },
];

export interface VehicleState {
  kind: VehicleKind;
  isLight: boolean;
  active: boolean;
  startTime: number;
  duration: number;
  spawnTriggerU: number;
  hasSpawnedNext: boolean;
}

export interface DashPoly {
  points: string;
  opacity: number;
}

export function easeProgress(u: number, dir: 'away' | 'toward'): number {
  const c = Math.max(0, Math.min(1, u));
  if (dir === 'away') {
    return 1 - Math.pow(1 - c, 2.35);
  }
  return Math.pow(c, 2.35);
}

export function randBetween(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

export function pickVehicleKind(): VehicleKind {
  const r = Math.random();
  if (r < BUS_CHANCE) return 'bus';
  if (r < BUS_CHANCE + TRUCK_CHANCE) return 'truck';
  return 'car';
}

export function buildPerspectiveDashes(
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

const lastFrameTimeMap = new WeakMap<Record<string, VehicleState[]>, number>();

export function createInitialTrafficState(now0: number): Record<string, VehicleState[]> {
  const simStart = now0 - WARMUP_SECONDS;
  const states: Record<string, VehicleState[]> = {};

  const spawnVehicle = (lane: LaneSpec, t: number, leader: VehicleState | null) => {
    const list = states[lane.id];
    const freeSlot = list.find((s) => !s.active);
    if (!freeSlot) return;

    let lowerBound = MIN_DURATION;
    if (leader) {
      const remainingTime = Math.max(0, leader.startTime + leader.duration - t);
      lowerBound = Math.max(MIN_DURATION, remainingTime / 0.9);
    }

    const duration =
      lowerBound >= MAX_DURATION ? lowerBound : randBetween(lowerBound, MAX_DURATION);

    freeSlot.kind = pickVehicleKind();
    freeSlot.isLight = Math.random() < 0.5;
    freeSlot.active = true;
    freeSlot.startTime = t;
    freeSlot.duration = duration;
    freeSlot.spawnTriggerU = randBetween(0.1, 0.9);
    freeSlot.hasSpawnedNext = false;
  };

  for (const lane of LANES) {
    const slotList: VehicleState[] = [];
    for (let i = 0; i < SLOTS_PER_LANE; i++) {
      slotList.push({
        kind: 'car',
        isLight: false,
        active: false,
        startTime: 0,
        duration: MIN_DURATION,
        spawnTriggerU: 0.5,
        hasSpawnedNext: false,
      });
    }
    states[lane.id] = slotList;
    spawnVehicle(lane, simStart, null);
  }

  for (let simT = simStart; simT < now0; simT += WARMUP_STEP) {
    advanceTraffic(states, simT);
  }

  lastFrameTimeMap.set(states, now0);
  return states;
}

function advanceTraffic(states: Record<string, VehicleState[]>, t: number): void {
  for (const lane of LANES) {
    const list = states[lane.id];
    for (let i = 0; i < SLOTS_PER_LANE; i++) {
      const v = list[i];
      if (!v.active) continue;

      const rawU = (t - v.startTime) / v.duration;
      if (rawU >= 1) {
        v.active = false;
        continue;
      }

      if (!v.hasSpawnedNext && rawU >= v.spawnTriggerU) {
        v.hasSpawnedNext = true;
        const freeSlot = list.find((s) => !s.active);
        if (!freeSlot) continue;

        const remainingTime = Math.max(0, v.startTime + v.duration - t);
        const lowerBound = Math.max(MIN_DURATION, remainingTime / 0.9);
        const duration =
          lowerBound >= MAX_DURATION ? lowerBound : randBetween(lowerBound, MAX_DURATION);

        freeSlot.kind = pickVehicleKind();
        freeSlot.isLight = Math.random() < 0.5;
        freeSlot.active = true;
        freeSlot.startTime = t;
        freeSlot.duration = duration;
        freeSlot.spawnTriggerU = randBetween(0.1, 0.9);
        freeSlot.hasSpawnedNext = false;
      }
    }
  }
}

export function stepTrafficSimulation(states: Record<string, VehicleState[]>, t: number): void {
  const prevT = lastFrameTimeMap.get(states);
  if (prevT !== undefined) {
    const dt = t - prevT;
    if (dt > WARMUP_STEP) {
      let simStart = prevT;
      if (dt > WARMUP_SECONDS) {
        const skipGap = dt - WARMUP_SECONDS;
        for (const lane of LANES) {
          const list = states[lane.id];
          for (let i = 0; i < SLOTS_PER_LANE; i++) {
            if (list[i].active) {
              list[i].startTime += skipGap;
            }
          }
        }
        simStart = t - WARMUP_SECONDS;
      }
      for (let simT = simStart + WARMUP_STEP; simT < t; simT += WARMUP_STEP) {
        advanceTraffic(states, simT);
      }
    }
  }
  lastFrameTimeMap.set(states, t);
  advanceTraffic(states, t);
}
