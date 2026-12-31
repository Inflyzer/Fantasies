import React from 'react';
import { CatBgSkyscrapers } from './Catbgcity';
import { FG_BLDS, FG_SPIRES, FG_W1, FG_W2 } from './Catfgdata';
import { FG_W3, FG_W4 } from './Catfgdata2';
import { CatRiverLayer } from './Catriver';

export function CatCityLayer() {
  return (
    <g id="city">
      <CatBgSkyscrapers />
      <rect x="0" y="385" width="1000" height="90" fill="#ffd166" opacity="0.06" />

      {FG_BLDS.map(([x, y, w, h, fill], i) => (
        <rect key={i} x={x} y={y} width={w} height={h} fill={fill} />
      ))}

      {FG_SPIRES.map(([x, y1, y2, hasLight], i) => (
        <React.Fragment key={i}>
          <line x1={x} y1={y1} x2={x} y2={y2} stroke="#1c2c59" strokeWidth="2" />
          {hasLight && (
            <circle cx={x} cy={y2} r="1.8" fill="#ff3b5c" className="nc-blink-a" />
          )}
        </React.Fragment>
      ))}

      <g fill="#ffeaa7" opacity="0.85">
        {FG_W1.map(([x, y], i) => <rect key={i} x={x} y={y} width="3.5" height="5" />)}
      </g>
      <g fill="#ffd166" opacity="0.85">
        {FG_W2.map(([x, y], i) => <rect key={i} x={x} y={y} width="3.5" height="5" />)}
      </g>
      <g fill="#ffb703" opacity="0.85">
        {FG_W3.map(([x, y], i) => <rect key={i} x={x} y={y} width="3.5" height="5" />)}
      </g>
      <g fill="#8ecae6" opacity="0.85">
        {FG_W4.map(([x, y], i) => <rect key={i} x={x} y={y} width="3.5" height="5" />)}
      </g>

      <CatRiverLayer />
    </g>
  );
}
