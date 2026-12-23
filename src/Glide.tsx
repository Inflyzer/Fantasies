import React, { useEffect, useRef } from 'react';
import {
  consumeFlight,
  findPhotoRectOnScreen,
  subscribeFlight,
  type PhotoFlight,
} from './Flight';

export default function Glide() {
  const ghostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let rafId = 0;
    let timerId = 0;
    let hiddenTarget: HTMLElement | null = null;

    const cleanup = () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(timerId);
      if (hiddenTarget) {
        hiddenTarget.style.opacity = '';
        hiddenTarget = null;
      }
      if (ghostRef.current) {
        ghostRef.current.style.display = 'none';
        ghostRef.current.innerHTML = '';
      }
    };

    const runAnimation = (flight: PhotoFlight) => {
      cleanup();
      const el = ghostRef.current;
      if (!el) return;

      el.innerHTML = `<img src="${flight.url}" alt="" />`;
      el.style.display = 'block';
      el.style.transition = 'none';
      el.style.left = `${flight.from.left}px`;
      el.style.top = `${flight.from.top}px`;
      el.style.width = `${flight.from.width}px`;
      el.style.height = `${flight.from.height}px`;
      el.style.borderRadius = flight.from.isCircle ? '50%' : '14px';

      let attempts = 0;

      const tryLand = () => {
        attempts += 1;
        const to = findPhotoRectOnScreen(flight.photoId);

        const isDifferentSpot =
          to &&
          (Math.abs(flight.from.left - to.left) > 3 ||
            Math.abs(flight.from.top - to.top) > 3 ||
            Math.abs(flight.from.width - to.width) > 3 ||
            Math.abs(flight.from.height - to.height) > 3);

        if (!isDifferentSpot) {
          if (attempts < 12) {
            rafId = window.requestAnimationFrame(tryLand);
          } else {
            cleanup();
          }
          return;
        }

        consumeFlight();

        const candidates = Array.from(
          document.querySelectorAll(`[data-flight-id="${flight.photoId}"]`)
        ) as HTMLElement[];
        hiddenTarget = candidates[candidates.length - 1] || null;
        if (hiddenTarget) {
          hiddenTarget.style.opacity = '0';
        }

        void el.offsetWidth;

        el.style.transition =
          'left 260ms cubic-bezier(0.22, 1, 0.36, 1), top 260ms cubic-bezier(0.22, 1, 0.36, 1), width 260ms cubic-bezier(0.22, 1, 0.36, 1), height 260ms cubic-bezier(0.22, 1, 0.36, 1), border-radius 260ms cubic-bezier(0.22, 1, 0.36, 1)';
        el.style.left = `${to.left}px`;
        el.style.top = `${to.top}px`;
        el.style.width = `${to.width}px`;
        el.style.height = `${to.height}px`;
        el.style.borderRadius = to.isCircle ? '50%' : '14px';

        timerId = window.setTimeout(cleanup, 270);
      };

      rafId = window.requestAnimationFrame(tryLand);
    };

    const unsub = subscribeFlight(runAnimation);
    const pending = consumeFlight();
    if (pending) runAnimation(pending);

    return () => {
      unsub();
      cleanup();
    };
  }, []);

  return <div ref={ghostRef} className="album-closing-ghost" style={{ display: 'none' }} />;
}
