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

export const FLIGHT_MS = 900;

export default function Glide() {
  const ghostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let timerId = 0;
    let rafId = 0;
    let hiddenTarget: HTMLElement | null = null;
    let fadedLayer: HTMLElement | null = null;
    let closingBackdrop: HTMLElement | null = null;

    const finish = () => {
      window.clearTimeout(timerId);
      window.cancelAnimationFrame(rafId);

      if (hiddenTarget) {
        hiddenTarget.style.opacity = '';
        hiddenTarget = null;
      }

      if (fadedLayer) {
        fadedLayer.style.transition = '';
        fadedLayer.style.opacity = '';
        fadedLayer = null;
      }

      if (closingBackdrop) {
        closingBackdrop.remove();
        closingBackdrop = null;
      }

      if (ghostRef.current) {
        ghostRef.current.style.display = 'none';
        ghostRef.current.innerHTML = '';
      }
    };

    const spawnClosingBackdrop = (
      isCarouselClose: boolean,
      ease: string
    ): HTMLElement => {
      const el = document.createElement('div');
      const scope =
        document.querySelector('[class*="ptheme-"]') || document.body;
      const computedBg = getComputedStyle(scope).getPropertyValue('--t-bg').trim();
      const fallbackBg =
        'radial-gradient(circle at top right, #3b0722, #18040e 55%, #0d0208)';

      el.style.position = 'fixed';
      el.style.inset = '0';
      el.style.zIndex = isCarouselClose ? '125' : '115';
      el.style.background = computedBg || fallbackBg;
      el.style.opacity = '1';
      el.style.pointerEvents = 'none';
      el.style.transition = `opacity ${FLIGHT_MS}ms ${ease}`;

      document.body.appendChild(el);
      void el.offsetWidth;
      el.style.opacity = '0';
      return el;
    };

    const launchToTarget = (flight: PhotoFlight, targetEl: HTMLElement) => {
      const ghost = ghostRef.current;
      if (!ghost) return;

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
      const openingFromTile =
        !flight.from.isCircle && targetEl.classList.contains('album-carousel-stage');
      const closingToProfile = Boolean(toRect.isCircle) && !openingFromProfile;
      const closingToTile =
        !toRect.isCircle &&
        !targetEl.classList.contains('album-carousel-stage') &&
        Boolean(targetEl.closest('.photo-grid-item'));

      const albumOverlay = document.querySelector('.album-overlay') as HTMLElement | null;
      const carouselLayer = document.querySelector('.album-carousel-layer') as HTMLElement | null;
      const ease = 'cubic-bezier(0.22, 1, 0.36, 1)';

      if (openingFromProfile && albumOverlay) {
        fadedLayer = albumOverlay;
        albumOverlay.style.transition = 'none';
        albumOverlay.style.opacity = '0';
      } else if (openingFromTile && carouselLayer) {
        fadedLayer = carouselLayer;
        carouselLayer.style.transition = 'none';
        carouselLayer.style.opacity = '0';
      } else if (closingToProfile) {
        closingBackdrop = spawnClosingBackdrop(false, ease);
      } else if (closingToTile) {
        closingBackdrop = spawnClosingBackdrop(true, ease);
      }

      ghost.style.display = 'block';
      ghost.style.transition = 'none';
      ghost.style.left = `${flight.from.left}px`;
      ghost.style.top = `${flight.from.top}px`;
      ghost.style.width = `${flight.from.width}px`;
      ghost.style.height = `${flight.from.height}px`;
      ghost.style.borderRadius = flight.from.isCircle ? '50%' : '14px';

      void ghost.offsetWidth;

      if (fadedLayer) {
        fadedLayer.style.transition = `opacity ${FLIGHT_MS}ms ${ease}`;
        fadedLayer.style.opacity = '1';
      }

      ghost.style.transition = `left ${FLIGHT_MS}ms ${ease}, top ${FLIGHT_MS}ms ${ease}, width ${FLIGHT_MS}ms ${ease}, height ${FLIGHT_MS}ms ${ease}, border-radius ${FLIGHT_MS}ms ${ease}`;
      ghost.style.left = `${toRect.left}px`;
      ghost.style.top = `${toRect.top}px`;
      ghost.style.width = `${toRect.width}px`;
      ghost.style.height = `${toRect.height}px`;
      ghost.style.borderRadius = toRect.isCircle ? '50%' : '12px';

      timerId = window.setTimeout(finish, FLIGHT_MS + 20);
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

  return <div ref={ghostRef} className="album-closing-ghost" style={{ display: 'none' }} />;
}
