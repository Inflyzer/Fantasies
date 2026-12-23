import React, { useLayoutEffect, useRef } from 'react';
import { consumePhotoFlight, findPhotoRectOnScreen } from './Flight';

interface Props {
  triggerKey: string;
}

export default function Glide({ triggerKey }: Props) {
  const ghostRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const flight = consumePhotoFlight();
    const el = ghostRef.current;
    if (!flight || !el) return;

    let rafId = 0;
    let timerId = 0;
    let hiddenTarget: HTMLElement | null = null;
    let hiddenOverlay: HTMLElement | null = null;

    const overlay = document.querySelector('.album-overlay') as HTMLElement | null;
    const isGoingToProfile = !overlay;

    if (!isGoingToProfile && overlay) {
      hiddenOverlay = overlay;
      overlay.style.transition = 'none';
      overlay.style.opacity = '0';
    }

    el.innerHTML = `<img src="${flight.url}" alt="" />`;
    el.style.display = 'block';
    el.style.transition = 'none';
    el.style.left = `${flight.from.left}px`;
    el.style.top = `${flight.from.top}px`;
    el.style.width = `${flight.from.width}px`;
    el.style.height = `${flight.from.height}px`;
    el.style.borderRadius = flight.from.isCircle ? '50%' : '14px';

    rafId = window.requestAnimationFrame(() => {
      const to = findPhotoRectOnScreen(flight.photoId);
      if (!to) {
        if (hiddenOverlay) {
          hiddenOverlay.style.opacity = '1';
          hiddenOverlay.style.transition = '';
        }
        el.style.display = 'none';
        el.innerHTML = '';
        return;
      }

      const candidates = Array.from(
        document.querySelectorAll(`[data-flight-id="${flight.photoId}"]`)
      ) as HTMLElement[];
      hiddenTarget = candidates[candidates.length - 1] || null;
      if (hiddenTarget) {
        hiddenTarget.style.opacity = '0';
      }

      if (hiddenOverlay) {
        hiddenOverlay.style.transition = 'opacity 180ms ease';
        hiddenOverlay.style.opacity = '1';
      }

      void el.offsetWidth;

      el.style.transition =
        'left 260ms cubic-bezier(0.22, 1, 0.36, 1), top 260ms cubic-bezier(0.22, 1, 0.36, 1), width 260ms cubic-bezier(0.22, 1, 0.36, 1), height 260ms cubic-bezier(0.22, 1, 0.36, 1), border-radius 260ms cubic-bezier(0.22, 1, 0.36, 1)';
      el.style.left = `${to.left}px`;
      el.style.top = `${to.top}px`;
      el.style.width = `${to.width}px`;
      el.style.height = `${to.height}px`;
      el.style.borderRadius = to.isCircle ? '50%' : '14px';

      timerId = window.setTimeout(() => {
        if (hiddenTarget) {
          hiddenTarget.style.opacity = '';
          hiddenTarget = null;
        }
        if (hiddenOverlay) {
          hiddenOverlay.style.transition = '';
          hiddenOverlay.style.opacity = '';
          hiddenOverlay = null;
        }
        if (ghostRef.current) {
          ghostRef.current.style.display = 'none';
          ghostRef.current.innerHTML = '';
        }
      }, 270);
    });

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(timerId);
      if (hiddenTarget) hiddenTarget.style.opacity = '';
      if (hiddenOverlay) {
        hiddenOverlay.style.transition = '';
        hiddenOverlay.style.opacity = '';
      }
      if (ghostRef.current) {
        ghostRef.current.style.display = 'none';
        ghostRef.current.innerHTML = '';
      }
    };
  }, [triggerKey]);

  return <div ref={ghostRef} className="album-closing-ghost" style={{ display: 'none' }} />;
}
