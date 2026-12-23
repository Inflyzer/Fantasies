import React, { useEffect, useRef } from 'react';
import {
  clearActiveFlight,
  computeContainedRect,
  findPhotoElement,
  getActiveFlight,
  getElementFlightRect,
  subscribeFlightStart,
  type PhotoFlight,
} from './Flight';

const FLIGHT_MS = 380;

export default function Glide() {
  const ghostRef = useRef<HTMLDivElement>(null);
  const backdropRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let timerId = 0;
    let rafId = 0;
    let hiddenTarget: HTMLElement | null = null;
    let hiddenOverlay: HTMLElement | null = null;

    const finish = () => {
      window.clearTimeout(timerId);
      window.cancelAnimationFrame(rafId);

      if (hiddenTarget) {
        hiddenTarget.style.opacity = '';
        hiddenTarget = null;
      }

      if (hiddenOverlay) {
        hiddenOverlay.style.transition = '';
        hiddenOverlay.style.opacity = '';
        hiddenOverlay = null;
      }

      if (backdropRef.current) {
        backdropRef.current.style.transition = 'none';
        backdropRef.current.style.opacity = '0';
        backdropRef.current.style.display = 'none';
      }

      if (ghostRef.current) {
        ghostRef.current.style.display = 'none';
        ghostRef.current.innerHTML = '';
      }
    };

    const launchToTarget = (flight: PhotoFlight, targetEl: HTMLElement) => {
      const ghost = ghostRef.current;
      const backdrop = backdropRef.current;
      if (!ghost || !backdrop) return;

      const rawRect = targetEl.getBoundingClientRect();
      if (rawRect.width <= 0 || rawRect.height <= 0) return;

      finish();

      hiddenTarget = targetEl;
      targetEl.style.opacity = '0';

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

      const openingFromProfile = Boolean(flight.from.isCircle);
      const closingToProfile = Boolean(toRect.isCircle);
      const albumOverlay = document.querySelector('.album-overlay') as HTMLElement | null;

      if (openingFromProfile && albumOverlay) {
        hiddenOverlay = albumOverlay;
        albumOverlay.style.transition = 'none';
        albumOverlay.style.opacity = '0';
      }

      if (openingFromProfile || closingToProfile) {
        backdrop.style.display = 'block';
        backdrop.style.transition = 'none';
        backdrop.style.opacity = openingFromProfile ? '0' : '0.88';
      }

      ghost.style.display = 'block';
      ghost.style.transition = 'none';
      ghost.style.left = `${flight.from.left}px`;
      ghost.style.top = `${flight.from.top}px`;
      ghost.style.width = `${flight.from.width}px`;
      ghost.style.height = `${flight.from.height}px`;
      ghost.style.borderRadius = flight.from.isCircle ? '50%' : '14px';

      void ghost.offsetWidth;

      if (openingFromProfile) {
        backdrop.style.transition = `opacity ${FLIGHT_MS}ms cubic-bezier(0.22, 1, 0.36, 1)`;
        backdrop.style.opacity = '0.92';

        if (hiddenOverlay) {
          hiddenOverlay.style.transition = `opacity ${Math.round(FLIGHT_MS * 0.45)}ms ease ${Math.round(FLIGHT_MS * 0.55)}ms`;
          hiddenOverlay.style.opacity = '1';
        }
      } else if (closingToProfile) {
        backdrop.style.transition = `opacity ${FLIGHT_MS}ms cubic-bezier(0.22, 1, 0.36, 1)`;
        backdrop.style.opacity = '0';
      }

      const ease = `cubic-bezier(0.22, 1, 0.36, 1)`;
      ghost.style.transition = `left ${FLIGHT_MS}ms ${ease}, top ${FLIGHT_MS}ms ${ease}, width ${FLIGHT_MS}ms ${ease}, height ${FLIGHT_MS}ms ${ease}, border-radius ${FLIGHT_MS}ms ${ease}`;
      ghost.style.left = `${toRect.left}px`;
      ghost.style.top = `${toRect.top}px`;
      ghost.style.width = `${toRect.width}px`;
      ghost.style.height = `${toRect.height}px`;
      ghost.style.borderRadius = toRect.isCircle ? '50%' : '12px';

      timerId = window.setTimeout(finish, FLIGHT_MS + 15);
    };

    const startSearch = (flight: PhotoFlight) => {
      window.cancelAnimationFrame(rafId);
      let attempts = 0;

      const tick = () => {
        const cur = getActiveFlight();
        if (!cur || cur.photoId !== flight.photoId) return;

        const target = findPhotoElement(cur.photoId, cur.fromEl);
        if (target) {
          launchToTarget(cur, target);
          return;
        }

        attempts += 1;
        if (attempts < 15) {
          rafId = window.requestAnimationFrame(tick);
        } else {
          clearActiveFlight();
        }
      };

      rafId = window.requestAnimationFrame(tick);
    };

    const unsub = subscribeFlightStart(startSearch);

    const pending = getActiveFlight();
    if (pending) {
      startSearch(pending);
    }

    return () => {
      unsub();
      finish();
    };
  }, []);

  return (
    <>
      <div ref={backdropRef} className="album-flight-backdrop" style={{ display: 'none' }} />
      <div ref={ghostRef} className="album-closing-ghost" style={{ display: 'none' }} />
    </>
  );
}
