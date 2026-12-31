import React, { useMemo } from 'react';

interface PylonSpec {
  id: string;
  xCenter: number;
  baseY: number;
  topY: number;
  halfWidthBottom: number;
  halfWidthTop: number;
  waterY: number;
  pierHalfW: number;
  beaconR: number;
}

const LEFT_NEAR: PylonSpec = {
  id: 'L1',
  xCenter: 108,
  baseY: 734,
  topY: 572,
  halfWidthBottom: 7.5,
  halfWidthTop: 5.2,
  waterY: 792,
  pierHalfW: 11.5,
  beaconR: 2.3,
};

const RIGHT_NEAR: PylonSpec = {
  id: 'R1',
  xCenter: 422,
  baseY: 734,
  topY: 572,
  halfWidthBottom: 7.5,
  halfWidthTop: 5.2,
  waterY: 792,
  pierHalfW: 11.5,
  beaconR: 2.3,
};

const LEFT_FAR: PylonSpec = {
  id: 'L2',
  xCenter: 344,
  baseY: 568,
  topY: 488,
  halfWidthBottom: 4.2,
  halfWidthTop: 3.0,
  waterY: 604,
  pierHalfW: 6.5,
  beaconR: 1.5,
};

const RIGHT_FAR: PylonSpec = {
  id: 'R2',
  xCenter: 484,
  baseY: 568,
  topY: 488,
  halfWidthBottom: 4.2,
  halfWidthTop: 3.0,
  waterY: 604,
  pierHalfW: 6.5,
  beaconR: 1.5,
};

interface CablePt {
  x: number;
  y: number;
  halfW: number;
}

function quadBezierPt(
  p0: [number, number],
  p1: [number, number],
  p2: [number, number],
  t: number
): [number, number] {
  const mt = 1 - t;
  return [
    mt * mt * p0[0] + 2 * mt * t * p1[0] + t * t * p2[0],
    mt * mt * p0[1] + 2 * mt * t * p1[1] + t * t * p2[1],
  ];
}

function sampleSpanTapered(
  p0: [number, number],
  p1: [number, number],
  p2: [number, number],
  wStart: number,
  wEnd: number,
  steps: number
): CablePt[] {
  const pts: CablePt[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const [x, y] = quadBezierPt(p0, p1, p2, t);
    const w = wStart + (wEnd - wStart) * t;
    pts.push({ x, y, halfW: w / 2 });
  }
  return pts;
}

function ribbonPolygon(pts: CablePt[], shiftX = 0, shiftY = 0, scaleHalfW = 1): string {
  const topSide: string[] = [];
  const botSide: string[] = [];

  for (let i = 0; i < pts.length; i++) {
    const cur = pts[i];
    const prev = pts[Math.max(0, i - 1)];
    const next = pts[Math.min(pts.length - 1, i + 1)];
    const dx = next.x - prev.x;
    const dy = next.y - prev.y;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    const hw = cur.halfW * scaleHalfW;

    topSide.push(`${(cur.x + shiftX + nx * hw).toFixed(2)},${(cur.y + shiftY + ny * hw).toFixed(2)}`);
    botSide.push(`${(cur.x + shiftX - nx * hw).toFixed(2)},${(cur.y + shiftY - ny * hw).toFixed(2)}`);
  }

  return [...topSide, ...botSide.reverse()].join(' ');
}

interface HangerItem {
  x: number;
  yTop: number;
  yBot: number;
  width: number;
  opacity: number;
}

function buildHangersForSpan(
  p0: [number, number],
  p1: [number, number],
  p2: [number, number],
  deckStart: [number, number],
  deckEnd: [number, number],
  count: number,
  wStart: number,
  wEnd: number,
  opStart: number,
  opEnd: number
): HangerItem[] {
  const items: HangerItem[] = [];
  for (let i = 1; i <= count; i++) {
    const t = i / (count + 1);
    const [cx, cy] = quadBezierPt(p0, p1, p2, t);
    const ratio = (cx - deckStart[0]) / (deckEnd[0] - deckStart[0]);
    const dy = deckStart[1] + (deckEnd[1] - deckStart[1]) * ratio;
    if (dy > cy + 2) {
      items.push({
        x: cx,
        yTop: cy,
        yBot: dy,
        width: Number((wStart + (wEnd - wStart) * t).toFixed(2)),
        opacity: Number((opStart + (opEnd - opStart) * t).toFixed(2)),
      });
    }
  }
  return items;
}

