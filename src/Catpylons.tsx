import React, { useMemo } from 'react';

interface CableSeg {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  w: number;
  op: number;
}

export function leftRailX(y: number): number {
  return -278 + (484 - -278) * ((y - 1020) / (474 - 1020));
}

export function rightRailX(y: number): number {
  return 323 + (517 - 323) * ((y - 1020) / (474 - 1020));
}

function centerLineX(y: number): number {
  return 15 + (500 - 15) * ((y - 1020) / (474 - 1020));
}

function buildFan(
  axL: number,
  ayL: number,
  axR: number,
  ayR: number,
  ys: number[],
  w: number,
  op: number
): CableSeg[] {
  const out: CableSeg[] = [];
  for (const y of ys) {
    out.push({
      x1: Number(axL.toFixed(1)),
      y1: Number(ayL.toFixed(1)),
      x2: Number(leftRailX(y).toFixed(1)),
      y2: Number(y.toFixed(1)),
      w,
      op,
    });
    out.push({
      x1: Number(axR.toFixed(1)),
      y1: Number(ayR.toFixed(1)),
      x2: Number(rightRailX(y).toFixed(1)),
      y2: Number(y.toFixed(1)),
      w,
      op,
    });
  }
  return out;
}

export function CatBridgePylonsBack() {
  const farCables = useMemo(
    () => [
      ...buildFan(443, 412, 463, 414, [526, 517, 508, 500], 0.85, 0.44),
      ...buildFan(443, 412, 463, 414, [576, 566, 556, 546], 0.95, 0.5),
    ],
    []
  );

  const nearBackCables = useMemo(
    () => buildFan(272, 344, 336, 354, [662, 642, 622, 603, 585, 568], 1.45, 0.58),
    []
  );

  return (
    <g id="bridge-pylons-back">
      {/* Подводные опоры (быки) дальнего пилона */}
      <polygon points="366,556 381,556 383,626 364,626" fill="#0d1529" />
      <line x1="367" y1="556" x2="365" y2="626" stroke="#4f6799" strokeWidth="1.2" opacity="0.6" />
      <ellipse cx="373.5" cy="626" rx="14" ry="2.6" fill="#7dd3fc" opacity="0.22" />

      <polygon points="484,562 499,562 501,632 482,632" fill="#0a1020" />
      <ellipse cx="491.5" cy="632" rx="14" ry="2.6" fill="#7dd3fc" opacity="0.22" />

      {/* Подводные опоры (быки) ближнего пилона */}
      <polygon points="75,770 107,770 111,884 71,884" fill="#0e162b" />
      <line x1="76" y1="770" x2="72" y2="884" stroke="#647fb8" strokeWidth="1.8" opacity="0.72" />
      <ellipse cx="91" cy="884" rx="28" ry="4.4" fill="#7dd3fc" opacity="0.26" />

      <polygon points="402,800 434,800 438,914 398,914" fill="#090f1f" />
      <line x1="403" y1="800" x2="399" y2="914" stroke="#4c6496" strokeWidth="1.5" opacity="0.55" />
      <ellipse cx="418" cy="914" rx="28" ry="4.4" fill="#7dd3fc" opacity="0.26" />

      {/* Левая (дальняя по перспективе) нога дальнего пилона */}
      <polygon points="366,556 378,556 446,406 438,406" fill="#141e38" />
      <line x1="366" y1="556" x2="438" y2="406" stroke="#6d88c4" strokeWidth="1.3" opacity="0.72" />

      {/* Левая (дальняя по перспективе) нога ближнего пилона */}
      <polygon points="75,770 102,770 282,336 264,336" fill="#16213d" />
      <line x1="75" y1="770" x2="264" y2="336" stroke="#7aa2f7" strokeWidth="2.1" opacity="0.8" />
      <line x1="102" y1="770" x2="282" y2="336" stroke="#4a649c" strokeWidth="1.2" opacity="0.55" />

      {/* Ванты дальнего пилона */}
      {farCables.map((c, idx) => (
        <line
          key={`fc-${idx}`}
          x1={c.x1}
          y1={c.y1}
          x2={c.x2}
          y2={c.y2}
          stroke="#93c5fd"
          strokeWidth={c.w}
          opacity={c.op}
          strokeLinecap="round"
        />
      ))}

      {/* Задний веер вант ближнего пилона */}
      {nearBackCables.map((c, idx) => (
        <line
          key={`nbc-${idx}`}
          x1={c.x1}
          y1={c.y1}
          x2={c.x2}
          y2={c.y2}
          stroke="#bae6fd"
          strokeWidth={c.w}
          opacity={c.op}
          strokeLinecap="round"
        />
      ))}
    </g>
  );
}

