import React, { useEffect, useRef } from 'react';
import {
  clearActiveFlight,
  findPhotoElement,
  getActiveFlight,
  subscribeLanding,
} from './Flight';

export default function Glide() {
  const ghostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let timerId = 0;
    let hiddenTarget: HTMLElement | null = null;

    const finish = () => {
      window.clearTimeout(timerId);
      if (hiddenTarget) {
        hiddenTarget.classList.remove('flight-target-hidden');
        hiddenTarget = null;
      }
      if (ghostRef.current) {
        ghostRef.current.style.display = 'none';
        ghostRef.current.innerHTML = '';
      }
    };

    const launchToTarget = (photoId: string, targetEl: HTMLElement) => {
      const flight = getActiveFlight();
      const ghost = ghostRef.current;
      if (!flight || flight.photoId !== photoId || !ghost) return;
      if (targetEl === flight.fromEl) return;

      const toRect = targetEl.getBoundingClientRect();
      if (toRect.width <= 0 || toRect.height <= 0) return;

      const sameSpot =
        Math.abs(flight.from.left - toRect.left) < 3 &&
        Math.abs(flight.from.top - toRect.top) < 3 &&
        Math.abs(flight.from.width - toRect.width) < 3 &&
        Math.abs(flight.from.height - toRect.height) < 3;

      clearActiveFlight();
      if (sameSpot) return;

      finish();

      hiddenTarget = targetEl;
      targetEl.classList.add('flight-target-hidden');

      const toIsCircle = targetEl.getAttribute('data-flight-circle') === '1';

      ghost.innerHTML = `<img src="${flight.url}" alt="" />`;
      ghost.style.display = 'block';
      ghost.style.transition = 'none';
      ghost.style.left = `${flight.from.left}px`;
      ghost.style.top = `${flight.from.top}px`;
      ghost.style.width = `${flight.from.width}px`;
      ghost.style.height = `${flight.from.height}px`;
      ghost.style.borderRadius = flight.from.isCircle ? '50%' : '14px';

      void ghost.offsetWidth;

      ghost.style.transition =
        'left 260ms cubic-bezier(0.22, 1, 0.36, 1), top 260ms cubic-bezier(0.22, 1, 0.36, 1), width 260ms cubic-bezier(0.22, 1, 0.36, 1), height 260ms cubic-bezier(0.22, 1, 0.36, 1), border-radius 260ms cubic-bezier(0.22, 1, 0.36, 1)';
      ghost.style.left = `${toRect.left}px`;
      ghost.style.top = `${toRect.top}px`;
      ghost.style.width = `${toRect.width}px`;
      ghost.style.height = `${toRect.height}px`;
      ghost.style.borderRadius = toIsCircle ? '50%' : '14px';

      timerId = window.setTimeout(finish, 265);
    };

    const unsub = subscribeLanding(launchToTarget);

    const existing = getActiveFlight();
    if (existing) {
      const target = findPhotoElement(existing.photoId, existing.fromEl);
      if (target) {
        launchToTarget(existing.photoId, target);
      }
    }

    return () => {
      unsub();
      finish();
    };
  }, []);

  return <div ref={ghostRef} className="album-closing-ghost" style={{ display: 'none' }} />;
}
