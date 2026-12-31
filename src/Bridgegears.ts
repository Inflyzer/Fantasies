export interface LegSpec {
  x: number;
  deckY: number;
  topY: number;
  waterY: number;
  width: number;
  sideOff: number;
  scale: number;
}

export interface PortalSpec {
  id: string;
  left: LegSpec;
  right: LegSpec;
}

export interface CableCurve {
  p0: [number, number];
  p1: [number, number];
  p2: [number, number];
  width: number;
  opacity: number;
  color: string;
}

export interface HangerLine {
  x: number;
  y1: number;
  y2: number;
  strokeWidth: number;
  opacity: number;
}

export function leftEdgeX(y: number): number {
  return 481.0 + ((y - 474.0) / 546.0) * (-295.0 - 481.0);
}

export function rightEdgeX(y: number): number {
  return 520.0 + ((y - 474.0) / 546.0) * (352.0 - 520.0);
}

function buildPortal(id: string, leftDeckY: number, rightDeckY: number, heightFactor: number): PortalSpec {
  const sL = (leftDeckY - 474.0) / 546.0;
  const sR = (rightDeckY - 474.0) / 546.0;

  const wL = Math.max(4.5, 22.0 * sL);
  const wR = Math.max(4.5, 22.0 * sR);

  const hL = 560.0 * sL * heightFactor;
  const hR = 560.0 * sR * heightFactor;

  const dropL = 135.0 * sL;
  const dropR = 135.0 * sR;

  return {
    id,
    left: {
      x: Number((leftEdgeX(leftDeckY) - wL * 0.85).toFixed(1)),
      deckY: leftDeckY,
      topY: Number((leftDeckY - hL).toFixed(1)),
      waterY: Number((leftDeckY + dropL).toFixed(1)),
      width: Number(wL.toFixed(1)),
      sideOff: Number(Math.max(2.0, wL * 0.48).toFixed(1)),
      scale: Number(sL.toFixed(3)),
    },
    right: {
      x: Number((rightEdgeX(rightDeckY) - wR * 0.15).toFixed(1)),
      deckY: rightDeckY,
      topY: Number((rightDeckY - hR).toFixed(1)),
      waterY: Number((rightDeckY + dropR).toFixed(1)),
      width: Number(wR.toFixed(1)),
      sideOff: Number(Math.max(2.0, wR * 0.48).toFixed(1)),
      scale: Number(sR.toFixed(3)),
    },
  };
}

export const PORTALS: PortalSpec[] = [
  buildPortal('near', 760, 738, 1.0),
  buildPortal('far', 575, 567, 1.0),
];

const N = PORTALS[0];
const F = PORTALS[1];

const nLx = Number((N.left.x + N.left.width * 0.5).toFixed(1));
const nLy = N.left.topY;
const nRx = Number((N.right.x + N.right.width * 0.5).toFixed(1));
const nRy = N.right.topY;

const fLx = Number((F.left.x + F.left.width * 0.5).toFixed(1));
const fLy = F.left.topY;
const fRx = Number((F.right.x + F.right.width * 0.5).toFixed(1));
const fRy = F.right.topY;

const nearAnchorLx = Number((leftEdgeX(960) - 18).toFixed(1));
const nearAnchorRx = Number((rightEdgeX(960) + 12).toFixed(1));
const farAnchorLx = Number((leftEdgeX(476) - 2).toFixed(1));
const farAnchorRx = Number((rightEdgeX(476) + 2).toFixed(1));

