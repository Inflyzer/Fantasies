export interface TowerSpec {
  id: string;
  baseY: number;
  topY: number;
  leftX: number;
  rightX: number;
  legW: number;
  deckY: number;
  sideOff: number;
  scale: number;
}

export interface HangerLine {
  x: number;
  y1: number;
  y2: number;
  strokeWidth: number;
  opacity: number;
}

export const TOWERS: TowerSpec[] = [
  {
    id: 'near',
    baseY: 675,
    topY: 315,
    leftX: 162,
    rightX: 378,
    legW: 16,
    deckY: 572,
    sideOff: 8,
    scale: 1,
  },
  {
    id: 'far',
    baseY: 538,
    topY: 410,
    leftX: 416,
    rightX: 496,
    legW: 6.5,
    deckY: 502,
    sideOff: 3.5,
    scale: 0.42,
  },
];

export const MAIN_CABLES = {
  leftApproach: 'M -80,680 Q 45,620 170,320',
  leftMain: 'M 170,320 Q 295,525 419,412',
  leftFarApproach: 'M 419,412 Q 455,465 486,474',
  rightApproach: 'M 335,765 Q 355,610 386,320',
  rightMain: 'M 386,320 Q 445,510 499,412',
  rightFarApproach: 'M 499,412 Q 508,458 514,474',
};

function quadBezierY(t: number, y0: number, y1: number, y2: number): number {
  const mt = 1 - t;
  return mt * mt * y0 + 2 * mt * t * y1 + t * t * y2;
}

function quadBezierX(t: number, x0: number, x1: number, x2: number): number {
  const mt = 1 - t;
  return mt * mt * x0 + 2 * mt * t * x1 + t * t * x2;
}

export function buildGoldenGateHangers(): HangerLine[] {
  const lines: HangerLine[] = [];

  for (let i = 1; i <= 14; i++) {
    const t = i / 15;
    const x = quadBezierX(t, -80, 45, 170);
    const yCable = quadBezierY(t, 680, 620, 320);
    const yDeck = 825 + (572 - 825) * t;
    if (yDeck > yCable + 4 && x > -20) {
      lines.push({
        x: Number(x.toFixed(1)),
        y1: Number(yCable.toFixed(1)),
        y2: Number(yDeck.toFixed(1)),
        strokeWidth: 1.5,
        opacity: 0.78,
      });
    }
  }

  for (let i = 1; i <= 18; i++) {
    const t = i / 19;
    const x = quadBezierX(t, 170, 295, 419);
    const yCable = quadBezierY(t, 320, 525, 412);
    const yDeck = 572 + (502 - 572) * t;
    if (yDeck > yCable + 2) {
      lines.push({
        x: Number(x.toFixed(1)),
        y1: Number(yCable.toFixed(1)),
        y2: Number(yDeck.toFixed(1)),
        strokeWidth: Number((1.4 * (1 - t * 0.55)).toFixed(2)),
        opacity: Number((0.8 - t * 0.25).toFixed(2)),
      });
    }
  }

  for (let i = 1; i <= 16; i++) {
    const t = i / 17;
    const x = quadBezierX(t, 386, 445, 499);
    const yCable = quadBezierY(t, 320, 510, 412);
    const yDeck = 572 + (502 - 572) * t;
    if (yDeck > yCable + 2) {
      lines.push({
        x: Number(x.toFixed(1)),
        y1: Number(yCable.toFixed(1)),
        y2: Number(yDeck.toFixed(1)),
        strokeWidth: Number((1.3 * (1 - t * 0.55)).toFixed(2)),
        opacity: Number((0.75 - t * 0.25).toFixed(2)),
      });
    }
  }

  return lines;
}
