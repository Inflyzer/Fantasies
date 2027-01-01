import React from 'react';
import { DARK_BODY, LIGHT_BODY } from './Cattraffic';

export interface VehicleRefMaps {
  carDarkRefs: React.MutableRefObject<Record<string, SVGGElement | null>>;
  carLightRefs: React.MutableRefObject<Record<string, SVGGElement | null>>;
  truckDarkRefs: React.MutableRefObject<Record<string, SVGGElement | null>>;
  truckLightRefs: React.MutableRefObject<Record<string, SVGGElement | null>>;
  busDarkRefs: React.MutableRefObject<Record<string, SVGGElement | null>>;
  busLightRefs: React.MutableRefObject<Record<string, SVGGElement | null>>;
}

interface Props {
  slotIndices: number[];
  refs: VehicleRefMaps;
}

export function CatBridgeCarsToward({ slotIndices, refs }: Props) {
  const towardLanes = ['lane1', 'lane2'] as const;

  return (
    <>
      {towardLanes.map((laneId) =>
        slotIndices.map((idx) => {
          const key = `${laneId}_${idx}`;
          return (
            <React.Fragment key={key}>
              <g ref={(el) => { refs.carDarkRefs.current[key] = el; }} style={{ opacity: 0, willChange: 'transform, opacity' }}>
                <polygon points="-10,-1 -7,-1 -35,34 -12,34" fill="url(#headlightCone)" />
                <polygon points="7,-1 10,-1 -10,34 13,34" fill="url(#headlightCone)" />
                <rect x="-13" y="-9" width="26" height="12" rx="3" fill={DARK_BODY} />
                <polygon points="-7.5,-15 7.5,-15 11,-8.5 -11,-8.5" fill="#7dd3fc" opacity="0.88" />
                <line x1="-5.5" y1="-13" x2="5.5" y2="-13" stroke="#e0f2fe" strokeWidth="1.2" opacity="0.9" strokeLinecap="round" />
                <circle cx="-8.5" cy="-2.5" r="5" fill="#ffffff" opacity="0.38" />
                <circle cx="-8.5" cy="-2.5" r="2.8" fill="#ffffff" />
                <circle cx="8.5" cy="-2.5" r="5" fill="#ffffff" opacity="0.38" />
                <circle cx="8.5" cy="-2.5" r="2.8" fill="#ffffff" />
              </g>

              <g ref={(el) => { refs.carLightRefs.current[key] = el; }} style={{ opacity: 0, willChange: 'transform, opacity' }}>
                <polygon points="-10,-1 -7,-1 -35,34 -12,34" fill="url(#headlightCone)" />
                <polygon points="7,-1 10,-1 -10,34 13,34" fill="url(#headlightCone)" />
                <rect x="-13" y="-9" width="26" height="12" rx="3" fill={LIGHT_BODY} />
                <polygon points="-7.5,-15 7.5,-15 11,-8.5 -11,-8.5" fill="#bae6fd" opacity="0.92" />
                <line x1="-5.5" y1="-13" x2="5.5" y2="-13" stroke="#ffffff" strokeWidth="1.2" opacity="0.95" strokeLinecap="round" />
                <circle cx="-8.5" cy="-2.5" r="5" fill="#ffffff" opacity="0.38" />
                <circle cx="-8.5" cy="-2.5" r="2.8" fill="#ffffff" />
                <circle cx="8.5" cy="-2.5" r="5" fill="#ffffff" opacity="0.38" />
                <circle cx="8.5" cy="-2.5" r="2.8" fill="#ffffff" />
              </g>

              <g ref={(el) => { refs.truckDarkRefs.current[key] = el; }} style={{ opacity: 0, willChange: 'transform, opacity' }}>
                <polygon points="-11.5,-1 -8.5,-1 -40,40 -14,40" fill="url(#headlightCone)" />
                <polygon points="8.5,-1 11.5,-1 -12,40 14,40" fill="url(#headlightCone)" />
                <rect x="-15" y="-32" width="30" height="35" rx="3" fill={DARK_BODY} />
                <rect x="-11.5" y="-23" width="23" height="9" rx="1.5" fill="#93c5fd" opacity="0.9" />
                <line x1="-9" y1="-20.5" x2="9" y2="-20.5" stroke="#eff6ff" strokeWidth="1.3" strokeLinecap="round" />
                <circle cx="-10" cy="-29.5" r="1.5" fill="#ffbe0b" />
                <circle cx="0" cy="-29.5" r="1.5" fill="#ffbe0b" />
                <circle cx="10" cy="-29.5" r="1.5" fill="#ffbe0b" />
                <circle cx="-10" cy="-2.5" r="5.5" fill="#fff9d6" opacity="0.4" />
                <circle cx="-10" cy="-2.5" r="3" fill="#fff9d6" />
                <circle cx="10" cy="-2.5" r="5.5" fill="#fff9d6" opacity="0.4" />
                <circle cx="10" cy="-2.5" r="3" fill="#fff9d6" />
              </g>

              <g ref={(el) => { refs.truckLightRefs.current[key] = el; }} style={{ opacity: 0, willChange: 'transform, opacity' }}>
                <polygon points="-11.5,-1 -8.5,-1 -40,40 -14,40" fill="url(#headlightCone)" />
                <polygon points="8.5,-1 11.5,-1 -12,40 14,40" fill="url(#headlightCone)" />
                <rect x="-15" y="-32" width="30" height="35" rx="3" fill={LIGHT_BODY} />
                <rect x="-11.5" y="-23" width="23" height="9" rx="1.5" fill="#bae6fd" opacity="0.94" />
                <line x1="-9" y1="-20.5" x2="9" y2="-20.5" stroke="#ffffff" strokeWidth="1.3" strokeLinecap="round" />
                <circle cx="-10" cy="-29.5" r="1.5" fill="#ffbe0b" />
                <circle cx="0" cy="-29.5" r="1.5" fill="#ffbe0b" />
                <circle cx="10" cy="-29.5" r="1.5" fill="#ffbe0b" />
                <circle cx="-10" cy="-2.5" r="5.5" fill="#ffffff" opacity="0.4" />
                <circle cx="-10" cy="-2.5" r="3" fill="#ffffff" />
                <circle cx="10" cy="-2.5" r="5.5" fill="#ffffff" opacity="0.4" />
                <circle cx="10" cy="-2.5" r="3" fill="#ffffff" />
              </g>

              <g ref={(el) => { refs.busDarkRefs.current[key] = el; }} style={{ opacity: 0, willChange: 'transform, opacity' }}>
                <polygon points="-11.5,-1 -8.5,-1 -40,40 -14,40" fill="url(#headlightCone)" />
                <polygon points="8.5,-1 11.5,-1 -12,40 14,40" fill="url(#headlightCone)" />
                <rect x="-15" y="-32" width="30" height="35" rx="3" fill={DARK_BODY} />
                <rect x="-11.5" y="-23" width="23" height="9" rx="1.5" fill="#93c5fd" opacity="0.9" />
                <line x1="-9" y1="-20.5" x2="9" y2="-20.5" stroke="#eff6ff" strokeWidth="1.3" strokeLinecap="round" />
                <circle cx="-10" cy="-29.5" r="1.5" fill="#ffbe0b" />
                <circle cx="0" cy="-29.5" r="1.5" fill="#ffbe0b" />
                <circle cx="10" cy="-29.5" r="1.5" fill="#ffbe0b" />
                <circle cx="-10" cy="-2.5" r="5.5" fill="#fff9d6" opacity="0.4" />
                <circle cx="-10" cy="-2.5" r="3" fill="#fff9d6" />
                <circle cx="10" cy="-2.5" r="5.5" fill="#fff9d6" opacity="0.4" />
                <circle cx="10" cy="-2.5" r="3" fill="#fff9d6" />
              </g>

              <g ref={(el) => { refs.busLightRefs.current[key] = el; }} style={{ opacity: 0, willChange: 'transform, opacity' }}>
                <polygon points="-11.5,-1 -8.5,-1 -40,40 -14,40" fill="url(#headlightCone)" />
                <polygon points="8.5,-1 11.5,-1 -12,40 14,40" fill="url(#headlightCone)" />
                <rect x="-15" y="-32" width="30" height="35" rx="3" fill={LIGHT_BODY} />
                <rect x="-11.5" y="-23" width="23" height="9" rx="1.5" fill="#bae6fd" opacity="0.94" />
                <line x1="-9" y1="-20.5" x2="9" y2="-20.5" stroke="#ffffff" strokeWidth="1.3" strokeLinecap="round" />
                <circle cx="-10" cy="-29.5" r="1.5" fill="#ffbe0b" />
                <circle cx="0" cy="-29.5" r="1.5" fill="#ffbe0b" />
                <circle cx="10" cy="-29.5" r="1.5" fill="#ffbe0b" />
                <circle cx="-10" cy="-2.5" r="5.5" fill="#ffffff" opacity="0.4" />
                <circle cx="-10" cy="-2.5" r="3" fill="#ffffff" />
                <circle cx="10" cy="-2.5" r="5.5" fill="#ffffff" opacity="0.4" />
                <circle cx="10" cy="-2.5" r="3" fill="#ffffff" />
              </g>
            </React.Fragment>
          );
        })
      )}
    </>
  );
}

