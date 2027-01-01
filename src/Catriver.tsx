import React from 'react';
import { SHORE_LAMPS, BEACONS, RIPPLES, BEAM_CAPS_A, BEAM_CAPS_B } from './Catriverdata';
import { CatCargoShip } from './Catcargo';
import { CatLinerShip } from './Catliner';
import { CatYachtShip } from './Catyacht';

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

      <CatCargoShip />
      <CatLinerShip />
      <CatYachtShip />
    </g>
  );
}