function PylonTower({ p }: { p: PylonSpec }) {
  const { xCenter, baseY, topY, halfWidthBottom, halfWidthTop, waterY, pierHalfW, beaconR } = p;
  const xBL = xCenter - halfWidthBottom;
  const xBR = xCenter + halfWidthBottom;
  const xTL = xCenter - halfWidthTop;
  const xTR = xCenter + halfWidthTop;

  const y1 = topY + (baseY - topY) * 0.34;
  const y2 = topY + (baseY - topY) * 0.68;
  const w1 = halfWidthTop + (halfWidthBottom - halfWidthTop) * 0.34;
  const w2 = halfWidthTop + (halfWidthBottom - halfWidthTop) * 0.68;

  const capH = Math.max(4, halfWidthTop * 1.15);

  return (
    <g>
      <ellipse
        cx={xCenter + 4}
        cy={waterY + 3}
        rx={pierHalfW * 2.1}
        ry={Math.max(2.5, pierHalfW * 0.42)}
        fill="#ffd166"
        opacity="0.22"
      />
      <polygon
        points={`${xCenter - pierHalfW},${baseY - 4} ${xCenter},${baseY - 4} ${xCenter},${waterY} ${xCenter - pierHalfW * 1.15},${waterY}`}
        fill="#080d1a"
      />
      <polygon
        points={`${xCenter},${baseY - 4} ${xCenter + pierHalfW},${baseY - 4} ${xCenter + pierHalfW * 1.15},${waterY} ${xCenter},${waterY}`}
        fill="#1e2c4a"
      />
      <line
        x1={xCenter + pierHalfW}
        y1={baseY - 4}
        x2={xCenter + pierHalfW * 1.15}
        y2={waterY}
        stroke="#7da0d6"
        strokeWidth="1.2"
        opacity="0.65"
      />

      <polygon
        points={`${xBL},${baseY} ${xCenter},${baseY} ${xCenter},${topY} ${xTL},${topY}`}
        fill="#0c1324"
      />
      <polygon
        points={`${xCenter},${baseY} ${xBR},${baseY} ${xTR},${topY} ${xCenter},${topY}`}
        fill="#243559"
      />

      <line
        x1={xBR}
        y1={baseY}
        x2={xTR}
        y2={topY}
        stroke="#9bb8f2"
        strokeWidth={Math.max(1.1, halfWidthTop * 0.34)}
        opacity="0.82"
      />

      <line
        x1={xCenter - w1}
        y1={y1}
        x2={xCenter + w1}
        y2={y1}
        stroke="#3c5285"
        strokeWidth={Math.max(1.4, halfWidthTop * 0.42)}
      />
      <line
        x1={xCenter - w2}
        y1={y2}
        x2={xCenter + w2}
        y2={y2}
        stroke="#3c5285"
        strokeWidth={Math.max(1.4, halfWidthTop * 0.42)}
      />

      <rect
        x={xTL - 2.2}
        y={topY - capH}
        width={halfWidthTop + 2.2}
        height={capH}
        rx="1.5"
        fill="#16213d"
      />
      <rect
        x={xCenter}
        y={topY - capH}
        width={halfWidthTop + 2.2}
        height={capH}
        rx="1.5"
        fill="#334875"
      />
      <rect
        x={xTL - 2.2}
        y={topY - capH}
        width={(halfWidthTop + 2.2) * 2}
        height={capH}
        rx="1.5"
        fill="none"
        stroke="#9bb8f2"
        strokeWidth="1"
        opacity="0.7"
      />

      <circle cx={xCenter} cy={topY - capH - 3.5} r={beaconR * 2.3} fill="#ff3b5c" opacity="0.35" className="nc-blink-a" />
      <circle cx={xCenter} cy={topY - capH - 3.5} r={beaconR} fill="#ff3b5c" className="nc-blink-a" />
    </g>
  );
}

function TaperedCable({ pts }: { pts: CablePt[] }) {
  const mainPoly = useMemo(() => ribbonPolygon(pts, 0, 0, 1), [pts]);
  const hlPoly = useMemo(() => ribbonPolygon(pts, 0.5, -0.5, 0.44), [pts]);

  return (
    <g>
      <polygon points={mainPoly} fill="#182442" />
      <polygon points={hlPoly} fill="#b8d0ff" opacity="0.88" />
    </g>
  );
}

