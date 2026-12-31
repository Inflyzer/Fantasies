import React, { useMemo } from 'react';

interface Hanger {
  x: number;
  yTop: number;
  yBot: number;
  w: number;
  op: number;
}

function quadPoint(
  p0: [number, number],
  p1: [number, number],
  p2: [number, number],
  t: number
): [number, number] {
  const mt = 1 - t;
  const x = mt * mt * p0[0] + 2 * mt * t * p1[0] + t * t * p2[0];
  const y = mt * mt * p0[1] + 2 * mt * t * p1[1] + t * t * p2[1];
  return [x, y];
}

function buildTaperedCable(
  p0: [number, number],
  p1: [number, number],
  p2: [number, number],
  wStart: number,
  wEnd: number,
  steps = 22
): string {
  const topPts: string[] = [];
  const botPts: string[] = [];

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const [x, y] = quadPoint(p0, p1, p2, t);
    const tx = 2 * (1 - t) * (p1[0] - p0[0]) + 2 * t * (p2[0] - p1[0]);
    const ty = 2 * (1 - t) * (p1[1] - p0[1]) + 2 * t * (p2[1] - p1[1]);
    const len = Math.hypot(tx, ty) || 1;
    const nx = -ty / len;
    const ny = tx / len;
    const halfW = (wStart + (wEnd - wStart) * t) / 2;

    topPts.push(`${(x + nx * halfW).toFixed(2)},${(y + ny * halfW).toFixed(2)}`);
    botPts.unshift(`${(x - nx * halfW).toFixed(2)},${(y - ny * halfW).toFixed(2)}`);
  }

  return [...topPts, ...botPts].join(' ');
}

function leftOuterEdgeY(x: number): number {
  return 1020 + ((x + 314) / 794) * (474 - 1020);
}

function rightOuterEdgeY(x: number): number {
  return 1020 + ((x - 373) / 149) * (474 - 1020);
}

const L_NEAR_BASE_X = 68;
const L_NEAR_BASE_Y = leftOuterEdgeY(L_NEAR_BASE_X);
const L_NEAR_TOP: [number, number] = [68, 398];

const R_NEAR_BASE_X = 450;
const R_NEAR_BASE_Y = rightOuterEdgeY(R_NEAR_BASE_X);
const R_NEAR_TOP: [number, number] = [450, 398];

const L_FAR_BASE_X = 338;
const L_FAR_BASE_Y = leftOuterEdgeY(L_FAR_BASE_X);
const L_FAR_TOP: [number, number] = [338, 424];

const R_FAR_BASE_X = 504;
const R_FAR_BASE_Y = rightOuterEdgeY(R_FAR_BASE_X);
const R_FAR_TOP: [number, number] = [504, 424];

const L_FRONT_ANCHOR: [number, number] = [-314, 1020];
const L_END_ANCHOR: [number, number] = [480, 474];
const L_FRONT_CTRL: [number, number] = [-115, 835];
const L_MID_CTRL: [number, number] = [212, 560];
const L_END_CTRL: [number, number] = [414, 464];

const R_FRONT_ANCHOR: [number, number] = [373, 1020];
const R_END_ANCHOR: [number, number] = [522, 474];
const R_FRONT_CTRL: [number, number] = [412, 835];
const R_MID_CTRL: [number, number] = [478, 560];
const R_END_CTRL: [number, number] = [514, 464];