export const MAIN_CABLES: CableCurve[] = [
  // Левый ближний пролёт (к переднему краю)
  {
    p0: [nearAnchorLx, 885],
    p1: [Number(((nearAnchorLx + nLx) * 0.5 + 14).toFixed(1)), Number(((885 + nLy) * 0.5 + 48).toFixed(1))],
    p2: [nLx, nLy],
    width: 4.2,
    opacity: 0.94,
    color: '#c94a34',
  },
  // Левый главный пролёт между пилонами
  {
    p0: [nLx, nLy],
    p1: [Number(((nLx + fLx) * 0.5 + 10).toFixed(1)), Number(((nLy + fLy) * 0.5 + 62).toFixed(1))],
    p2: [fLx, fLy],
    width: 3.3,
    opacity: 0.92,
    color: '#c94a34',
  },
  // Левый дальний пролёт к горизонту
  {
    p0: [fLx, fLy],
    p1: [Number(((fLx + farAnchorLx) * 0.5 + 4).toFixed(1)), Number(((fLy + 474) * 0.5 + 14).toFixed(1))],
    p2: [farAnchorLx, 474],
    width: 1.9,
    opacity: 0.85,
    color: '#9a3412',
  },
  // Правый ближний пролёт (к переднему краю)
  {
    p0: [nearAnchorRx, 880],
    p1: [Number(((nearAnchorRx + nRx) * 0.5 + 8).toFixed(1)), Number(((880 + nRy) * 0.5 + 44).toFixed(1))],
    p2: [nRx, nRy],
    width: 4.2,
    opacity: 0.96,
    color: '#e05a3e',
  },
  // Правый главный пролёт между пилонами
  {
    p0: [nRx, nRy],
    p1: [Number(((nRx + fRx) * 0.5 + 6).toFixed(1)), Number(((nRy + fRy) * 0.5 + 56).toFixed(1))],
    p2: [fRx, fRy],
    width: 3.3,
    opacity: 0.94,
    color: '#e05a3e',
  },
  // Правый дальний пролёт к горизонту
  {
    p0: [fRx, fRy],
    p1: [Number(((fRx + farAnchorRx) * 0.5 + 3).toFixed(1)), Number(((fRy + 474) * 0.5 + 13).toFixed(1))],
    p2: [farAnchorRx, 474],
    width: 1.9,
    opacity: 0.86,
    color: '#a63626',
  },
];

function evalQuad(t: number, v0: number, v1: number, v2: number): number {
  const mt = 1 - t;
  return mt * mt * v0 + 2 * mt * t * v1 + t * t * v2;
}

export function buildGoldenGateHangers(): HangerLine[] {
  const lines: HangerLine[] = [];

  const spans: {
    curve: CableCurve;
    deckY0: number;
    deckY1: number;
    steps: number;
    wStart: number;
    wEnd: number;
    opStart: number;
    opEnd: number;
  }[] = [
    { curve: MAIN_CABLES[0], deckY0: 945, deckY1: N.left.deckY, steps: 9, wStart: 1.7, wEnd: 1.4, opStart: 0.82, opEnd: 0.78 },
    { curve: MAIN_CABLES[1], deckY0: N.left.deckY, deckY1: F.left.deckY, steps: 18, wStart: 1.45, wEnd: 0.85, opStart: 0.8, opEnd: 0.62 },
    { curve: MAIN_CABLES[2], deckY0: F.left.deckY, deckY1: 476, steps: 10, wStart: 0.85, wEnd: 0.45, opStart: 0.62, opEnd: 0.42 },
    { curve: MAIN_CABLES[3], deckY0: 938, deckY1: N.right.deckY, steps: 9, wStart: 1.7, wEnd: 1.4, opStart: 0.82, opEnd: 0.78 },
    { curve: MAIN_CABLES[4], deckY0: N.right.deckY, deckY1: F.right.deckY, steps: 18, wStart: 1.45, wEnd: 0.85, opStart: 0.8, opEnd: 0.62 },
    { curve: MAIN_CABLES[5], deckY0: F.right.deckY, deckY1: 476, steps: 10, wStart: 0.85, wEnd: 0.45, opStart: 0.62, opEnd: 0.42 },
  ];

  for (const sp of spans) {
    const { p0, p1, p2 } = sp.curve;
    for (let i = 1; i < sp.steps; i++) {
      const t = i / sp.steps;
      const x = evalQuad(t, p0[0], p1[0], p2[0]);
      const yCable = evalQuad(t, p0[1], p1[1], p2[1]);
      const yDeck = sp.deckY0 + (sp.deckY1 - sp.deckY0) * t;
      if (yDeck > yCable + 2 && x > -260 && x < 1000) {
        lines.push({
          x: Number(x.toFixed(1)),
          y1: Number(yCable.toFixed(1)),
          y2: Number(yDeck.toFixed(1)),
          strokeWidth: Number((sp.wStart + (sp.wEnd - sp.wStart) * t).toFixed(2)),
          opacity: Number((sp.opStart + (sp.opEnd - sp.opStart) * t).toFixed(2)),
        });
      }
    }
  }

  return lines;
}