export function CatBridgeCarsAway({ slotIndices, refs }: Props) {
  const awayLanes = ['lane3', 'lane4'] as const;

  return (
    <>
      {awayLanes.map((laneId) =>
        slotIndices.map((idx) => {
          const key = `${laneId}_${idx}`;
          return (
            <React.Fragment key={key}>
              <g ref={(el) => { refs.carDarkRefs.current[key] = el; }} style={{ opacity: 0, willChange: 'transform, opacity' }}>
                <rect x="-13" y="-9" width="26" height="12" rx="3" fill={DARK_BODY} />
                <polygon points="-7.5,-15 7.5,-15 11,-8.5 -11,-8.5" fill="#7dd3fc" opacity="0.88" />
                <line x1="-5.5" y1="-13" x2="5.5" y2="-13" stroke="#e0f2fe" strokeWidth="1.2" opacity="0.9" strokeLinecap="round" />
                <circle cx="-8.5" cy="-2.5" r="4.8" fill="#ff2a4b" opacity="0.35" />
                <circle cx="-8.5" cy="-2.5" r="2.6" fill="#ff2a4b" />
                <circle cx="8.5" cy="-2.5" r="4.8" fill="#ff2a4b" opacity="0.35" />
                <circle cx="8.5" cy="-2.5" r="2.6" fill="#ff2a4b" />
              </g>

              <g ref={(el) => { refs.carLightRefs.current[key] = el; }} style={{ opacity: 0, willChange: 'transform, opacity' }}>
                <rect x="-13" y="-9" width="26" height="12" rx="3" fill={LIGHT_BODY} />
                <polygon points="-7.5,-15 7.5,-15 11,-8.5 -11,-8.5" fill="#bae6fd" opacity="0.92" />
                <line x1="-5.5" y1="-13" x2="5.5" y2="-13" stroke="#ffffff" strokeWidth="1.2" opacity="0.95" strokeLinecap="round" />
                <circle cx="-8.5" cy="-2.5" r="4.8" fill="#ff2a4b" opacity="0.35" />
                <circle cx="-8.5" cy="-2.5" r="2.6" fill="#ff2a4b" />
                <circle cx="8.5" cy="-2.5" r="4.8" fill="#ff2a4b" opacity="0.35" />
                <circle cx="8.5" cy="-2.5" r="2.6" fill="#ff2a4b" />
              </g>

              <g ref={(el) => { refs.truckDarkRefs.current[key] = el; }} style={{ opacity: 0, willChange: 'transform, opacity' }}>
                <rect x="-15" y="-32" width="30" height="35" rx="3" fill={DARK_BODY} />
                <rect x="-12" y="-28" width="24" height="22" rx="1.5" fill={LIGHT_BODY} />
                <circle cx="-11" cy="-29.5" r="1.5" fill="#ff2a4b" />
                <circle cx="0" cy="-29.5" r="1.5" fill="#ff2a4b" />
                <circle cx="11" cy="-29.5" r="1.5" fill="#ff2a4b" />
                <circle cx="-10.5" cy="-2.5" r="5" fill="#ff2a4b" opacity="0.38" />
                <circle cx="-10.5" cy="-2.5" r="2.7" fill="#ff2a4b" />
                <circle cx="10.5" cy="-2.5" r="5" fill="#ff2a4b" opacity="0.38" />
                <circle cx="10.5" cy="-2.5" r="2.7" fill="#ff2a4b" />
              </g>

              <g ref={(el) => { refs.truckLightRefs.current[key] = el; }} style={{ opacity: 0, willChange: 'transform, opacity' }}>
                <rect x="-15" y="-32" width="30" height="35" rx="3" fill={LIGHT_BODY} />
                <rect x="-12" y="-28" width="24" height="22" rx="1.5" fill={DARK_BODY} />
                <circle cx="-11" cy="-29.5" r="1.5" fill="#ff2a4b" />
                <circle cx="0" cy="-29.5" r="1.5" fill="#ff2a4b" />
                <circle cx="11" cy="-29.5" r="1.5" fill="#ff2a4b" />
                <circle cx="-10.5" cy="-2.5" r="5" fill="#ff2a4b" opacity="0.38" />
                <circle cx="-10.5" cy="-2.5" r="2.7" fill="#ff2a4b" />
                <circle cx="10.5" cy="-2.5" r="5" fill="#ff2a4b" opacity="0.38" />
                <circle cx="10.5" cy="-2.5" r="2.7" fill="#ff2a4b" />
              </g>

              <g ref={(el) => { refs.busDarkRefs.current[key] = el; }} style={{ opacity: 0, willChange: 'transform, opacity' }}>
                <rect x="-15" y="-32" width="30" height="35" rx="3" fill={DARK_BODY} />
                <rect x="-11.5" y="-27" width="23" height="14" rx="2" fill="#7dd3fc" opacity="0.88" />
                <line x1="-8.5" y1="-24.5" x2="8.5" y2="-24.5" stroke="#e0f2fe" strokeWidth="1.3" opacity="0.9" strokeLinecap="round" />
                <circle cx="-11" cy="-29.5" r="1.5" fill="#ff2a4b" />
                <circle cx="0" cy="-29.5" r="1.5" fill="#ff2a4b" />
                <circle cx="11" cy="-29.5" r="1.5" fill="#ff2a4b" />
                <circle cx="-10.5" cy="-2.5" r="5" fill="#ff2a4b" opacity="0.38" />
                <circle cx="-10.5" cy="-2.5" r="2.7" fill="#ff2a4b" />
                <circle cx="10.5" cy="-2.5" r="5" fill="#ff2a4b" opacity="0.38" />
                <circle cx="10.5" cy="-2.5" r="2.7" fill="#ff2a4b" />
              </g>

              <g ref={(el) => { refs.busLightRefs.current[key] = el; }} style={{ opacity: 0, willChange: 'transform, opacity' }}>
                <rect x="-15" y="-32" width="30" height="35" rx="3" fill={LIGHT_BODY} />
                <rect x="-11.5" y="-27" width="23" height="14" rx="2" fill="#bae6fd" opacity="0.92" />
                <line x1="-8.5" y1="-24.5" x2="8.5" y2="-24.5" stroke="#ffffff" strokeWidth="1.3" opacity="0.95" strokeLinecap="round" />
                <circle cx="-11" cy="-29.5" r="1.5" fill="#ff2a4b" />
                <circle cx="0" cy="-29.5" r="1.5" fill="#ff2a4b" />
                <circle cx="11" cy="-29.5" r="1.5" fill="#ff2a4b" />
                <circle cx="-10.5" cy="-2.5" r="5" fill="#ff2a4b" opacity="0.38" />
                <circle cx="-10.5" cy="-2.5" r="2.7" fill="#ff2a4b" />
                <circle cx="10.5" cy="-2.5" r="5" fill="#ff2a4b" opacity="0.38" />
                <circle cx="10.5" cy="-2.5" r="2.7" fill="#ff2a4b" />
              </g>
            </React.Fragment>
          );
        })
      )}
    </>
  );
}