export function CatBridgePylonsBack() {
  const { frontHangers, midHangers, endHangers } = useMemo(() => {
    const front: Hanger[] = [];
    for (const t of [0.18, 0.34, 0.5, 0.66, 0.82]) {
      const [x, yTop] = quadPoint(L_FRONT_ANCHOR, L_FRONT_CTRL, L_NEAR_TOP, t);
      const yBot = leftOuterEdgeY(x);
      front.push({
        x: Number(x.toFixed(1)),
        yTop: Number(yTop.toFixed(1)),
        yBot: Number(yBot.toFixed(1)),
        w: Number((2.4 - t * 0.7).toFixed(2)),
        op: Number((0.86 - t * 0.06).toFixed(2)),
      });
    }

    const mid: Hanger[] = [];
    for (const t of [0.1, 0.21, 0.32, 0.43, 0.54, 0.65, 0.76, 0.86, 0.94]) {
      const [x, yTop] = quadPoint(L_NEAR_TOP, L_MID_CTRL, L_FAR_TOP, t);
      const yBot = leftOuterEdgeY(x);
      mid.push({
        x: Number(x.toFixed(1)),
        yTop: Number(yTop.toFixed(1)),
        yBot: Number(yBot.toFixed(1)),
        w: Number((1.65 - t * 0.7).toFixed(2)),
        op: Number((0.78 - t * 0.14).toFixed(2)),
      });
    }

    const end: Hanger[] = [];
    for (const t of [0.18, 0.38, 0.58, 0.76]) {
      const [x, yTop] = quadPoint(L_FAR_TOP, L_END_CTRL, L_END_ANCHOR, t);
      const yBot = leftOuterEdgeY(x);
      end.push({
        x: Number(x.toFixed(1)),
        yTop: Number(yTop.toFixed(1)),
        yBot: Number(yBot.toFixed(1)),
        w: Number((0.9 - t * 0.38).toFixed(2)),
        op: Number((0.62 - t * 0.18).toFixed(2)),
      });
    }

    return { frontHangers: front, midHangers: mid, endHangers: end };
  }, []);

  const endCablePts = useMemo(
    () => buildTaperedCable(L_FAR_TOP, L_END_CTRL, L_END_ANCHOR, 2.0, 0.8, 16),
    []
  );
  const midCablePts = useMemo(
    () => buildTaperedCable(L_NEAR_TOP, L_MID_CTRL, L_FAR_TOP, 3.4, 2.0, 24),
    []
  );
  const frontCablePts = useMemo(
    () => buildTaperedCable(L_FRONT_ANCHOR, L_FRONT_CTRL, L_NEAR_TOP, 5.4, 3.4, 20),
    []
  );

  const lFarBaseY = Number(L_FAR_BASE_Y.toFixed(1));
  const lNearBaseY = Number(L_NEAR_BASE_Y.toFixed(1));

  return (
    <g id="bridge-pylons-back">
      {endHangers.map((h, idx) => (
        <line
          key={`leh-${idx}`}
          x1={h.x}
          y1={h.yTop}
          x2={h.x}
          y2={h.yBot}
          stroke="#bae6fd"
          strokeWidth={h.w}
          opacity={h.op}
          strokeLinecap="round"
        />
      ))}
      <polygon points={endCablePts} fill="#93c5fd" opacity="0.78" />

      <polygon
        points={`${L_FAR_BASE_X - 7},${lFarBaseY - 4} ${L_FAR_BASE_X + 7},${lFarBaseY - 4} ${L_FAR_BASE_X + 9},${lFarBaseY + 68} ${L_FAR_BASE_X - 9},${lFarBaseY + 68}`}
        fill="#0d1529"
      />
      <line
        x1={L_FAR_BASE_X - 6}
        y1={lFarBaseY - 4}
        x2={L_FAR_BASE_X - 8}
        y2={lFarBaseY + 68}
        stroke="#526ca1"
        strokeWidth="1.2"
        opacity="0.6"
      />
      <ellipse cx={L_FAR_BASE_X} cy={lFarBaseY + 68} rx="14" ry="2.4" fill="#7dd3fc" opacity="0.22" />

      <polygon
        points={`${L_FAR_BASE_X - 6},${lFarBaseY} ${L_FAR_BASE_X + 6},${lFarBaseY} ${L_FAR_TOP[0] + 4},${L_FAR_TOP[1]} ${L_FAR_TOP[0] - 4},${L_FAR_TOP[1]}`}
        fill="#141e38"
      />
      <line
        x1={L_FAR_TOP[0] - 4}
        y1={L_FAR_TOP[1]}
        x2={L_FAR_BASE_X - 6}
        y2={lFarBaseY}
        stroke="#6d88c4"
        strokeWidth="1.3"
        opacity="0.75"
      />
      <rect
        x={L_FAR_TOP[0] - 6}
        y={L_FAR_TOP[1] - 3}
        width="12"
        height="5"
        rx="1.5"
        fill="#1e2d52"
        stroke="#6d88c4"
        strokeWidth="0.9"
      />
      <line
        x1={L_FAR_TOP[0]}
        y1={L_FAR_TOP[1] - 3}
        x2={L_FAR_TOP[0]}
        y2={L_FAR_TOP[1] - 14}
        stroke="#6d88c4"
        strokeWidth="1.3"
        strokeLinecap="round"
      />
      <circle cx={L_FAR_TOP[0]} cy={L_FAR_TOP[1] - 15} r="3.2" fill="#ff3b5c" opacity="0.35" className="nc-blink-a" />
      <circle cx={L_FAR_TOP[0]} cy={L_FAR_TOP[1] - 15} r="1.7" fill="#ff3b5c" className="nc-blink-a" />

      {midHangers.map((h, idx) => (
        <line
          key={`lmh-${idx}`}
          x1={h.x}
          y1={h.yTop}
          x2={h.x}
          y2={h.yBot}
          stroke="#bae6fd"
          strokeWidth={h.w}
          opacity={h.op}
          strokeLinecap="round"
        />
      ))}
      <polygon points={midCablePts} fill="#93c5fd" opacity="0.88" />

      <polygon
        points={`${L_NEAR_BASE_X - 13},${lNearBaseY - 6} ${L_NEAR_BASE_X + 13},${lNearBaseY - 6} ${L_NEAR_BASE_X + 16},${lNearBaseY + 120} ${L_NEAR_BASE_X - 16},${lNearBaseY + 120}`}
        fill="#0e162b"
      />
      <line
        x1={L_NEAR_BASE_X - 12}
        y1={lNearBaseY - 6}
        x2={L_NEAR_BASE_X - 15}
        y2={lNearBaseY + 120}
        stroke="#647fb8"
        strokeWidth="1.8"
        opacity="0.72"
      />
      <ellipse cx={L_NEAR_BASE_X} cy={lNearBaseY + 120} rx="26" ry="4.2" fill="#7dd3fc" opacity="0.26" />

      <polygon
        points={`${L_NEAR_BASE_X - 11},${lNearBaseY} ${L_NEAR_BASE_X + 11},${lNearBaseY} ${L_NEAR_TOP[0] + 8},${L_NEAR_TOP[1]} ${L_NEAR_TOP[0] - 8},${L_NEAR_TOP[1]}`}
        fill="#16213d"
      />
      <polygon
        points={`${L_NEAR_BASE_X + 11},${lNearBaseY} ${L_NEAR_BASE_X + 17},${lNearBaseY - 3} ${L_NEAR_TOP[0] + 13},${L_NEAR_TOP[1]} ${L_NEAR_TOP[0] + 8},${L_NEAR_TOP[1]}`}
        fill="#090e1c"
      />
      <line
        x1={L_NEAR_TOP[0] - 8}
        y1={L_NEAR_TOP[1]}
        x2={L_NEAR_BASE_X - 11}
        y2={lNearBaseY}
        stroke="#7aa2f7"
        strokeWidth="2"
        opacity="0.82"
      />
      <rect
        x={L_NEAR_TOP[0] - 11}
        y={L_NEAR_TOP[1] - 4}
        width="22"
        height="7"
        rx="2"
        fill="#1d2b4f"
        stroke="#7aa2f7"
        strokeWidth="1.1"
      />
      <line
        x1={L_NEAR_TOP[0]}
        y1={L_NEAR_TOP[1] - 4}
        x2={L_NEAR_TOP[0]}
        y2={L_NEAR_TOP[1] - 24}
        stroke="#7aa2f7"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <circle cx={L_NEAR_TOP[0]} cy={L_NEAR_TOP[1] - 26} r="5" fill="#ff3b5c" opacity="0.38" className="nc-blink-b" />
      <circle cx={L_NEAR_TOP[0]} cy={L_NEAR_TOP[1] - 26} r="2.6" fill="#ff3b5c" className="nc-blink-b" />

      {frontHangers.map((h, idx) => (
        <line
          key={`lfh-${idx}`}
          x1={h.x}
          y1={h.yTop}
          x2={h.x}
          y2={h.yBot}
          stroke="#bae6fd"
          strokeWidth={h.w}
          opacity={h.op}
          strokeLinecap="round"
        />
      ))}
      <polygon points={frontCablePts} fill="#93c5fd" opacity="0.95" />
    </g>
  );
}

