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

export const FLIGHT_MS = 1250;

export default function Glide() {
  const ghostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let timerId = 0;
    let rafId = 0;
    let hiddenTarget: HTMLElement | null = null;
    let fadedLayer: HTMLElement | null = null;
    let closingSnapshotEl: HTMLElement | null = null;
    let closingSealEl: HTMLElement | null = null;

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

      if (closingSnapshotEl) {
        closingSnapshotEl.remove();
        closingSnapshotEl = null;
      }

      if (closingSealEl) {
        closingSealEl.remove();
        closingSealEl = null;
      }

      if (ghostRef.current) {
        ghostRef.current.style.display = 'none';
        ghostRef.current.innerHTML = '';
      }
    };

    const spawnClosingLayers = (
      html: string,
      hasGridUnderneath: boolean,
      ease: string
    ) => {
      const themeScope = document.querySelector('[class*="ptheme-"]') as HTMLElement | null;
      const mountParent = themeScope || document.body;
      const bgStyle =
        getComputedStyle(mountParent).getPropertyValue('--t-bg').trim() ||
        'radial-gradient(circle at top right, #3b0722, #18040e 55%, #0d0208)';

      let seal: HTMLElement | null = null;
      if (hasGridUnderneath) {
        seal = document.createElement('div');
        seal.style.position = 'fixed';
        seal.style.inset = '0';
        seal.style.zIndex = '118';
        seal.style.background = bgStyle;
        seal.style.pointerEvents = 'none';
        mountParent.appendChild(seal);
      }

      const wrap = document.createElement('div');
      wrap.innerHTML = html;
      const clone = wrap.firstElementChild as HTMLElement | null;
      if (clone) {
        clone.style.pointerEvents = 'none';
        clone.style.opacity = '1';
        clone.style.transition = `opacity ${FLIGHT_MS}ms ${ease}`;
        mountParent.appendChild(clone);
        void clone.offsetWidth;
        clone.style.opacity = '0';
      }

      return { clone, seal };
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
      const isClosing = !openingFromProfile && !openingFromTile && Boolean(flight.backdropHtml);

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
      } else if (isClosing && flight.backdropHtml) {
        const hasGridUnderneath = Boolean(albumOverlay);
        const layers = spawnClosingLayers(
          flight.backdropHtml,
          hasGridUnderneath,
          ease
        );
        closingSnapshotEl = layers.clone;
        closingSealEl = layers.seal;

        if (albumOverlay) {
          fadedLayer = albumOverlay;
          albumOverlay.style.transition = 'none';
          albumOverlay.style.opacity = '0';
        } else {
          const profileBanner = document.querySelector('.profile-banner') as HTMLElement | null;
          if (profileBanner) {
            fadedLayer = profileBanner;
            profileBanner.style.transition = 'none';
            profileBanner.style.opacity = '0';
          }
        }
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
