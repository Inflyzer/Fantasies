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

export function CatBridgePylonsBack() {
  const { frontHangers, midHangers, endHangers } = useMemo(() => {
    const front: Hanger[] = [];
    for (const t of [0.2, 0.36, 0.52, 0.68, 0.84]) {
      const [x, yTop] = quadPoint(L_FRONT_ANCHOR, L_FRONT_CTRL, L_NEAR_TOP, t);
      const yBot = L_FRONT_ANCHOR[1] + (L_NEAR_BASE_Y - L_FRONT_ANCHOR[1]) * t;
      front.push({
        x: Number(x.toFixed(1)),
        yTop: Number(yTop.toFixed(1)),
        yBot: Number(yBot.toFixed(1)),
        w: Number((1.75 - t * 0.3).toFixed(2)),
        op: 0.78,
      });
    }

    const mid: Hanger[] = [];
    for (const t of [0.12, 0.24, 0.36, 0.48, 0.6, 0.72, 0.84, 0.93]) {
      const [x, yTop] = quadPoint(L_NEAR_TOP, L_MID_CTRL, L_FAR_TOP, t);
      const yBot = L_NEAR_BASE_Y + (L_FAR_BASE_Y - L_NEAR_BASE_Y) * t;
      mid.push({
        x: Number(x.toFixed(1)),
        yTop: Number(yTop.toFixed(1)),
        yBot: Number(yBot.toFixed(1)),
        w: Number((1.4 - t * 0.45).toFixed(2)),
        op: 0.72,
      });
    }

    const end: Hanger[] = [];
    for (const t of [0.22, 0.46, 0.7]) {
      const [x, yTop] = quadPoint(L_FAR_TOP, L_END_CTRL, L_END_ANCHOR, t);
      const yBot = L_FAR_BASE_Y + (L_END_ANCHOR[1] - L_FAR_BASE_Y) * t;
      end.push({
        x: Number(x.toFixed(1)),
        yTop: Number(yTop.toFixed(1)),
        yBot: Number(yBot.toFixed(1)),
        w: 0.85,
        op: 0.58,
      });
    }

    return { frontHangers: front, midHangers: mid, endHangers: end };
  }, []);

  const endCableD = `M ${L_FAR_TOP[0]} ${L_FAR_TOP[1]} Q ${L_END_CTRL[0]} ${L_END_CTRL[1]} ${L_END_ANCHOR[0]} ${L_END_ANCHOR[1]}`;
  const midCableD = `M ${L_NEAR_TOP[0]} ${L_NEAR_TOP[1]} Q ${L_MID_CTRL[0]} ${L_MID_CTRL[1]} ${L_FAR_TOP[0]} ${L_FAR_TOP[1]}`;
  const frontCableD = `M ${L_FRONT_ANCHOR[0]} ${L_FRONT_ANCHOR[1]} Q ${L_FRONT_CTRL[0]} ${L_FRONT_CTRL[1]} ${L_NEAR_TOP[0]} ${L_NEAR_TOP[1]}`;

  return (
    <g id="bridge-pylons-back">
      {/* 1. Дальний пролёт левого борта (идёт ЗА дальний пилон) */}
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
      <path
        d={endCableD}
        fill="none"
        stroke="#93c5fd"
        strokeWidth="2.1"
        opacity="0.82"
        strokeLinecap="round"
      />

      {/* 2. Левый дальний пилон (перекрывает дальний трос, но сам находится за средним) */}
      <polygon
        points={`${L_FAR_BASE_X - 6},${L_FAR_BASE_Y} ${L_FAR_BASE_X + 6},${L_FAR_BASE_Y} ${L_FAR_BASE_X + 8},${L_FAR_BASE_Y + 66} ${L_FAR_BASE_X - 8},${L_FAR_BASE_Y + 66}`}
        fill="#0d1529"
      />
      <line
        x1={L_FAR_BASE_X - 5}
        y1={L_FAR_BASE_Y}
        x2={L_FAR_BASE_X - 7}
        y2={L_FAR_BASE_Y + 66}
        stroke="#526ca1"
        strokeWidth="1.2"
        opacity="0.6"
      />
      <ellipse cx={L_FAR_BASE_X} cy={L_FAR_BASE_Y + 66} rx="13" ry="2.4" fill="#7dd3fc" opacity="0.22" />

      <polygon
        points={`${L_FAR_BASE_X - 6},${L_FAR_BASE_Y} ${L_FAR_BASE_X + 6},${L_FAR_BASE_Y} ${L_FAR_TOP[0] + 4},${L_FAR_TOP[1]} ${L_FAR_TOP[0] - 4},${L_FAR_TOP[1]}`}
        fill="#141e38"
      />
      <line
        x1={L_FAR_TOP[0] - 4}
        y1={L_FAR_TOP[1]}
        x2={L_FAR_BASE_X - 6}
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

      {/* 3. Средний пролёт левого борта (ПЕРЕД дальним пилоном, но ЗА ближним) */}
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
      <path
        d={midCableD}
        fill="none"
        stroke="#93c5fd"
        strokeWidth="2.8"
        opacity="0.88"
        strokeLinecap="round"
      />

      {/* 4. Левый ближний пилон (перекрывает средний пролёт, но сам за передним) */}
      <polygon
        points={`${L_NEAR_BASE_X - 12},${L_NEAR_BASE_Y} ${L_NEAR_BASE_X + 12},${L_NEAR_BASE_Y} ${L_NEAR_BASE_X + 15},${L_NEAR_BASE_Y + 116} ${L_NEAR_BASE_X - 15},${L_NEAR_BASE_Y + 116}`}
        fill="#0e162b"
      />
      <line
        x1={L_NEAR_BASE_X - 11}
        y1={L_NEAR_BASE_Y}
        x2={L_NEAR_BASE_X - 14}
        y2={L_NEAR_BASE_Y + 116}
        stroke="#647fb8"
        strokeWidth="1.8"
        opacity="0.72"
      />
      <ellipse cx={L_NEAR_BASE_X} cy={L_NEAR_BASE_Y + 116} rx="25" ry="4" fill="#7dd3fc" opacity="0.26" />

      <polygon
        points={`${L_NEAR_BASE_X - 11},${L_NEAR_BASE_Y} ${L_NEAR_BASE_X + 11},${L_NEAR_BASE_Y} ${L_NEAR_TOP[0] + 8},${L_NEAR_TOP[1]} ${L_NEAR_TOP[0] - 8},${L_NEAR_TOP[1]}`}
        fill="#16213d"
      />
      <polygon
        points={`${L_NEAR_BASE_X + 11},${L_NEAR_BASE_Y} ${L_NEAR_BASE_X + 17},${L_NEAR_BASE_Y - 3} ${L_NEAR_TOP[0] + 13},${L_NEAR_TOP[1]} ${L_NEAR_TOP[0] + 8},${L_NEAR_TOP[1]}`}
        fill="#090e1c"
      />
      <line
        x1={L_NEAR_TOP[0] - 8}
        y1={L_NEAR_TOP[1]}
        x2={L_NEAR_BASE_X - 11}
        y2={L_NEAR_BASE_Y}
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

      {/* 5. Передний пролёт левого борта (ПЕРЕД ближним пилоном — ближе всех к зрителю) */}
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
      <path
        d={frontCableD}
        fill="none"
        stroke="#93c5fd"
        strokeWidth="3.4"
        opacity="0.94"
        strokeLinecap="round"
      />
    </g>
  );
}

