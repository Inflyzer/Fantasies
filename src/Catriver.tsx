import React from 'react';

const SHORE_LAMPS: [number, string, number][] = [
  [8,'#ffe89e',488],[26,'#fff3b0',494],[44,'#ffbe0b',492],[62,'#fff3b0',493],[80,'#ffe89e',496],
  [98,'#ffe89e',498],[116,'#ffe89e',488],[134,'#ffd166',494],[152,'#ffd166',498],[170,'#fff3b0',493],
  [188,'#ffe89e',499],[206,'#fff3b0',497],[224,'#fff3b0',486],[242,'#ffbe0b',487],[260,'#ffe89e',498],
  [278,'#ffd166',492],[296,'#ffbe0b',485],[314,'#ffd166',499],[332,'#ffe89e',496],[350,'#ffd166',487],
  [368,'#ffe89e',494],[386,'#fff3b0',493],[404,'#fff3b0',488],[422,'#ffbe0b',485],[440,'#ffd166',495],
  [458,'#ffbe0b',487],[476,'#fff3b0',493],[530,'#ffbe0b',499],[548,'#fff3b0',499],[566,'#ffbe0b',499],
  [584,'#fff3b0',493],[602,'#ffe89e',489],[620,'#fff3b0',498],[638,'#ffd166',490],[656,'#ffe89e',494],
  [674,'#fff3b0',495],[692,'#fff3b0',489],[710,'#ffe89e',487],[728,'#ffe89e',498],[746,'#ffe89e',491],
  [764,'#ffe89e',489],[782,'#ffd166',491],[800,'#ffbe0b',496],[818,'#fff3b0',496],[836,'#fff3b0',493],
  [854,'#ffbe0b',486],[872,'#ffbe0b',499],[890,'#ffd166',492],[908,'#fff3b0',497],[926,'#ffbe0b',492],
  [944,'#ffd166',496],[962,'#ffe89e',496],[980,'#ffe89e',492]
];

const BEACONS: [number, string][] = [
  [55,'#ff3b5c'],[165,'#4cc9f0'],[290,'#ff3b5c'],[415,'#4cc9f0'],
  [565,'#ff3b5c'],[685,'#4cc9f0'],[845,'#ff3b5c'],[955,'#4cc9f0']
];

const RIPPLES: [number, number, number, number, string][] = [
  [306,662,55,2.8,'#4ea8de'],[549,493,20,1.6,'#fff3b0'],[796,772,78,3.5,'#fff3b0'],
  [115,496,21,1.6,'#72efdd'],[615,827,90,3.9,'#4ea8de'],[358,769,78,3.5,'#4ea8de'],
  [143,606,44,2.4,'#72efdd'],[776,598,42,2.3,'#4ea8de'],[323,587,40,2.2,'#ffd166'],
  [149,761,76,3.5,'#4ea8de'],[673,552,33,2.0,'#ffd166'],[500,633,49,2.6,'#ffd166'],
  [136,732,70,3.2,'#ffd166'],[722,810,86,3.8,'#4ea8de'],[141,615,46,2.4,'#72efdd'],
  [481,682,60,2.9,'#fff3b0'],[655,779,80,3.6,'#ffd166'],[236,808,86,3.8,'#72efdd'],
  [96,770,78,3.5,'#fff3b0'],[257,504,23,1.7,'#fff3b0'],[290,607,44,2.4,'#72efdd'],
  [577,546,31,2.0,'#4ea8de'],[81,524,27,1.8,'#4ea8de'],[499,551,32,2.0,'#4ea8de'],
  [525,764,77,3.5,'#fff3b0'],[638,653,54,2.7,'#ffd166'],[610,625,48,2.5,'#fff3b0'],
  [472,821,89,3.9,'#fff3b0'],[113,739,71,3.3,'#4ea8de'],[898,541,30,1.9,'#fff3b0'],
  [430,827,90,3.9,'#fff3b0'],[278,649,53,2.7,'#fff3b0'],[693,488,19,1.6,'#ffd166'],
  [390,753,74,3.4,'#fff3b0'],[293,592,41,2.3,'#fff3b0'],[144,736,71,3.3,'#72efdd'],
  [338,569,36,2.1,'#ffd166'],[492,546,31,2.0,'#72efdd'],[541,637,50,2.6,'#fff3b0'],
  [487,612,45,2.4,'#72efdd'],[811,629,49,2.5,'#4ea8de'],[763,632,49,2.6,'#fff3b0'],
  [571,716,67,3.1,'#fff3b0'],[910,652,53,2.7,'#fff3b0'],[64,698,63,3.0,'#fff3b0'],
  [82,868,88,3.8,'#4ea8de'],[520,875,92,3.9,'#fff3b0'],[860,865,86,3.8,'#ffd166'],
  [410,895,94,4.0,'#72efdd'],[715,890,90,3.9,'#fff3b0']
];

const BEAM_CAPS_A: [number, number, number, number, string, number][] = [
  [742, 488, 17, 3.6, '#fffdf2', 0.85],
  [766, 514, 21, 4.4, '#ffe89e', 0.82],
  [732, 544, 25, 5.2, '#fffdf2', 0.88],
  [774, 578, 29, 6.0, '#ffd166', 0.8],
  [724, 616, 33, 6.8, '#fffdf2', 0.86],
  [782, 658, 37, 7.6, '#ffe89e', 0.82],
  [712, 704, 42, 8.6, '#fffdf2', 0.85],
  [792, 754, 47, 9.6, '#ffd166', 0.78],
  [698, 808, 52, 10.6, '#ffe89e', 0.8],
  [802, 864, 56, 11.4, '#fffdf2', 0.75],
];