export function CatBridgePylonsFront() {
  const nearFrontCables = useMemo(
    () => buildFan(272, 344, 336, 354, [870, 838, 807, 777, 748, 720], 1.65, 0.7),
    []
  );

  // Контрольная точка оси полотна на глубине ближнего пилона (y ≈ 735): centerLineX(735) ≈ 268
  const _axisCheck = centerLineX(735);
  void _axisCheck;

  return (
    <g id="bridge-pylons-front">
      {/* Дальний пилон (правая нога, ригель и вершина поверх дальнего полотна) */}
      <g id="far-pylon-cap">
        <polygon points="498,562 486,562 458,408 466,408" fill="#10182e" />
        <line x1="486" y1="562" x2="458" y2="408" stroke="#6d88c4" strokeWidth="1.2" opacity="0.65" />
        <polygon points="438,402 466,405 466,416 438,413" fill="#192545" stroke="#627db8" strokeWidth="1" />
        <polygon points="419,446 476,451 476,459 419,454" fill="#141e38" />
        <line x1="443" y1="402" x2="443" y2="390" stroke="#6d88c4" strokeWidth="1.4" strokeLinecap="round" />
        <line x1="461" y1="405" x2="461" y2="393" stroke="#6d88c4" strokeWidth="1.4" strokeLinecap="round" />
        <circle cx="443" cy="389" r="3.4" fill="#ff3b5c" opacity="0.35" className="nc-blink-a" />
        <circle cx="443" cy="389" r="1.8" fill="#ff3b5c" className="nc-blink-a" />
        <circle cx="461" cy="392" r="3.4" fill="#ff3b5c" opacity="0.35" className="nc-blink-a" />
        <circle cx="461" cy="392" r="1.8" fill="#ff3b5c" className="nc-blink-a" />
      </g>

      {/* Передний веер вант ближнего пилона */}
      {nearFrontCables.map((c, idx) => (
        <line
          key={`nfc-${idx}`}
          x1={c.x1}
          y1={c.y1}
          x2={c.x2}
          y2={c.y2}
          stroke="#bae6fd"
          strokeWidth={c.w}
          opacity={c.op}
          strokeLinecap="round"
        />
      ))}

      {/* Ближний пилон: правая (передняя) нога накрывает правый край полотна и уходит в реку */}
      <g id="near-pylon-cap">
        <polygon points="432,800 405,800 324,344 342,344" fill="#121b33" />
        <polygon points="432,800 441,796 349,344 342,344" fill="#080c17" />
        <line x1="405" y1="800" x2="324" y2="344" stroke="#7aa2f7" strokeWidth="2" opacity="0.75" />

        {/* Верхняя портальная перемычка с наклоном в перспективу */}
        <polygon points="264,328 342,340 344,358 262,346" fill="#192545" stroke="#6c8cd1" strokeWidth="1.3" />

        {/* Средняя поперечная балка (ригель) портала */}
        <polygon points="212,462 364,484 366,500 210,478" fill="#16213d" />
        <line x1="212" y1="462" x2="364" y2="484" stroke="#7aa2f7" strokeWidth="1.6" opacity="0.78" />
        <line x1="210" y1="478" x2="366" y2="500" stroke="#080c17" strokeWidth="2" />

        {/* Шпили и авиационные сигнальные огни */}
        <line x1="274" y1="330" x2="274" y2="306" stroke="#7aa2f7" strokeWidth="2.2" strokeLinecap="round" />
        <line x1="332" y1="338" x2="332" y2="314" stroke="#7aa2f7" strokeWidth="2.2" strokeLinecap="round" />
        <circle cx="274" cy="304" r="5.5" fill="#ff3b5c" opacity="0.38" className="nc-blink-b" />
        <circle cx="274" cy="304" r="2.8" fill="#ff3b5c" className="nc-blink-b" />
        <circle cx="332" cy="312" r="5.5" fill="#ff3b5c" opacity="0.38" className="nc-blink-b" />
        <circle cx="332" cy="312" r="2.8" fill="#ff3b5c" className="nc-blink-b" />
      </g>
    </g>
  );
}