function HangerGroup({ items }: { items: HangerItem[] }) {
  return (
    <g>
      {items.map((h, i) => (
        <line
          key={i}
          x1={h.x}
          y1={h.yTop}
          x2={h.x}
          y2={h.yBot}
          stroke="#a8c2f5"
          strokeWidth={h.width}
          opacity={h.opacity}
        />
      ))}
    </g>
  );
}

export function CatBridgePylonsBack() {
  const { leftFarPts, rightFarPts, leftFarHangers, rightFarHangers } = useMemo(() => {
    const l0: [number, number] = [344, 488];
    const l1: [number, number] = [426, 488];
    const l2: [number, number] = [481, 474];

    const r0: [number, number] = [484, 488];
    const r1: [number, number] = [504, 485];
    const r2: [number, number] = [519, 474];

    return {
      leftFarPts: sampleSpanTapered(l0, l1, l2, 2.0, 0.85, 16),
      rightFarPts: sampleSpanTapered(r0, r1, r2, 2.1, 0.9, 16),
      leftFarHangers: buildHangersForSpan(l0, l1, l2, [344, 568], [481, 474], 7, 1.15, 0.6, 0.65, 0.35),
      rightFarHangers: buildHangersForSpan(r0, r1, r2, [484, 568], [519, 474], 6, 1.25, 0.65, 0.78, 0.42),
    };
  }, []);

  return (
    <g id="bridge-pylons-back">
      <HangerGroup items={leftFarHangers} />
      <HangerGroup items={rightFarHangers} />
      <TaperedCable pts={leftFarPts} />
      <TaperedCable pts={rightFarPts} />

      <PylonTower p={LEFT_FAR} />
      <PylonTower p={RIGHT_FAR} />
    </g>
  );
}

export function CatBridgePylonsFront() {
  const {
    leftMidPts,
    rightMidPts,
    leftNearPts,
    rightNearPts,
    leftMidHangers,
    rightMidHangers,
    leftNearHangers,
    rightNearHangers,
  } = useMemo(() => {
    const lm0: [number, number] = [108, 572];
    const lm1: [number, number] = [235, 586];
    const lm2: [number, number] = [344, 488];

    const rm0: [number, number] = [422, 572];
    const rm1: [number, number] = [458, 574];
    const rm2: [number, number] = [484, 488];

    const ln0: [number, number] = [-115, 765];
    const ln1: [number, number] = [20, 742];
    const ln2: [number, number] = [108, 572];

    const rn0: [number, number] = [366, 895];
    const rn1: [number, number] = [402, 795];
    const rn2: [number, number] = [422, 572];

    return {
      leftMidPts: sampleSpanTapered(lm0, lm1, lm2, 3.4, 2.0, 22),
      rightMidPts: sampleSpanTapered(rm0, rm1, rm2, 3.5, 2.1, 22),
      leftNearPts: sampleSpanTapered(ln0, ln1, ln2, 5.4, 3.4, 20),
      rightNearPts: sampleSpanTapered(rn0, rn1, rn2, 5.6, 3.5, 20),
      leftMidHangers: buildHangersForSpan(lm0, lm1, lm2, [108, 734], [344, 568], 9, 1.75, 1.15, 0.72, 0.55),
      rightMidHangers: buildHangersForSpan(rm0, rm1, rm2, [422, 734], [484, 568], 8, 1.9, 1.25, 0.88, 0.68),
      leftNearHangers: buildHangersForSpan(ln0, ln1, ln2, [-140, 905], [108, 734], 5, 2.35, 1.75, 0.78, 0.65),
      rightNearHangers: buildHangersForSpan(rn0, rn1, rn2, [340, 1020], [422, 734], 5, 2.5, 1.9, 0.92, 0.78),
    };
  }, []);

  return (
    <g id="bridge-pylons-front">
      <HangerGroup items={leftMidHangers} />
      <HangerGroup items={rightMidHangers} />
      <TaperedCable pts={leftMidPts} />
      <TaperedCable pts={rightMidPts} />

      <PylonTower p={LEFT_NEAR} />
      <PylonTower p={RIGHT_NEAR} />

      <HangerGroup items={leftNearHangers} />
      <HangerGroup items={rightNearHangers} />
      <TaperedCable pts={leftNearPts} />
      <TaperedCable pts={rightNearPts} />
    </g>
  );
}