export function CatBridgePylonsFront() {
  const { frontHangers, midHangers, endHangers } = useMemo(() => {
    const front: Hanger[] = [];
    for (const t of [0.18, 0.34, 0.5, 0.66, 0.82]) {
      const [x, yTop] = quadPoint(R_FRONT_ANCHOR, R_FRONT_CTRL, R_NEAR_TOP, t);
      const yBot = rightOuterEdgeY(x);
      front.push({
        x: Number(x.toFixed(1)),
        yTop: Number(yTop.toFixed(1)),
        yBot: Number(yBot.toFixed(1)),
        w: Number((2.4 - t * 0.7).toFixed(2)),
        op: Number((0.88 - t * 0.06).toFixed(2)),
      });
    }

    const mid: Hanger[] = [];
    for (const t of [0.1, 0.21, 0.32, 0.43, 0.54, 0.65, 0.76, 0.86, 0.94]) {
      const [x, yTop] = quadPoint(R_NEAR_TOP, R_MID_CTRL, R_FAR_TOP, t);
      const yBot = rightOuterEdgeY(x);
      mid.push({
        x: Number(x.toFixed(1)),
        yTop: Number(yTop.toFixed(1)),
        yBot: Number(yBot.toFixed(1)),
        w: Number((1.65 - t * 0.7).toFixed(2)),
        op: Number((0.8 - t * 0.14).toFixed(2)),
      });
    }

    const end: Hanger[] = [];
    for (const t of [0.18, 0.38, 0.58, 0.76]) {
      const [x, yTop] = quadPoint(R_FAR_TOP, R_END_CTRL, R_END_ANCHOR, t);
      const yBot = rightOuterEdgeY(x);
      end.push({
        x: Number(x.toFixed(1)),
        yTop: Number(yTop.toFixed(1)),
        yBot: Number(yBot.toFixed(1)),
        w: Number((0.9 - t * 0.38).toFixed(2)),
        op: Number((0.64 - t * 0.18).toFixed(2)),
      });
    }

    return { frontHangers: front, midHangers: mid, endHangers: end };
  }, []);

  const endCablePts = useMemo(
    () => buildTaperedCable(R_FAR_TOP, R_END_CTRL, R_END_ANCHOR, 2.0, 0.8, 16),
    []
  );
  const midCablePts = useMemo(
    () => buildTaperedCable(R_NEAR_TOP, R_MID_CTRL, R_FAR_TOP, 3.4, 2.0, 24),
    []
  );
  const frontCablePts = useMemo(
    () => buildTaperedCable(R_FRONT_ANCHOR, R_FRONT_CTRL, R_NEAR_TOP, 5.4, 3.4, 20),
    []
  );

  const rFarBaseY = Number(R_FAR_BASE_Y.toFixed(1));
  const rNearBaseY = Number(R_NEAR_BASE_Y.toFixed(1));

  return (
    <g id="bridge-pylons-front">
      {endHangers.map((h, idx) => (
        <line
          key={`reh-${idx}`}
          x1={h.x}
          y1={h.yTop}
          x2={h.x}
          y2={h.yBot}
          stroke="#bae6fd"
          strokeWidth={h.w}
          opacity={h.op}
          strokeLinecap="round"
        />
      ))}
      <polygon points={endCablePts} fill="#93c5fd" opacity="0.8" />

      <g id="right-far-pylon">
        <polygon
          points={`${R_FAR_BASE_X - 7},${rFarBaseY - 4} ${R_FAR_BASE_X + 7},${rFarBaseY - 4} ${R_FAR_BASE_X + 9},${rFarBaseY + 68} ${R_FAR_BASE_X - 9},${rFarBaseY + 68}`}
          fill="#0b1121"
        />
        <line
          x1={R_FAR_BASE_X - 6}
          y1={rFarBaseY - 4}
          x2={R_FAR_BASE_X - 8}
          y2={rFarBaseY + 68}
          stroke="#526ca1"
          strokeWidth="1.2"
          opacity="0.6"
        />
        <ellipse cx={R_FAR_BASE_X} cy={rFarBaseY + 68} rx="14" ry="2.4" fill="#7dd3fc" opacity="0.22" />

        <polygon
          points={`${R_FAR_BASE_X - 6},${rFarBaseY} ${R_FAR_BASE_X + 6},${rFarBaseY} ${R_FAR_TOP[0] + 4},${R_FAR_TOP[1]} ${R_FAR_TOP[0] - 4},${R_FAR_TOP[1]}`}
          fill="#121b33"
        />
        <polygon
          points={`${R_FAR_BASE_X + 6},${rFarBaseY} ${R_FAR_BASE_X + 10},${rFarBaseY - 2} ${R_FAR_TOP[0] + 7},${R_FAR_TOP[1]} ${R_FAR_TOP[0] + 4},${R_FAR_TOP[1]}`}
          fill="#070b14"
        />
        <line
          x1={R_FAR_TOP[0] - 4}
          y1={R_FAR_TOP[1]}
          x2={R_FAR_BASE_X - 6}
          y2={rFarBaseY}
          stroke="#6d88c4"
          strokeWidth="1.3"
          opacity="0.75"
        />
        <rect
          x={R_FAR_TOP[0] - 6}
          y={R_FAR_TOP[1] - 3}
          width="12"
          height="5"
          rx="1.5"
          fill="#1e2d52"
          stroke="#6d88c4"
          strokeWidth="0.9"
        />
        <line
          x1={R_FAR_TOP[0]}
          y1={R_FAR_TOP[1] - 3}
          x2={R_FAR_TOP[0]}
          y2={R_FAR_TOP[1] - 14}
          stroke="#6d88c4"
          strokeWidth="1.3"
          strokeLinecap="round"
        />
        <circle cx={R_FAR_TOP[0]} cy={R_FAR_TOP[1] - 15} r="3.2" fill="#ff3b5c" opacity="0.35" className="nc-blink-a" />
        <circle cx={R_FAR_TOP[0]} cy={R_FAR_TOP[1] - 15} r="1.7" fill="#ff3b5c" className="nc-blink-a" />
      </g>

      {midHangers.map((h, idx) => (
        <line
          key={`rmh-${idx}`}
          x1={h.x}
          y1={h.yTop}
          x2={h.x}
          y2={h.yBot}
          stroke="#bae6fd"
          strokeWidth={h.w}
          opacity={h.op}
          strokeLinecap="round"
        />
      ))}
      <polygon points={midCablePts} fill="#93c5fd" opacity="0.9" />

      <g id="right-near-pylon">
        <polygon
          points={`${R_NEAR_BASE_X - 13},${rNearBaseY - 6} ${R_NEAR_BASE_X + 13},${rNearBaseY - 6} ${R_NEAR_BASE_X + 16},${rNearBaseY + 120} ${R_NEAR_BASE_X - 16},${rNearBaseY + 120}`}
          fill="#0b1121"
        />
        <polygon
          points={`${R_NEAR_BASE_X + 13},${rNearBaseY - 6} ${R_NEAR_BASE_X + 21},${rNearBaseY - 10} ${R_NEAR_BASE_X + 24},${rNearBaseY + 115} ${R_NEAR_BASE_X + 16},${rNearBaseY + 120}`}
          fill="#070a12"
        />
        <line
          x1={R_NEAR_BASE_X - 12}
          y1={rNearBaseY - 6}
          x2={R_NEAR_BASE_X - 15}
          y2={rNearBaseY + 120}
          stroke="#647fb8"
          strokeWidth="1.8"
          opacity="0.72"
        />
        <ellipse cx={R_NEAR_BASE_X} cy={rNearBaseY + 120} rx="27" ry="4.4" fill="#7dd3fc" opacity="0.28" />

        <polygon
          points={`${R_NEAR_BASE_X - 11},${rNearBaseY} ${R_NEAR_BASE_X + 11},${rNearBaseY} ${R_NEAR_TOP[0] + 8},${R_NEAR_TOP[1]} ${R_NEAR_TOP[0] - 8},${R_NEAR_TOP[1]}`}
          fill="#141e38"
        />
        <polygon
          points={`${R_NEAR_BASE_X + 11},${rNearBaseY} ${R_NEAR_BASE_X + 18},${rNearBaseY - 3} ${R_NEAR_TOP[0] + 13},${R_NEAR_TOP[1]} ${R_NEAR_TOP[0] + 8},${R_NEAR_TOP[1]}`}
          fill="#080c17"
        />
        <line
          x1={R_NEAR_TOP[0] - 8}
          y1={R_NEAR_TOP[1]}
          x2={R_NEAR_BASE_X - 11}
          y2={rNearBaseY}
          stroke="#7aa2f7"
          strokeWidth="2"
          opacity="0.82"
        />
        <rect
          x={R_NEAR_TOP[0] - 11}
          y={R_NEAR_TOP[1] - 4}
          width="22"
          height="7"
          rx="2"
          fill="#1d2b4f"
          stroke="#7aa2f7"
          strokeWidth="1.1"
        />
        <line
          x1={R_NEAR_TOP[0]}
          y1={R_NEAR_TOP[1] - 4}
          x2={R_NEAR_TOP[0]}
          y2={R_NEAR_TOP[1] - 24}
          stroke="#7aa2f7"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <circle cx={R_NEAR_TOP[0]} cy={R_NEAR_TOP[1] - 26} r="5" fill="#ff3b5c" opacity="0.38" className="nc-blink-b" />
        <circle cx={R_NEAR_TOP[0]} cy={R_NEAR_TOP[1] - 26} r="2.6" fill="#ff3b5c" className="nc-blink-b" />
      </g>

      {frontHangers.map((h, idx) => (
        <line
          key={`rfh-${idx}`}
          x1={h.x}
          y1={h.yTop}
          x2={h.x}
          y2={h.yBot}
          stroke="#bae6fd"
          strokeWidth={h.w}
          opacity={h.op}
          strokeLinecap="round"
        />
      ))}
      <polygon points={frontCablePts} fill="#93c5fd" opacity="0.96" />
    </g>
  );
}
