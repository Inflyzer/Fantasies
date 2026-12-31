import React, { useMemo } from 'react';
import {
  PORTALS,
  MAIN_CABLES,
  buildGoldenGateHangers,
  type LegSpec,
  type PortalSpec,
} from './Bridgegears';

function renderPierAndLeg(leg: LegSpec, isLeft: boolean, blinkClass: string) {
  const { x, deckY, topY, waterY, width, sideOff, scale } = leg;
  const totalH = waterY - topY;
  const pierPad = Math.max(4, 15 * scale);
  const pierH = Math.max(10, 34 * scale);
  const pierTopY = waterY - pierH * 0.72;
  const beaconR = Math.max(1.4, 3.3 * scale);
  const capH = Math.max(2, 5.5 * scale);

  return (
    <g>
      <ellipse
        cx={x + width * 0.5}
        cy={waterY + pierH * 0.62}
        rx={width * 1.25}
        ry={pierH * 0.52}
        fill="#060b18"
        opacity={0.46}
      />
      <ellipse
        cx={x + width * 0.5}
        cy={waterY + pierH * 0.16}
        rx={width * 1.65}
        ry={Math.max(2.0, 5.0 * scale)}
        fill="none"
        stroke="#7dd3fc"
        strokeWidth={Math.max(0.7, 1.4 * scale)}
        opacity={0.44}
      />

      <rect
        x={x - pierPad * 0.5}
        y={pierTopY}
        width={width + pierPad}
        height={pierH}
        rx={2 * scale}
        fill="#1e293b"
      />
      <polygon
        points={`${x + width + pierPad * 0.5},${pierTopY} ${x + width + pierPad * 0.5 + sideOff},${pierTopY + sideOff * 0.4} ${x + width + pierPad * 0.5 + sideOff},${pierTopY + pierH + sideOff * 0.4} ${x + width + pierPad * 0.5},${pierTopY + pierH}`}
        fill="#0f172a"
      />

      <rect
        x={x}
        y={topY}
        width={width}
        height={pierTopY - topY}
        fill="url(#ggTowerMain)"
      />
      <polygon
        points={`${x + width},${topY} ${x + width + sideOff},${topY + sideOff * 0.45} ${x + width + sideOff},${pierTopY} ${x + width},${pierTopY}`}
        fill="url(#ggTowerShade)"
      />

      <line
        x1={x + width - 0.8}
        y1={topY + 3 * scale}
        x2={x + width - 0.8}
        y2={deckY}
        stroke="#fdba74"
        strokeWidth={Math.max(0.7, 1.7 * scale)}
        opacity={isLeft ? 0.52 : 0.62}
      />

      {[0.2, 0.38, 0.56].map((ratio, idx) => {
        const sy = topY + totalH * ratio;
        const inset = (idx + 1) * 1.2 * scale;
        return (
          <rect
            key={idx}
            x={x + inset}
            y={sy}
            width={Math.max(2, width - inset * 2)}
            height={Math.max(1.8, 3.8 * scale)}
            fill="#691f16"
            opacity={0.78}
          />
        );
      })}

      <polygon
        points={`${x + 1},${deckY} ${x + width - 1},${deckY} ${x + width * 0.72},${topY + (deckY - topY) * 0.18} ${x + width * 0.28},${topY + (deckY - topY) * 0.18}`}
        fill="url(#ggUplight)"
      />

      <rect
        x={x + width * 0.18}
        y={topY - capH}
        width={width * 0.64}
        height={capH}
        fill="#9a3412"
      />
      <circle
        cx={x + width * 0.5}
        cy={topY - capH - 2 * scale}
        r={beaconR * 2.1}
        fill="#ff3b5c"
        opacity={0.35}
        className={blinkClass}
      />
      <circle
        cx={x + width * 0.5}
        cy={topY - capH - 2 * scale}
        r={beaconR}
        fill="#ff3b5c"
        className={blinkClass}
      />
    </g>
  );
}

function renderPortal(p: PortalSpec) {
  const { id, left, right } = p;
  const avgScale = (left.scale + right.scale) * 0.5;
  const strutH = Math.max(3.5, 11.5 * avgScale);

  const lX1 = left.x + left.width * 0.25;
  const rX2 = right.x + right.width * 0.75;

  const hL = left.deckY - left.topY;
  const hR = right.deckY - right.topY;

  return (
    <g key={id} id={`gg-portal-${id}`}>
      <polygon
        points={`${left.x},${left.deckY + 2 * left.scale} ${right.x + right.width},${right.deckY + 2 * right.scale} ${right.x + right.width},${right.deckY + 11 * right.scale} ${left.x},${left.deckY + 11 * left.scale}`}
        fill="#4f1712"
      />

      {renderPierAndLeg(right, false, 'nc-blink-b')}
      {renderPierAndLeg(left, true, 'nc-blink-a')}

      {[0.16, 0.38, 0.6].map((ratio, idx) => {
        const yL = left.topY + hL * ratio;
        const yR = right.topY + hR * ratio;
        const shL = strutH * (left.scale / avgScale);
        const shR = strutH * (right.scale / avgScale);

        return (
          <g key={idx}>
            <polygon
              points={`${lX1},${yL} ${rX2},${yR} ${rX2},${yR + shR} ${lX1},${yL + shL}`}
              fill="url(#ggTowerMain)"
            />
            <polygon
              points={`${lX1},${yL + shL * 0.72} ${rX2},${yR + shR * 0.72} ${rX2},${yR + shR} ${lX1},${yL + shL}`}
              fill="#3d100b"
            />
            <line
              x1={lX1}
              y1={yL + 0.8}
              x2={rX2}
              y2={yR + 0.8}
              stroke="#fed7aa"
              strokeWidth={Math.max(0.6, 1.3 * avgScale)}
              opacity={0.48}
            />
          </g>
        );
      })}
    </g>
  );
}

export function BridgeGoldenGateStructure() {
  const hangers = useMemo(() => buildGoldenGateHangers(), []);

  return (
    <g id="golden-gate-structure">
      <defs>
        <linearGradient id="ggTowerMain" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#7c281e" />
          <stop offset="55%" stopColor="#a63626" />
          <stop offset="100%" stopColor="#c94a34" />
        </linearGradient>

        <linearGradient id="ggTowerShade" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#4a1611" />
          <stop offset="100%" stopColor="#2b0c09" />
        </linearGradient>

        <linearGradient id="ggUplight" x1="0%" y1="100%" x2="0%" y2="0%">
          <stop offset="0%" stopColor="#ffbe55" stopOpacity="0.48" />
          <stop offset="55%" stopColor="#fb923c" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#fb923c" stopOpacity="0" />
        </linearGradient>
      </defs>

      <g id="gg-hangers" stroke="#d97757">
        {hangers.map((h, i) => (
          <line
            key={i}
            x1={h.x}
            y1={h.y1}
            x2={h.x}
            y2={h.y2}
            strokeWidth={h.strokeWidth}
            opacity={h.opacity}
          />
        ))}
      </g>

      <g id="gg-main-cables" fill="none" strokeLinecap="round">
        {MAIN_CABLES.map((c, idx) => {
          const d = `M ${c.p0[0]},${c.p0[1]} Q ${c.p1[0]},${c.p1[1]} ${c.p2[0]},${c.p2[1]}`;
          return (
            <path
              key={idx}
              d={d}
              stroke={c.color}
              strokeWidth={c.width}
              opacity={c.opacity}
            />
          );
        })}
      </g>

      {renderPortal(PORTALS[1])}
      {renderPortal(PORTALS[0])}
    </g>
  );
}
