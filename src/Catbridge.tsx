import React, { useEffect, useMemo, useRef } from 'react';
import {
  CatBridgePylonsBack,
  CatBridgePylonsBackBottom,
  CatBridgePylonsFront,
  CatBridgePylonsFrontBottom,
} from './Catpylons';
import {
  DARK_BODY,
  LIGHT_BODY,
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

  const towardLanes = ['lane1', 'lane2'] as const;
  const awayLanes = ['lane3', 'lane4'] as const;
  const slotIndices = useMemo(
    () => Array.from({ length: SLOTS_PER_LANE }, (_, i) => i),
    []
  );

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

      <g id="bridge-lights">
        <line x1="215" y1="795" x2="215" y2="733" stroke="#64748b" strokeWidth="3.6" strokeLinecap="round" />
        <line x1="205" y1="733" x2="225" y2="733" stroke="#64748b" strokeWidth="2.8" strokeLinecap="round" />
        <circle cx="204" cy="733" r="8" fill="#ffe89e" opacity="0.26" />
        <circle cx="204" cy="733" r="4.2" fill="#ffe89e" />
        <circle cx="226" cy="733" r="8" fill="#ffe89e" opacity="0.26" />
        <circle cx="226" cy="733" r="4.2" fill="#ffe89e" />

        <line x1="305" y1="694" x2="305" y2="646" stroke="#64748b" strokeWidth="2.9" strokeLinecap="round" />
        <line x1="297" y1="646" x2="313" y2="646" stroke="#64748b" strokeWidth="2.3" strokeLinecap="round" />
        <circle cx="296" cy="646" r="6.2" fill="#ffe89e" opacity="0.26" />
        <circle cx="296" cy="646" r="3.4" fill="#ffe89e" />
        <circle cx="314" cy="646" r="6.2" fill="#ffe89e" opacity="0.26" />
        <circle cx="314" cy="646" r="3.4" fill="#ffe89e" />

        <line x1="373" y1="617" x2="373" y2="581" stroke="#64748b" strokeWidth="2.2" strokeLinecap="round" />
        <line x1="367" y1="581" x2="379" y2="581" stroke="#64748b" strokeWidth="1.8" strokeLinecap="round" />
        <circle cx="366" cy="581" r="4.8" fill="#ffe89e" opacity="0.24" />
        <circle cx="366" cy="581" r="2.6" fill="#ffe89e" />
        <circle cx="380" cy="581" r="4.8" fill="#ffe89e" opacity="0.24" />
        <circle cx="380" cy="581" r="2.6" fill="#ffe89e" />

        <line x1="425" y1="558" x2="425" y2="531" stroke="#64748b" strokeWidth="1.7" strokeLinecap="round" />
        <line x1="421" y1="531" x2="429" y2="531" stroke="#64748b" strokeWidth="1.4" strokeLinecap="round" />
        <circle cx="420" cy="531" r="2" fill="#ffe89e" />
        <circle cx="430" cy="531" r="2" fill="#ffe89e" />

        <line x1="464" y1="514" x2="464" y2="496" stroke="#64748b" strokeWidth="1.2" strokeLinecap="round" />
        <line x1="461" y1="496" x2="467" y2="496" stroke="#64748b" strokeWidth="1" strokeLinecap="round" />
        <circle cx="460" cy="496" r="1.5" fill="#ffe89e" />
        <circle cx="468" cy="496" r="1.5" fill="#ffe89e" />

        <line x1="406" y1="795" x2="406" y2="735" stroke="#64748b" strokeWidth="3.6" strokeLinecap="round" />
        <line x1="406" y1="735" x2="395" y2="735" stroke="#64748b" strokeWidth="3" strokeLinecap="round" />
        <circle cx="393" cy="735" r="9" fill="#ffe89e" opacity="0.28" />
        <circle cx="393" cy="735" r="4.6" fill="#ffe89e" />

        <line x1="442" y1="694" x2="442" y2="648" stroke="#64748b" strokeWidth="2.9" strokeLinecap="round" />
        <line x1="442" y1="648" x2="433" y2="648" stroke="#64748b" strokeWidth="2.4" strokeLinecap="round" />
        <circle cx="432" cy="648" r="7" fill="#ffe89e" opacity="0.28" />
        <circle cx="432" cy="648" r="3.7" fill="#ffe89e" />

        <line x1="469" y1="617" x2="469" y2="582" stroke="#64748b" strokeWidth="2.2" strokeLinecap="round" />
        <line x1="469" y1="582" x2="462" y2="582" stroke="#64748b" strokeWidth="1.9" strokeLinecap="round" />
        <circle cx="461" cy="582" r="5.2" fill="#ffe89e" opacity="0.26" />
        <circle cx="461" cy="582" r="2.8" fill="#ffe89e" />

        <line x1="490" y1="558" x2="490" y2="532" stroke="#64748b" strokeWidth="1.7" strokeLinecap="round" />
        <line x1="490" y1="532" x2="485" y2="532" stroke="#64748b" strokeWidth="1.4" strokeLinecap="round" />
        <circle cx="484" cy="532" r="2.2" fill="#ffe89e" />

        <line x1="505" y1="514" x2="505" y2="496" stroke="#64748b" strokeWidth="1.2" strokeLinecap="round" />
        <line x1="505" y1="496" x2="501" y2="496" stroke="#64748b" strokeWidth="1.1" strokeLinecap="round" />
        <circle cx="500" cy="496" r="1.6" fill="#ffe89e" />
      </g>

      <CatBridgePylonsBack />

      <g id="bridge-lights-left">
        <line x1="25" y1="795" x2="25" y2="735" stroke="#64748b" strokeWidth="3.6" strokeLinecap="round" />
        <line x1="25" y1="735" x2="36" y2="735" stroke="#64748b" strokeWidth="3" strokeLinecap="round" />
        <circle cx="38" cy="735" r="9" fill="#ffe89e" opacity="0.28" />
        <circle cx="38" cy="735" r="4.6" fill="#ffe89e" />

        <line x1="168" y1="694" x2="168" y2="648" stroke="#64748b" strokeWidth="2.9" strokeLinecap="round" />
        <line x1="168" y1="648" x2="177" y2="648" stroke="#64748b" strokeWidth="2.4" strokeLinecap="round" />
        <circle cx="178" cy="648" r="7" fill="#ffe89e" opacity="0.28" />
        <circle cx="178" cy="648" r="3.7" fill="#ffe89e" />

        <line x1="278" y1="617" x2="278" y2="582" stroke="#64748b" strokeWidth="2.2" strokeLinecap="round" />
        <line x1="278" y1="582" x2="285" y2="582" stroke="#64748b" strokeWidth="1.9" strokeLinecap="round" />
        <circle cx="286" cy="582" r="5.2" fill="#ffe89e" opacity="0.26" />
        <circle cx="286" cy="582" r="2.8" fill="#ffe89e" />

        <line x1="362" y1="558" x2="362" y2="532" stroke="#64748b" strokeWidth="1.7" strokeLinecap="round" />
        <line x1="362" y1="532" x2="367" y2="532" stroke="#64748b" strokeWidth="1.4" strokeLinecap="round" />
        <circle cx="368" cy="532" r="2.2" fill="#ffe89e" />

        <line x1="425" y1="514" x2="425" y2="496" stroke="#64748b" strokeWidth="1.2" strokeLinecap="round" />
        <line x1="425" y1="496" x2="429" y2="496" stroke="#64748b" strokeWidth="1.1" strokeLinecap="round" />
        <circle cx="430" cy="496" r="1.6" fill="#ffe89e" />
      </g>

      {towardLanes.map((laneId) =>
        slotIndices.map((idx) => {
          const key = `${laneId}_${idx}`;
          return (
            <React.Fragment key={key}>
              <g ref={(el) => { carDarkRefs.current[key] = el; }} style={{ opacity: 0, willChange: 'transform, opacity' }}>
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

              <g ref={(el) => { carLightRefs.current[key] = el; }} style={{ opacity: 0, willChange: 'transform, opacity' }}>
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

              <g ref={(el) => { truckDarkRefs.current[key] = el; }} style={{ opacity: 0, willChange: 'transform, opacity' }}>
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

              <g ref={(el) => { truckLightRefs.current[key] = el; }} style={{ opacity: 0, willChange: 'transform, opacity' }}>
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

              <g ref={(el) => { busDarkRefs.current[key] = el; }} style={{ opacity: 0, willChange: 'transform, opacity' }}>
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

              <g ref={(el) => { busLightRefs.current[key] = el; }} style={{ opacity: 0, willChange: 'transform, opacity' }}>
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

      {awayLanes.map((laneId) =>
        slotIndices.map((idx) => {
          const key = `${laneId}_${idx}`;
          return (
            <React.Fragment key={key}>
              <g ref={(el) => { carDarkRefs.current[key] = el; }} style={{ opacity: 0, willChange: 'transform, opacity' }}>
                <rect x="-13" y="-9" width="26" height="12" rx="3" fill={DARK_BODY} />
                <polygon points="-7.5,-15 7.5,-15 11,-8.5 -11,-8.5" fill="#7dd3fc" opacity="0.88" />
                <line x1="-5.5" y1="-13" x2="5.5" y2="-13" stroke="#e0f2fe" strokeWidth="1.2" opacity="0.9" strokeLinecap="round" />
                <circle cx="-8.5" cy="-2.5" r="4.8" fill="#ff2a4b" opacity="0.35" />
                <circle cx="-8.5" cy="-2.5" r="2.6" fill="#ff2a4b" />
                <circle cx="8.5" cy="-2.5" r="4.8" fill="#ff2a4b" opacity="0.35" />
                <circle cx="8.5" cy="-2.5" r="2.6" fill="#ff2a4b" />
              </g>

              <g ref={(el) => { carLightRefs.current[key] = el; }} style={{ opacity: 0, willChange: 'transform, opacity' }}>
                <rect x="-13" y="-9" width="26" height="12" rx="3" fill={LIGHT_BODY} />
                <polygon points="-7.5,-15 7.5,-15 11,-8.5 -11,-8.5" fill="#bae6fd" opacity="0.92" />
                <line x1="-5.5" y1="-13" x2="5.5" y2="-13" stroke="#ffffff" strokeWidth="1.2" opacity="0.95" strokeLinecap="round" />
                <circle cx="-8.5" cy="-2.5" r="4.8" fill="#ff2a4b" opacity="0.35" />
                <circle cx="-8.5" cy="-2.5" r="2.6" fill="#ff2a4b" />
                <circle cx="8.5" cy="-2.5" r="4.8" fill="#ff2a4b" opacity="0.35" />
                <circle cx="8.5" cy="-2.5" r="2.6" fill="#ff2a4b" />
              </g>

              <g ref={(el) => { truckDarkRefs.current[key] = el; }} style={{ opacity: 0, willChange: 'transform, opacity' }}>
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

              <g ref={(el) => { truckLightRefs.current[key] = el; }} style={{ opacity: 0, willChange: 'transform, opacity' }}>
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

              <g ref={(el) => { busDarkRefs.current[key] = el; }} style={{ opacity: 0, willChange: 'transform, opacity' }}>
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

              <g ref={(el) => { busLightRefs.current[key] = el; }} style={{ opacity: 0, willChange: 'transform, opacity' }}>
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

      <CatBridgePylonsFront />

      <polygon points="351,1020 373,1020 522,474 520,474" fill="#26375e" />
    </g>
  );
}