const BEAM_CAPS_B: [number, number, number, number, string, number][] = [
  [760, 500, 19, 4.0, '#ffe89e', 0.82],
  [735, 528, 23, 4.8, '#fffdf2', 0.86],
  [770, 560, 27, 5.6, '#ffe89e', 0.84],
  [726, 596, 31, 6.4, '#fffdf2', 0.88],
  [780, 636, 35, 7.2, '#ffd166', 0.8],
  [716, 680, 40, 8.2, '#fffdf2', 0.86],
  [788, 728, 45, 9.2, '#ffe89e', 0.82],
  [704, 780, 50, 10.2, '#fffdf2', 0.82],
  [796, 836, 54, 11.0, '#ffd166', 0.76],
];

export function CatRiverLayer() {
  return (
    <g id="river">
      <rect x="0" y="474" width="1000" height="546" fill="url(#riverGrad)" />
      <polygon points="695,474 805,474 912,1020 588,1020" fill="url(#moonReflection)" className="nc-moon-water" />

      <g id="saturn-beam-whitecaps">
        <g className="nc-beam-caps-a">
          {BEAM_CAPS_A.map(([cx, cy, rx, ry, fill, op], i) => (
            <ellipse key={i} cx={cx} cy={cy} rx={rx} ry={ry} fill={fill} opacity={op} />
          ))}
        </g>
        <g className="nc-beam-caps-b">
          {BEAM_CAPS_B.map(([cx, cy, rx, ry, fill, op], i) => (
            <ellipse key={i} cx={cx} cy={cy} rx={rx} ry={ry} fill={fill} opacity={op} />
          ))}
        </g>
      </g>

      <g id="shoreline-lights">
        <rect x="0" y="467" width="1000" height="7" fill="#070b19" />
        <line x1="0" y1="471.5" x2="1000" y2="471.5" stroke="#ffd166" strokeWidth="1.2" opacity="0.45" />
        {SHORE_LAMPS.map(([x, col, y2], i) => (
          <React.Fragment key={i}>
            <line x1={x} y1="471" x2={x} y2="462" stroke="#253663" strokeWidth="1.2" />
            <circle cx={x} cy="462" r="4.2" fill={col} opacity="0.24" />
            <circle cx={x} cy="462" r="1.5" fill="#fffdf2" />
            <line x1={x} y1="475" x2={x} y2={y2} stroke={col} strokeWidth="1.4" strokeDasharray="2.5,2" opacity="0.45" />
          </React.Fragment>
        ))}
        {BEACONS.map(([x, col], i) => (
          <React.Fragment key={i}>
            <circle cx={x} cy="469.5" r="2.2" fill={col} className="nc-blink-b" />
            <line x1={x} y1="474" x2={x} y2="486" stroke={col} strokeWidth="1.2" opacity="0.38" />
          </React.Fragment>
        ))}
      </g>

      <g className="nc-ripples">
        {RIPPLES.map(([x, y, w, h, fill], i) => (
          <rect key={i} x={x} y={y} width={w} height={h} rx="2" fill={fill} opacity="0.38" />
        ))}
      </g>

      <g className="nc-ship-right">
        <g transform="translate(0, 545)">
          <ellipse cx="75" cy="24" rx="88" ry="4" fill="#72efdd" opacity="0.22" />
          <polygon points="10,12 140,12 128,24 22,24" fill="#10182b" />
          <line x1="15" y1="15" x2="135" y2="15" stroke="#ff6b6b" strokeWidth="1.5" />
          <rect x="30" y="4" width="82" height="8" rx="1.5" fill="#dce6ff" />
          <rect x="45" y="-3" width="48" height="7" rx="1" fill="#b8c7eb" />
          <rect x="62" y="-10" width="10" height="7" fill="#e63946" />
          {[35,44,53,62,71,80,89,98].map((wx) => (
            <rect key={wx} x={wx} y="6" width="5" height="3" fill="#ffd166" />
          ))}
          <circle cx="67" cy="-13" r="3.8" fill="#fff3b0" opacity="0.35" />
          <circle cx="67" cy="-13" r="2" fill="#fff3b0" />
          <circle cx="136" cy="12" r="2" fill="#4cc9f0" />
        </g>
      </g>

      <g className="nc-ship-left">
        <g transform="translate(0, 610) scale(1.2)">
          <ellipse cx="65" cy="22" rx="75" ry="3.5" fill="#90e0ef" opacity="0.2" />
          <polygon points="5,11 125,11 115,22 16,22" fill="#0d1526" />
          <rect x="24" y="2" width="76" height="9" rx="2" fill="#e2eafc" />
          <rect x="38" y="-5" width="44" height="7" rx="1.5" fill="#abc4ff" />
          {[30,41,52,63,74,85].map((wx) => (
            <rect key={wx} x={wx} y="5" width="6" height="3" fill="#ffbe0b" />
          ))}
          <circle cx="10" cy="11" r="2.2" fill="#ff4d6d" />
        </g>
      </g>
    </g>
  );
}
