import React, { useEffect, useRef } from 'react';
import {
  clearActiveFlight,
  computeContainedRect,
  findPhotoElement,
  getActiveFlight,
  getElementFlightRect,
  subscribeFlightStart,
  subscribeLanding,
  type PhotoFlight,
} from './Flight';

export default function Glide() {
  const ghostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let timerId = 0;
    let rafId = 0;
    let hiddenTarget: HTMLElement | null = null;

    const finish = () => {
      window.clearTimeout(timerId);
      window.cancelAnimationFrame(rafId);

      if (hiddenTarget) {
        hiddenTarget.style.visibility = '';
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

      const rawRect = targetEl.getBoundingClientRect();
      if (rawRect.width <= 0 || rawRect.height <= 0) return;

      window.clearTimeout(timerId);
      window.cancelAnimationFrame(rafId);

      if (hiddenTarget && hiddenTarget !== targetEl) {
        hiddenTarget.style.visibility = '';
      }
      hiddenTarget = targetEl;
      targetEl.style.visibility = 'hidden';

      ghost.innerHTML = `<img src="${flight.url}" alt="" />`;
      const ghostImg = ghost.querySelector('img') as HTMLImageElement | null;

      let toRect = getElementFlightRect(targetEl);
      if (targetEl.classList.contains('album-carousel-stage') && ghostImg) {
        toRect = computeContainedRect(rawRect, ghostImg);
      }

      const sameSpot =
        Math.abs(flight.from.left - toRect.left) < 3 &&
        Math.abs(flight.from.top - toRect.top) < 3 &&
        Math.abs(flight.from.width - toRect.width) < 3 &&
        Math.abs(flight.from.height - toRect.height) < 3;

      clearActiveFlight();
      if (sameSpot) {
        finish();
        return;
      }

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
      ghost.style.borderRadius = toRect.isCircle ? '50%' : '12px';

      timerId = window.setTimeout(finish, 265);
    };

    const startPolling = (flight: PhotoFlight) => {
      window.cancelAnimationFrame(rafId);
      let checks = 0;

      const poll = () => {
        const cur = getActiveFlight();
        if (!cur || cur.photoId !== flight.photoId) return;

        const target = findPhotoElement(cur.photoId, cur.fromEl);
        if (target) {
          launchToTarget(cur.photoId, target);
          return;
        }

        checks += 1;
        if (checks < 12) {
          rafId = window.requestAnimationFrame(poll);
        } else {
          clearActiveFlight();
          finish();
        }
      };

      poll();
    };

    const unsubStart = subscribeFlightStart(startPolling);
    const unsubLand = subscribeLanding(launchToTarget);

    const existing = getActiveFlight();
    if (existing) {
      startPolling(existing);
    }

    return () => {
      unsubStart();
      unsubLand();
      finish();
    };
  }, []);

  return <div ref={ghostRef} className="album-closing-ghost" style={{ display: 'none' }} />;
}