export function CatBridgePylonsFront() {
  const { frontHangers, midHangers, endHangers } = useMemo(() => {
    const front: Hanger[] = [];
    for (const t of [0.2, 0.36, 0.52, 0.68, 0.84]) {
      const [x, yTop] = quadPoint(R_FRONT_ANCHOR, R_FRONT_CTRL, R_NEAR_TOP, t);
      const yBot = R_FRONT_ANCHOR[1] + (R_NEAR_BASE_Y - R_FRONT_ANCHOR[1]) * t;
      front.push({
        x: Number(x.toFixed(1)),
        yTop: Number(yTop.toFixed(1)),
        yBot: Number(yBot.toFixed(1)),
        w: Number((1.75 - t * 0.3).toFixed(2)),
        op: 0.8,
      });
    }

    const mid: Hanger[] = [];
    for (const t of [0.12, 0.24, 0.36, 0.48, 0.6, 0.72, 0.84, 0.93]) {
      const [x, yTop] = quadPoint(R_NEAR_TOP, R_MID_CTRL, R_FAR_TOP, t);
      const yBot = R_NEAR_BASE_Y + (R_FAR_BASE_Y - R_NEAR_BASE_Y) * t;
      mid.push({
        x: Number(x.toFixed(1)),
        yTop: Number(yTop.toFixed(1)),
        yBot: Number(yBot.toFixed(1)),
        w: Number((1.4 - t * 0.45).toFixed(2)),
        op: 0.74,
      });
    }

    const end: Hanger[] = [];
    for (const t of [0.22, 0.46, 0.7]) {
      const [x, yTop] = quadPoint(R_FAR_TOP, R_END_CTRL, R_END_ANCHOR, t);
      const yBot = R_FAR_BASE_Y + (R_END_ANCHOR[1] - R_FAR_BASE_Y) * t;
      end.push({
        x: Number(x.toFixed(1)),
        yTop: Number(yTop.toFixed(1)),
        yBot: Number(yBot.toFixed(1)),
        w: 0.85,
        op: 0.6,
      });
    }

    return { frontHangers: front, midHangers: mid, endHangers: end };
  }, []);

  const endCableD = `M ${R_FAR_TOP[0]} ${R_FAR_TOP[1]} Q ${R_END_CTRL[0]} ${R_END_CTRL[1]} ${R_END_ANCHOR[0]} ${R_END_ANCHOR[1]}`;
  const midCableD = `M ${R_NEAR_TOP[0]} ${R_NEAR_TOP[1]} Q ${R_MID_CTRL[0]} ${R_MID_CTRL[1]} ${R_FAR_TOP[0]} ${R_FAR_TOP[1]}`;
  const frontCableD = `M ${R_FRONT_ANCHOR[0]} ${R_FRONT_ANCHOR[1]} Q ${R_FRONT_CTRL[0]} ${R_FRONT_CTRL[1]} ${R_NEAR_TOP[0]} ${R_NEAR_TOP[1]}`;

  return (
    <g id="bridge-pylons-front">
      {/* 1. Дальний пролёт правого борта (идёт ЗА дальний пилон) */}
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
      <path
        d={endCableD}
        fill="none"
        stroke="#93c5fd"
        strokeWidth="2.1"
        opacity="0.82"
        strokeLinecap="round"
      />

      {/* 2. Правый дальний пилон (перекрывает дальний пролёт, но находится за средним) */}
      <g id="right-far-pylon">
        <polygon
          points={`${R_FAR_BASE_X - 6},${R_FAR_BASE_Y} ${R_FAR_BASE_X + 6},${R_FAR_BASE_Y} ${R_FAR_BASE_X + 8},${R_FAR_BASE_Y + 66} ${R_FAR_BASE_X - 8},${R_FAR_BASE_Y + 66}`}
          fill="#0b1121"
        />
        <line
          x1={R_FAR_BASE_X - 5}
          y1={R_FAR_BASE_Y}
          x2={R_FAR_BASE_X - 7}
          y2={R_FAR_BASE_Y + 66}
          stroke="#526ca1"
          strokeWidth="1.2"
          opacity="0.6"
        />
        <ellipse cx={R_FAR_BASE_X} cy={R_FAR_BASE_Y + 66} rx="13" ry="2.4" fill="#7dd3fc" opacity="0.22" />

        <polygon
          points={`${R_FAR_BASE_X - 6},${R_FAR_BASE_Y} ${R_FAR_BASE_X + 6},${R_FAR_BASE_Y} ${R_FAR_TOP[0] + 4},${R_FAR_TOP[1]} ${R_FAR_TOP[0] - 4},${R_FAR_TOP[1]}`}
          fill="#121b33"
        />
        <line
          x1={R_FAR_TOP[0] - 4}
          y1={R_FAR_TOP[1]}
          x2={R_FAR_BASE_X - 6}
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

      {/* 3. Средний пролёт правого борта (ПЕРЕД дальним пилоном, но ЗА ближним) */}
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
      <path
        d={midCableD}
        fill="none"
        stroke="#93c5fd"
        strokeWidth="2.8"
        opacity="0.88"
        strokeLinecap="round"
      />

      {/* 4. Правый ближний пилон (перекрывает средний пролёт, но находится за передним) */}
      <g id="right-near-pylon">
        <polygon
          points={`${R_NEAR_BASE_X - 12},${R_NEAR_BASE_Y} ${R_NEAR_BASE_X + 12},${R_NEAR_BASE_Y} ${R_NEAR_BASE_X + 15},${R_NEAR_BASE_Y + 116} ${R_NEAR_BASE_X - 15},${R_NEAR_BASE_Y + 116}`}
          fill="#0b1121"
        />
        <polygon
          points={`${R_NEAR_BASE_X + 12},${R_NEAR_BASE_Y} ${R_NEAR_BASE_X + 20},${R_NEAR_BASE_Y - 4} ${R_NEAR_BASE_X + 23},${R_NEAR_BASE_Y + 111} ${R_NEAR_BASE_X + 15},${R_NEAR_BASE_Y + 116}`}
          fill="#070a12"
        />
        <line
          x1={R_NEAR_BASE_X - 11}
          y1={R_NEAR_BASE_Y}
          x2={R_NEAR_BASE_X - 14}
          y2={R_NEAR_BASE_Y + 116}
          stroke="#647fb8"
          strokeWidth="1.8"
          opacity="0.72"
        />
        <ellipse cx={R_NEAR_BASE_X} cy={R_NEAR_BASE_Y + 116} rx="26" ry="4.2" fill="#7dd3fc" opacity="0.26" />

        <polygon
          points={`${R_NEAR_BASE_X - 11},${R_NEAR_BASE_Y} ${R_NEAR_BASE_X + 11},${R_NEAR_BASE_Y} ${R_NEAR_TOP[0] + 8},${R_NEAR_TOP[1]} ${R_NEAR_TOP[0] - 8},${R_NEAR_TOP[1]}`}
          fill="#141e38"
        />
        <polygon
          points={`${R_NEAR_BASE_X + 11},${R_NEAR_BASE_Y} ${R_NEAR_BASE_X + 18},${R_NEAR_BASE_Y - 3} ${R_NEAR_TOP[0] + 13},${R_NEAR_TOP[1]} ${R_NEAR_TOP[0] + 8},${R_NEAR_TOP[1]}`}
          fill="#080c17"
        />
        <line
          x1={R_NEAR_TOP[0] - 8}
          y1={R_NEAR_TOP[1]}
          x2={R_NEAR_BASE_X - 11}
          y2={R_NEAR_BASE_Y}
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

      {/* 5. Передний пролёт правого борта (ПЕРЕД ближним пилоном — ближе всех к зрителю) */}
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
      <path
        d={frontCableD}
        fill="none"
        stroke="#93c5fd"
        strokeWidth="3.4"
        opacity="0.94"
        strokeLinecap="round"
      />
    </g>
  );
}
