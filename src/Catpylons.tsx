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

const L_NEAR_BASE_X = 54;
const L_NEAR_BASE_Y = 774;
const L_NEAR_TOP: [number, number] = [54, 396];

const R_NEAR_BASE_X = 419;
const R_NEAR_BASE_Y = 774;
const R_NEAR_TOP: [number, number] = [419, 396];

const L_FAR_BASE_X = 342;
const L_FAR_BASE_Y = 572;
const L_FAR_TOP: [number, number] = [342, 424];

const R_FAR_BASE_X = 486;
const R_FAR_BASE_Y = 572;
const R_FAR_TOP: [number, number] = [486, 424];

const L_FRONT_ANCHOR: [number, number] = [-296, 1020];
const L_END_ANCHOR: [number, number] = [482, 474];
const L_FRONT_CTRL: [number, number] = [-115, 835];
const L_MID_CTRL: [number, number] = [205, 560];
const L_END_CTRL: [number, number] = [415, 464];

const R_FRONT_ANCHOR: [number, number] = [338, 1020];
const R_END_ANCHOR: [number, number] = [519, 474];
const R_FRONT_CTRL: [number, number] = [380, 835];
const R_MID_CTRL: [number, number] = [454, 560];
const R_END_CTRL: [number, number] = [503, 464];

export function CatBridgePylonsBackBottom() {
  return (
    <g id="bridge-pylons-back-bottom">
      {/* Нижняя (подводная) часть левого дальнего пилона */}
      <polygon
        points={`${L_FAR_BASE_X - 6},${L_FAR_BASE_Y} ${L_FAR_BASE_X + 6},${L_FAR_BASE_Y} ${L_FAR_BASE_X + 8},${L_FAR_BASE_Y + 66} ${L_FAR_BASE_X - 8},${L_FAR_BASE_Y + 66}`}
        fill="#0d1529"
      />
      <line
        x1={L_FAR_BASE_X + 5}
        y1={L_FAR_BASE_Y}
        x2={L_FAR_BASE_X + 7}
        y2={L_FAR_BASE_Y + 66}
        stroke="#526ca1"
        strokeWidth="1.2"
        opacity="0.6"
      />
      <ellipse cx={L_FAR_BASE_X} cy={L_FAR_BASE_Y + 66} rx="13" ry="2.4" fill="#7dd3fc" opacity="0.22" />

      {/* Нижняя (подводная) часть левого ближнего пилона */}
      <polygon
        points={`${L_NEAR_BASE_X - 12},${L_NEAR_BASE_Y} ${L_NEAR_BASE_X + 12},${L_NEAR_BASE_Y} ${L_NEAR_BASE_X + 15},${L_NEAR_BASE_Y + 116} ${L_NEAR_BASE_X - 15},${L_NEAR_BASE_Y + 116}`}
        fill="#0e162b"
      />
      <line
        x1={L_NEAR_BASE_X + 11}
        y1={L_NEAR_BASE_Y}
        x2={L_NEAR_BASE_X + 14}
        y2={L_NEAR_BASE_Y + 116}
        stroke="#647fb8"
        strokeWidth="1.8"
        opacity="0.72"
      />
      <ellipse cx={L_NEAR_BASE_X} cy={L_NEAR_BASE_Y + 116} rx="25" ry="4" fill="#7dd3fc" opacity="0.26" />
    </g>
  );
}

