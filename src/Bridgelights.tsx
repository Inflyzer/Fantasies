import React, { useMemo } from 'react';
import { TOWERS, MAIN_CABLES, buildGoldenGateHangers, type TowerSpec } from './Bridgegears';

function renderTower(t: TowerSpec) {
  const { id, baseY, topY, leftX, rightX, legW, deckY, sideOff, scale } = t;
  const totalH = baseY - topY;
  const spanW = rightX - leftX + legW;

  const strut1Y = topY + totalH * 0.14;
  const strut2Y = topY + totalH * 0.32;
  const strut3Y = topY + totalH * 0.5;
  const strutH = Math.max(4, 11 * scale);

  const pierPad = Math.max(5, 14 * scale);
  const pierH = Math.max(12, 34 * scale);
  const beaconR = Math.max(1.5, 3.2 * scale);

  return (
    <g key={id} id={`gg-tower-${id}`}>
      {/* Бетонные основания-быки в реке с отражением и рябью */}
      <g opacity={0.42}>
        <ellipse cx={leftX + legW / 2} cy={baseY + pierH * 0.65} rx={legW * 1.3} ry={pierH * 0.55} fill="#070d1c" />
        <ellipse cx={rightX + legW / 2} cy={baseY + pierH * 0.65} rx={legW * 1.3} ry={pierH * 0.55} fill="#070d1c" />
      </g>

      <ellipse
        cx={leftX + legW / 2}
        cy={baseY + pierH * 0.18}
        rx={legW * 1.65}
        ry={Math.max(2.2, 5.2 * scale)}
        fill="none"
        stroke="#7dd3fc"
        strokeWidth={Math.max(0.8, 1.5 * scale)}
        opacity={0.45}
      />
      <ellipse
        cx={rightX + legW / 2}
        cy={baseY + pierH * 0.18}
        rx={legW * 1.65}
        ry={Math.max(2.2, 5.2 * scale)}
        fill="none"
        stroke="#7dd3fc"
        strokeWidth={Math.max(0.8, 1.5 * scale)}
        opacity={0.45}
      />

      {/* Бетонный фундамент левой и правой опоры */}
      <rect
        x={leftX - pierPad * 0.5}
        y={baseY - pierH * 0.7}
        width={legW + pierPad}
        height={pierH}
        rx={2 * scale}
        fill="#1e293b"
      />
      <rect
        x={leftX + legW}
        y={baseY - pierH * 0.7}
        width={sideOff}
        height={pierH}
        fill="#0f172a"
      />

      <rect
        x={rightX - pierPad * 0.5}
        y={baseY - pierH * 0.7}
        width={legW + pierPad}
        height={pierH}
        rx={2 * scale}
        fill="#1e293b"
      />
      <rect
        x={rightX + legW}
        y={baseY - pierH * 0.7}
        width={sideOff}
        height={pierH}
        fill="#0f172a"
      />

      {/* Подводная перемычка под мостом */}
      <rect
        x={leftX}
        y={deckY + 4 * scale}
        width={spanW}
        height={Math.max(4, 10 * scale)}
        fill="#591c16"
      />

      {/* Левая стойка пилона (фасад + боковая грань) */}
      <rect x={leftX} y={topY} width={legW} height={baseY - topY - pierH * 0.65} fill="url(#ggTowerMain)" />
      <polygon
        points={`${leftX + legW},${topY} ${leftX + legW + sideOff},${topY + sideOff * 0.5} ${leftX + legW + sideOff},${baseY - pierH * 0.65} ${leftX + legW},${baseY - pierH * 0.65}`}
        fill="url(#ggTowerShade)"
      />
      {/* Тёплый блик на левой грани со стороны Сатурна */}
      <line
        x1={leftX + legW - 1}
        y1={topY + 4}
        x2={leftX + legW - 1}
        y2={deckY}
        stroke="#fdba74"
        strokeWidth={Math.max(0.8, 1.8 * scale)}
        opacity={0.55}
      />

      {/* Правая стойка пилона (фасад + боковая грань) */}
      <rect x={rightX} y={topY} width={legW} height={baseY - topY - pierH * 0.65} fill="url(#ggTowerMain)" />
      <polygon
        points={`${rightX + legW},${topY} ${rightX + legW + sideOff},${topY + sideOff * 0.5} ${rightX + legW + sideOff},${baseY - pierH * 0.65} ${rightX + legW},${baseY - pierH * 0.65}`}
        fill="url(#ggTowerShade)"
      />
      <line
        x1={rightX + legW - 1}
        y1={topY + 4}
        x2={rightX + legW - 1}
        y2={deckY}
        stroke="#fdba74"
        strokeWidth={Math.max(0.8, 1.8 * scale)}
        opacity={0.62}
      />

      {/* Ступенчатые секции ар-деко по высоте стоек */}
      {[0.22, 0.42, 0.62].map((ratio, idx) => {
        const sy = topY + totalH * ratio;
        const inset = (idx + 1) * 1.4 * scale;
        return (
          <React.Fragment key={idx}>
            <rect
              x={leftX + inset}
              y={sy}
              width={Math.max(2, legW - inset * 2)}
              height={Math.max(2, 4 * scale)}
              fill="#7c2d12"
              opacity={0.75}
            />
            <rect
              x={rightX + inset}
              y={sy}
              width={Math.max(2, legW - inset * 2)}
              height={Math.max(2, 4 * scale)}
              fill="#7c2d12"
              opacity={0.75}
            />
          </React.Fragment>
        );
      })}

      {/* Горизонтальные портальные перемычки между башнями над дорогой */}
      {[strut1Y, strut2Y, strut3Y].map((sy, idx) => (
        <g key={idx}>
          <rect x={leftX + legW * 0.2} y={sy} width={spanW - legW * 0.4} height={strutH} fill="url(#ggTowerMain)" />
          <rect
            x={leftX + legW * 0.2}
            y={sy + strutH * 0.72}
            width={spanW - legW * 0.4}
            height={strutH * 0.28}
            fill="#45120d"
          />
          <line
            x1={leftX + legW * 0.3}
            y1={sy + 1}
            x2={rightX + legW * 0.7}
            y2={sy + 1}
            stroke="#fed7aa"
            strokeWidth={Math.max(0.6, 1.2 * scale)}
            opacity={0.45}
          />
        </g>
      ))}

      {/* Тёплая архитектурная подсветка снизу вверх от полотна моста */}
      <polygon
        points={`${leftX + 1},${deckY} ${leftX + legW - 1},${deckY} ${leftX + legW * 0.7},${topY + totalH * 0.2} ${leftX + legW * 0.3},${topY + totalH * 0.2}`}
        fill="url(#ggUplight)"
      />
      <polygon
        points={`${rightX + 1},${deckY} ${rightX + legW - 1},${deckY} ${rightX + legW * 0.7},${topY + totalH * 0.2} ${rightX + legW * 0.3},${topY + totalH * 0.2}`}
        fill="url(#ggUplight)"
      />

      {/* Навершия и красные сигнальные маячки на вершинах пилонов */}
      <rect x={leftX + legW * 0.2} y={topY - 5 * scale} width={legW * 0.6} height={5 * scale} fill="#9a3412" />
      <rect x={rightX + legW * 0.2} y={topY - 5 * scale} width={legW * 0.6} height={5 * scale} fill="#9a3412" />

      <circle cx={leftX + legW / 2} cy={topY - 7 * scale} r={beaconR * 2.1} fill="#ff3b5c" opacity={0.35} className="nc-blink-a" />
      <circle cx={leftX + legW / 2} cy={topY - 7 * scale} r={beaconR} fill="#ff3b5c" className="nc-blink-a" />

      <circle cx={rightX + legW / 2} cy={topY - 7 * scale} r={beaconR * 2.1} fill="#ff3b5c" opacity={0.35} className="nc-blink-b" />
      <circle cx={rightX + legW / 2} cy={topY - 7 * scale} r={beaconR} fill="#ff3b5c" className="nc-blink-b" />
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

      {/* Вертикальные ванты-подвесы */}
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

      {/* Главные несущие тросы */}
      <g id="gg-main-cables" fill="none" strokeLinecap="round">
        <path d={MAIN_CABLES.leftApproach} stroke="#c94a34" strokeWidth="4.2" opacity="0.92" />
        <path d={MAIN_CABLES.leftMain} stroke="#c94a34" strokeWidth="3.6" opacity="0.9" />
        <path d={MAIN_CABLES.leftFarApproach} stroke="#9a3412" strokeWidth="2.1" opacity="0.82" />

        <path d={MAIN_CABLES.rightApproach} stroke="#e05a3e" strokeWidth="4.2" opacity="0.95" />
        <path d={MAIN_CABLES.rightMain} stroke="#e05a3e" strokeWidth="3.6" opacity="0.92" />
        <path d={MAIN_CABLES.rightFarApproach} stroke="#a63626" strokeWidth="2.1" opacity="0.85" />
      </g>

      {/* Дальний и ближний пилоны в стиле ар-деко */}
      {renderTower(TOWERS[1])}
      {renderTower(TOWERS[0])}
    </g>
  );
}
