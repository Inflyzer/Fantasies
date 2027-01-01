import React, { useEffect, useMemo, useRef } from 'react';
import {
  CatBridgePylonsBack,
  CatBridgePylonsBackBottom,
  CatBridgePylonsFront,
  CatBridgePylonsFrontBottom,
} from './Catpylons';
import {
  CatBridgeLampsLeft,
  CatBridgeLampsCenter,
  CatBridgeLampsRight,
} from './Catlamps';
import {
  CatBridgeCarsToward,
  CatBridgeCarsAway,
} from './Catcars';
import { CatYachtShip } from './Catyacht';
import {
  SLOTS_PER_LANE,
  LANES,
  type VehicleState,
  easeProgress,
  buildPerspectiveDashes,
  createInitialTrafficState,
  stepTrafficSimulation,
} from './Cattraffic';

export function CatBridgeLayer() {
  const carDarkRefs = useRef<Record<string, SVGGElement | null>>({});
  const carLightRefs = useRef<Record<string, SVGGElement | null>>({});
  const truckDarkRefs = useRef<Record<string, SVGGElement | null>>({});
  const truckLightRefs = useRef<Record<string, SVGGElement | null>>({});
  const busDarkRefs = useRef<Record<string, SVGGElement | null>>({});
  const busLightRefs = useRef<Record<string, SVGGElement | null>>({});

  const laneMarkings = useMemo(() => {
    const leftDashes = buildPerspectiveDashes(-138, 1020, 491, 474);
    const rightDashes = buildPerspectiveDashes(173, 1020, 509, 474);
    return [...leftDashes, ...rightDashes];
  }, []);

  useEffect(() => {
    let rafId = 0;
    const states = createInitialTrafficState(performance.now() / 1000);

    const hideAllForSlot = (key: string) => {
      const a = carDarkRefs.current[key];
      const b = carLightRefs.current[key];
      const c = truckDarkRefs.current[key];
      const d = truckLightRefs.current[key];
      const e = busDarkRefs.current[key];
      const f = busLightRefs.current[key];
      if (a) a.style.opacity = '0';
      if (b) b.style.opacity = '0';
      if (c) c.style.opacity = '0';
      if (d) d.style.opacity = '0';
      if (e) e.style.opacity = '0';
      if (f) f.style.opacity = '0';
    };

    const getActiveEl = (key: string, v: VehicleState) => {
      if (v.kind === 'bus') {
        return v.isLight ? busLightRefs.current[key] : busDarkRefs.current[key];
      }
      if (v.kind === 'truck') {
        return v.isLight ? truckLightRefs.current[key] : truckDarkRefs.current[key];
      }
      return v.isLight ? carLightRefs.current[key] : carDarkRefs.current[key];
    };

    const tick = (nowMs: number) => {
      const t = nowMs / 1000;
      stepTrafficSimulation(states, t);

      for (const lane of LANES) {
        const list = states[lane.id];
        for (let i = 0; i < SLOTS_PER_LANE; i++) {
          const key = `${lane.id}_${i}`;
          const v = list[i];

          if (!v.active) {
            hideAllForSlot(key);
            continue;
          }

          const rawU = (t - v.startTime) / v.duration;
          const p = easeProgress(rawU, lane.dir);
          const x = lane.startX + (lane.endX - lane.startX) * p;
          const y = lane.startY + (lane.endY - lane.startY) * p;
          const scale = lane.startScale + (lane.endScale - lane.startScale) * p;

          let alpha = 1;
          if (lane.dir === 'away') {
            if (rawU > 0.9) alpha = Math.max(0, 1 - (rawU - 0.9) / 0.1);
          } else {
            if (rawU < 0.08) alpha = Math.max(0, rawU / 0.08);
          }

          hideAllForSlot(key);
          const activeEl = getActiveEl(key, v);
          if (activeEl) {
            activeEl.style.opacity = alpha.toFixed(3);
            activeEl.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) scale(${scale.toFixed(4)})`;
          }
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  const slotIndices = useMemo(
    () => Array.from({ length: SLOTS_PER_LANE }, (_, i) => i),
    []
  );

  const vehicleRefs = {
    carDarkRefs,
    carLightRefs,
    truckDarkRefs,
    truckLightRefs,
    busDarkRefs,
    busLightRefs,
  };

  return (
    <g id="bridge">
      <defs>
        <linearGradient id="headlightCone" x1="65%" y1="0%" x2="25%" y2="100%">
          <stop offset="0%" stopColor="#fff8d6" stopOpacity="0.45" />
          <stop offset="45%" stopColor="#fff3b0" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#fff3b0" stopOpacity="0" />
        </linearGradient>

        <filter id="asphaltGrain" x="0%" y="0%" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.95" numOctaves="2" seed="7" result="grain" />
          <feColorMatrix type="saturate" values="0" in="grain" result="grayGrain" />
          <feComponentTransfer in="grayGrain" result="softGrain">
            <feFuncA type="linear" slope="0.065" />
          </feComponentTransfer>
        </filter>
      </defs>

      <CatBridgePylonsBackBottom />
      <CatBridgePylonsFrontBottom />

      <CatYachtShip />

      <polygon points="180,765 215,765 220,1020 175,1020" fill="#0b1121" />
      <polygon points="325,765 360,765 365,1020 320,1020" fill="#080d1a" />
      <polygon points="320,635 342,635 345,705 317,705" fill="#0b1121" />
      <polygon points="410,635 432,635 435,705 407,705" fill="#080d1a" />
      <polygon points="412,545 426,545 428,592 410,592" fill="#0b1121" />
      <polygon points="466,545 480,545 482,592 464,592" fill="#080d1a" />

      <polygon points="-316,1020 480,474 522,474 373,1020" fill="#0c1222" />
      <polygon points="-300,1020 482,474 520,474 351,1020" fill="url(#bridgeRoad)" />
      <polygon points="-300,1020 482,474 520,474 351,1020" fill="#ffffff" filter="url(#asphaltGrain)" />

      <polygon points="-314,1020 -278,1020 484,474 480,474" fill="#4f6499" />
      <polygon points="323,1020 353,1020 521,474 517,474" fill="#3f5280" />

      <polygon points="8,1020 22,1020 501,474 499,474" fill="#f4a261" opacity="0.9" />

      <g id="bridge-lane-markings">
        {laneMarkings.map((dash, idx) => (
          <polygon
            key={idx}
            points={dash.points}
            fill="#cbd5e1"
            opacity={dash.opacity}
          />
        ))}
      </g>

      <CatBridgePylonsBack />
      <CatBridgeLampsLeft />
      <CatBridgeCarsToward slotIndices={slotIndices} refs={vehicleRefs} />
      <CatBridgeLampsCenter />
      <CatBridgeCarsAway slotIndices={slotIndices} refs={vehicleRefs} />
      <CatBridgeLampsRight />
      <CatBridgePylonsFront />

      <polygon points="351,1020 373,1020 522,474 520,474" fill="#26375e" />
    </g>
  );
}