export function CatBridgePylonsBack() {
  const { frontHangers, midHangers, endHangers } = useMemo(() => {
    const front: Hanger[] = [];
    for (const t of [0.18, 0.34, 0.5, 0.66, 0.82]) {
      const [x, yTop] = quadPoint(L_FRONT_ANCHOR, L_FRONT_CTRL, L_NEAR_TOP, t);
      const yBot = L_FRONT_ANCHOR[1] + (L_NEAR_BASE_Y - L_FRONT_ANCHOR[1]) * t;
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
      const yBot = L_NEAR_BASE_Y + (L_FAR_BASE_Y - L_NEAR_BASE_Y) * t;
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
      const yBot = L_FAR_BASE_Y + (L_END_ANCHOR[1] - L_FAR_BASE_Y) * t;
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

  return (
    <g id="bridge-pylons-back">
      {/* 1. Дальний пролёт левого борта (за дальним пилоном) */}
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

      {/* 2. Левый дальний пилон (верхняя часть) */}
      <polygon
        points={`${L_FAR_BASE_X - 6},${L_FAR_BASE_Y} ${L_FAR_BASE_X + 6},${L_FAR_BASE_Y} ${L_FAR_TOP[0] + 4},${L_FAR_TOP[1]} ${L_FAR_TOP[0] - 4},${L_FAR_TOP[1]}`}
        fill="#141e38"
      />
      <line
        x1={L_FAR_TOP[0] + 4}
        y1={L_FAR_TOP[1]}
        x2={L_FAR_BASE_X + 6}
        y2={L_FAR_BASE_Y}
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

      {/* 3. Средний пролёт левого борта (перед дальним пилоном, но за ближним) */}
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

      {/* 4. Левый ближний пилон (верхняя часть) */}
      <polygon
        points={`${L_NEAR_BASE_X - 11},${L_NEAR_BASE_Y} ${L_NEAR_BASE_X + 11},${L_NEAR_BASE_Y} ${L_NEAR_TOP[0] + 8},${L_NEAR_TOP[1]} ${L_NEAR_TOP[0] - 8},${L_NEAR_TOP[1]}`}
        fill="#16213d"
      />
      <polygon
        points={`${L_NEAR_BASE_X + 11},${L_NEAR_BASE_Y} ${L_NEAR_BASE_X + 17},${L_NEAR_BASE_Y - 3} ${L_NEAR_TOP[0] + 13},${L_NEAR_TOP[1]} ${L_NEAR_TOP[0] + 8},${L_NEAR_TOP[1]}`}
        fill="#090e1c"
      />
      <line
        x1={L_NEAR_TOP[0] + 13}
        y1={L_NEAR_TOP[1]}
        x2={L_NEAR_BASE_X + 17}
        y2={L_NEAR_BASE_Y - 3}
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

      {/* 5. Передний пролёт левого борта (перед ближним пилоном) */}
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

export function CatBridgePylonsFrontBottom() {
  return (
    <g id="bridge-pylons-front-bottom">
      {/* Нижняя (подводная) часть правого дальнего пилона */}
      <polygon
        points={`${R_FAR_BASE_X - 6},${R_FAR_BASE_Y} ${R_FAR_BASE_X + 6},${R_FAR_BASE_Y} ${R_FAR_BASE_X + 8},${R_FAR_BASE_Y + 66} ${R_FAR_BASE_X - 8},${R_FAR_BASE_Y + 66}`}
        fill="#0b1121"
      />
      <line
        x1={R_FAR_BASE_X + 5}
        y1={R_FAR_BASE_Y}
        x2={R_FAR_BASE_X + 7}
        y2={R_FAR_BASE_Y + 66}
        stroke="#526ca1"
        strokeWidth="1.2"
        opacity="0.6"
      />
      <ellipse cx={R_FAR_BASE_X} cy={R_FAR_BASE_Y + 66} rx="13" ry="2.4" fill="#7dd3fc" opacity="0.22" />

      {/* Нижняя (подводная) часть правого ближнего пилона */}
      <polygon
        points={`${R_NEAR_BASE_X - 12},${R_NEAR_BASE_Y} ${R_NEAR_BASE_X + 12},${R_NEAR_BASE_Y} ${R_NEAR_BASE_X + 15},${R_NEAR_BASE_Y + 116} ${R_NEAR_BASE_X - 15},${R_NEAR_BASE_Y + 116}`}
        fill="#0b1121"
      />
      <polygon
        points={`${R_NEAR_BASE_X + 12},${R_NEAR_BASE_Y} ${R_NEAR_BASE_X + 20},${R_NEAR_BASE_Y - 4} ${R_NEAR_BASE_X + 23},${R_NEAR_BASE_Y + 111} ${R_NEAR_BASE_X + 15},${R_NEAR_BASE_Y + 116}`}
        fill="#070a12"
      />
      <line
        x1={R_NEAR_BASE_X + 19}
        y1={R_NEAR_BASE_Y - 4}
        x2={R_NEAR_BASE_X + 22}
        y2={R_NEAR_BASE_Y + 111}
        stroke="#647fb8"
        strokeWidth="1.8"
        opacity="0.72"
      />
      <ellipse cx={R_NEAR_BASE_X} cy={R_NEAR_BASE_Y + 116} rx="26" ry="4.2" fill="#7dd3fc" opacity="0.26" />
    </g>
  );
}

export function CatBridgePylonsFront() {
  const { frontHangers, midHangers, endHangers } = useMemo(() => {
    const front: Hanger[] = [];
    for (const t of [0.18, 0.34, 0.5, 0.66, 0.82]) {
      const [x, yTop] = quadPoint(R_FRONT_ANCHOR, R_FRONT_CTRL, R_NEAR_TOP, t);
      const yBot = R_FRONT_ANCHOR[1] + (R_NEAR_BASE_Y - R_FRONT_ANCHOR[1]) * t;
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
      const yBot = R_NEAR_BASE_Y + (R_FAR_BASE_Y - R_NEAR_BASE_Y) * t;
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
      const yBot = R_FAR_BASE_Y + (R_END_ANCHOR[1] - R_FAR_BASE_Y) * t;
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

  return (
    <g id="bridge-pylons-front">
      {/* 1. Дальний пролёт правого борта (за дальним пилоном) */}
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

      {/* 2. Правый дальний пилон (верхняя часть) */}
      <g id="right-far-pylon">
        <polygon
          points={`${R_FAR_BASE_X - 6},${R_FAR_BASE_Y} ${R_FAR_BASE_X + 6},${R_FAR_BASE_Y} ${R_FAR_TOP[0] + 4},${R_FAR_TOP[1]} ${R_FAR_TOP[0] - 4},${R_FAR_TOP[1]}`}
          fill="#121b33"
        />
        <line
          x1={R_FAR_TOP[0] + 4}
          y1={R_FAR_TOP[1]}
          x2={R_FAR_BASE_X + 6}
          y2={R_FAR_BASE_Y}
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

      {/* 3. Средний пролёт правого борта (перед дальним пилоном, но за ближним) */}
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

      {/* 4. Правый ближний пилон (верхняя часть) */}
      <g id="right-near-pylon">
        <polygon
          points={`${R_NEAR_BASE_X - 11},${R_NEAR_BASE_Y} ${R_NEAR_BASE_X + 11},${R_NEAR_BASE_Y} ${R_NEAR_TOP[0] + 8},${R_NEAR_TOP[1]} ${R_NEAR_TOP[0] - 8},${R_NEAR_TOP[1]}`}
          fill="#141e38"
        />
        <polygon
          points={`${R_NEAR_BASE_X + 11},${R_NEAR_BASE_Y} ${R_NEAR_BASE_X + 18},${R_NEAR_BASE_Y - 3} ${R_NEAR_TOP[0] + 13},${R_NEAR_TOP[1]} ${R_NEAR_TOP[0] + 8},${R_NEAR_TOP[1]}`}
          fill="#080c17"
        />
        <line
          x1={R_NEAR_TOP[0] + 13}
          y1={R_NEAR_TOP[1]}
          x2={R_NEAR_BASE_X + 18}
          y2={R_NEAR_BASE_Y - 3}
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

      {/* 5. Передний пролёт правого борта (перед ближним пилоном) */}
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
