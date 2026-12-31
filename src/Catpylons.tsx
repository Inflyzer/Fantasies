import React, { useMemo } from 'react';

interface Hanger {
  x: number;
  yTop: number;
  yBot: number;
  w: number;
  op: number;
}

function leftRailX(y: number): number {
  return -282 + (482 - -282) * ((y - 1020) / (474 - 1020));
}

function rightRailX(y: number): number {
  return 326 + (519 - 326) * ((y - 1020) / (474 - 1020));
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

function buildHangers(
  p0: [number, number],
  p1: [number, number],
  p2: [number, number],
  ts: number[],
  w: number,
  op: number
): Hanger[] {
  return ts.map((t) => {
    const [x, yTop] = quadPoint(p0, p1, p2, t);
    const [_, yBot] = quadPoint([p0[0], p0[1]], [(p0[0] + p2[0]) / 2, (p0[1] + p2[1]) / 2], [p2[0], p2[1]], t);
    void _;
    return {
      x: Number(x.toFixed(1)),
      yTop: Number(yTop.toFixed(1)),
      yBot: Number(yBot.toFixed(1)),
      w,
      op,
    };
  });
}

// Координаты бортов моста в опорных сечениях (глубина ближнего и дальнего пролётов)
// Левый борт: y=760 -> x=96, y=560 -> x=376
// Правый борт: y=795 -> x=406, y=575 -> x=483

const L_NEAR_TOP: [number, number] = [88, 395];
const L_FAR_TOP: [number, number] = [372, 422];
const L_FRONT_ANCHOR: [number, number] = [-260, 1005];
const L_END_ANCHOR: [number, number] = [482, 474];

const L_FRONT_CTRL: [number, number] = [-85, 845];
const L_MID_CTRL: [number, number] = [235, 558];
const L_END_CTRL: [number, number] = [432, 466];

const R_NEAR_TOP: [number, number] = [414, 418];
const R_FAR_TOP: [number, number] = [487, 434];
const R_FRONT_ANCHOR: [number, number] = [332, 1005];
const R_END_ANCHOR: [number, number] = [519, 474];

const R_FRONT_CTRL: [number, number] = [376, 865];
const R_MID_CTRL: [number, number] = [454, 578];
const R_END_CTRL: [number, number] = [505, 470];

export function CatBridgePylonsBack() {
  const leftMidHangers = useMemo(() => {
    const segs: Hanger[] = [];
    const steps = [0.12, 0.24, 0.36, 0.48, 0.6, 0.72, 0.84, 0.93];
    for (const t of steps) {
      const [x, yTop] = quadPoint(L_NEAR_TOP, L_MID_CTRL, L_FAR_TOP, t);
      const yBot = 760 + (560 - 760) * t;
      segs.push({
        x: Number(x.toFixed(1)),
        yTop: Number(yTop.toFixed(1)),
        yBot: Number(yBot.toFixed(1)),
        w: Number((1.4 - t * 0.5).toFixed(2)),
        op: 0.68,
      });
    }
    return segs;
  }, []);

  const leftFrontHangers = useMemo(() => {
    const segs: Hanger[] = [];
    const steps = [0.22, 0.38, 0.53, 0.67, 0.8, 0.91];
    for (const t of steps) {
      const [x, yTop] = quadPoint(L_FRONT_ANCHOR, L_FRONT_CTRL, L_NEAR_TOP, t);
      const yBot = 1005 + (760 - 1005) * t;
      segs.push({
        x: Number(x.toFixed(1)),
        yTop: Number(yTop.toFixed(1)),
        yBot: Number(yBot.toFixed(1)),
        w: Number((1.8 - t * 0.35).toFixed(2)),
        op: 0.75,
      });
    }
    return segs;
  }, []);

  const leftEndHangers = useMemo(() => {
    const segs: Hanger[] = [];
    const steps = [0.22, 0.45, 0.68];
    for (const t of steps) {
      const [x, yTop] = quadPoint(L_FAR_TOP, L_END_CTRL, L_END_ANCHOR, t);
      const yBot = 560 + (474 - 560) * t;
      segs.push({
        x: Number(x.toFixed(1)),
        yTop: Number(yTop.toFixed(1)),
        yBot: Number(yBot.toFixed(1)),
        w: 0.85,
        op: 0.55,
      });
    }
    return segs;
  }, []);

  void buildHangers;
  void leftRailX;

  return (
    <g id="bridge-pylons-back">
      {/* Подводные опоры (быки) левого борта, уходящие в реку */}
      <polygon points="366,558 378,558 380,624 364,624" fill="#0d1529" />
      <line x1="367" y1="558" x2="365" y2="624" stroke="#526ca1" strokeWidth="1.2" opacity="0.6" />
      <ellipse cx="372" cy="624" rx="13" ry="2.4" fill="#7dd3fc" opacity="0.22" />

      <polygon points="76,758 100,758 103,876 73,876" fill="#0e162b" />
      <line x1="77" y1="758" x2="74" y2="876" stroke="#647fb8" strokeWidth="1.8" opacity="0.72" />
      <ellipse cx="88" cy="876" rx="25" ry="4" fill="#7dd3fc" opacity="0.26" />

      {/* Левый дальний пилон (строго вертикальная стойка за левым отбойником) */}
      <polygon points="366,558 377,558 376,422 368,422" fill="#141e38" />
      <line x1="368" y1="422" x2="366" y2="558" stroke="#6d88c4" strokeWidth="1.3" opacity="0.72" />
      <rect x="366" y="418" width="12" height="5" rx="1.5" fill="#1e2d52" stroke="#6d88c4" strokeWidth="0.9" />
      <line x1="372" y1="418" x2="372" y2="407" stroke="#6d88c4" strokeWidth="1.3" strokeLinecap="round" />
      <circle cx="372" cy="406" r="3.2" fill="#ff3b5c" opacity="0.35" className="nc-blink-a" />
      <circle cx="372" cy="406" r="1.7" fill="#ff3b5c" className="nc-blink-a" />

      {/* Левый ближний пилон (строго вертикальная стойка за левым отбойником) */}
      <polygon points="76,758 98,758 96,395 80,395" fill="#16213d" />
      <polygon points="98,758 104,755 101,395 96,395" fill="#090e1c" />
      <line x1="80" y1="395" x2="76" y2="758" stroke="#7aa2f7" strokeWidth="2" opacity="0.8" />
      <rect x="77" y="389" width="24" height="8" rx="2" fill="#1d2b4f" stroke="#7aa2f7" strokeWidth="1.1" />
      <line x1="88" y1="389" x2="88" y2="368" stroke="#7aa2f7" strokeWidth="2" strokeLinecap="round" />
      <circle cx="88" cy="366" r="5" fill="#ff3b5c" opacity="0.38" className="nc-blink-b" />
      <circle cx="88" cy="366" r="2.6" fill="#ff3b5c" className="nc-blink-b" />

      {/* Левые вертикальные подвесы */}
      {[...leftFrontHangers, ...leftMidHangers, ...leftEndHangers].map((h, idx) => (
        <line
          key={`lh-${idx}`}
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

      {/* Левый несущий трос (три плавные дуги через вершины левых пилонов) */}
      <path
        d={`M ${L_FRONT_ANCHOR[0]} ${L_FRONT_ANCHOR[1]} Q ${L_FRONT_CTRL[0]} ${L_FRONT_CTRL[1]} ${L_NEAR_TOP[0]} ${L_NEAR_TOP[1]}`}
        fill="none"
        stroke="#93c5fd"
        strokeWidth="3.6"
        opacity="0.88"
        strokeLinecap="round"
      />
      <path
        d={`M ${L_NEAR_TOP[0]} ${L_NEAR_TOP[1]} Q ${L_MID_CTRL[0]} ${L_MID_CTRL[1]} ${L_FAR_TOP[0]} ${L_FAR_TOP[1]}`}
        fill="none"
        stroke="#93c5fd"
        strokeWidth="3"
        opacity="0.84"
        strokeLinecap="round"
      />
      <path
        d={`M ${L_FAR_TOP[0]} ${L_FAR_TOP[1]} Q ${L_END_CTRL[0]} ${L_END_CTRL[1]} ${L_END_ANCHOR[0]} ${L_END_ANCHOR[1]}`}
        fill="none"
        stroke="#93c5fd"
        strokeWidth="1.9"
        opacity="0.72"
        strokeLinecap="round"
      />
    </g>
  );
}

export function CatBridgePylonsFront() {
  const rightMidHangers = useMemo(() => {
    const segs: Hanger[] = [];
    const steps = [0.12, 0.24, 0.36, 0.48, 0.6, 0.72, 0.84, 0.93];
    for (const t of steps) {
      const [x, yTop] = quadPoint(R_NEAR_TOP, R_MID_CTRL, R_FAR_TOP, t);
      const yBot = 795 + (575 - 795) * t;
      segs.push({
        x: Number(x.toFixed(1)),
        yTop: Number(yTop.toFixed(1)),
        yBot: Number(yBot.toFixed(1)),
        w: Number((1.4 - t * 0.5).toFixed(2)),
        op: 0.72,
      });
    }
    return segs;
  }, []);

  const rightFrontHangers = useMemo(() => {
    const segs: Hanger[] = [];
    const steps = [0.22, 0.38, 0.53, 0.67, 0.8, 0.91];
    for (const t of steps) {
      const [x, yTop] = quadPoint(R_FRONT_ANCHOR, R_FRONT_CTRL, R_NEAR_TOP, t);
      const yBot = 1005 + (795 - 1005) * t;
      segs.push({
        x: Number(x.toFixed(1)),
        yTop: Number(yTop.toFixed(1)),
        yBot: Number(yBot.toFixed(1)),
        w: Number((1.8 - t * 0.35).toFixed(2)),
        op: 0.78,
      });
    }
    return segs;
  }, []);

  const rightEndHangers = useMemo(() => {
    const segs: Hanger[] = [];
    const steps = [0.22, 0.45, 0.68];
    for (const t of steps) {
      const [x, yTop] = quadPoint(R_FAR_TOP, R_END_CTRL, R_END_ANCHOR, t);
      const yBot = 575 + (474 - 575) * t;
      segs.push({
        x: Number(x.toFixed(1)),
        yTop: Number(yTop.toFixed(1)),
        yBot: Number(yBot.toFixed(1)),
        w: 0.85,
        op: 0.58,
      });
    }
    return segs;
  }, []);

  void rightRailX;

  return (
    <g id="bridge-pylons-front">
      {/* Правые вертикальные подвесы */}
      {[...rightFrontHangers, ...rightMidHangers, ...rightEndHangers].map((h, idx) => (
        <line
          key={`rh-${idx}`}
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

      {/* Правый несущий трос (три плавные дуги вдоль правого борта моста) */}
      <path
        d={`M ${R_FRONT_ANCHOR[0]} ${R_FRONT_ANCHOR[1]} Q ${R_FRONT_CTRL[0]} ${R_FRONT_CTRL[1]} ${R_NEAR_TOP[0]} ${R_NEAR_TOP[1]}`}
        fill="none"
        stroke="#93c5fd"
        strokeWidth="3.6"
        opacity="0.9"
        strokeLinecap="round"
      />
      <path
        d={`M ${R_NEAR_TOP[0]} ${R_NEAR_TOP[1]} Q ${R_MID_CTRL[0]} ${R_MID_CTRL[1]} ${R_FAR_TOP[0]} ${R_FAR_TOP[1]}`}
        fill="none"
        stroke="#93c5fd"
        strokeWidth="3"
        opacity="0.86"
        strokeLinecap="round"
      />
      <path
        d={`M ${R_FAR_TOP[0]} ${R_FAR_TOP[1]} Q ${R_END_CTRL[0]} ${R_END_CTRL[1]} ${R_END_ANCHOR[0]} ${R_END_ANCHOR[1]}`}
        fill="none"
        stroke="#93c5fd"
        strokeWidth="1.9"
        opacity="0.74"
        strokeLinecap="round"
      />

      {/* Правый дальний пилон с быком в воде */}
      <g id="right-far-pylon">
        <polygon points="482,575 494,575 496,642 480,642" fill="#0b1121" />
        <line x1="483" y1="575" x2="481" y2="642" stroke="#526ca1" strokeWidth="1.2" opacity="0.6" />
        <ellipse cx="488" cy="642" rx="13" ry="2.4" fill="#7dd3fc" opacity="0.22" />

        <polygon points="482,575 493,575 491,434 483,434" fill="#121b33" />
        <line x1="483" y1="434" x2="482" y2="575" stroke="#6d88c4" strokeWidth="1.3" opacity="0.72" />
        <rect x="481" y="430" width="12" height="5" rx="1.5" fill="#1e2d52" stroke="#6d88c4" strokeWidth="0.9" />
        <line x1="487" y1="430" x2="487" y2="419" stroke="#6d88c4" strokeWidth="1.3" strokeLinecap="round" />
        <circle cx="487" cy="418" r="3.2" fill="#ff3b5c" opacity="0.35" className="nc-blink-a" />
        <circle cx="487" cy="418" r="1.7" fill="#ff3b5c" className="nc-blink-a" />
      </g>

      {/* Правый ближний пилон с быком в воде */}
      <g id="right-near-pylon">
        <polygon points="402,795 426,795 429,916 399,916" fill="#0b1121" />
        <polygon points="426,795 435,791 438,910 429,916" fill="#070a12" />
        <line x1="403" y1="795" x2="400" y2="916" stroke="#647fb8" strokeWidth="1.8" opacity="0.72" />
        <ellipse cx="416" cy="916" rx="26" ry="4.2" fill="#7dd3fc" opacity="0.26" />

        <polygon points="402,795 424,795 422,418 406,418" fill="#141e38" />
        <polygon points="424,795 431,792 428,418 422,418" fill="#080c17" />
        <line x1="406" y1="418" x2="402" y2="795" stroke="#7aa2f7" strokeWidth="2" opacity="0.8" />
        <rect x="403" y="412" width="24" height="8" rx="2" fill="#1d2b4f" stroke="#7aa2f7" strokeWidth="1.1" />
        <line x1="414" y1="412" x2="414" y2="391" stroke="#7aa2f7" strokeWidth="2" strokeLinecap="round" />
        <circle cx="414" cy="389" r="5" fill="#ff3b5c" opacity="0.38" className="nc-blink-b" />
        <circle cx="414" cy="389" r="2.6" fill="#ff3b5c" className="nc-blink-b" />
      </g>
    </g>
  );
}
