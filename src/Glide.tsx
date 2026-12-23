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

    const to = findPhotoRectOnScreen(flight.photoId);
    if (!to) return;

    const candidates = Array.from(
      document.querySelectorAll(`[data-flight-id="${flight.photoId}"]`)
    ) as HTMLElement[];
    const targetEl = candidates[candidates.length - 1] || null;

    if (targetEl) {
      targetEl.style.opacity = '0';
    }

    const overlay = document.querySelector('.album-overlay') as HTMLElement | null;
    if (overlay) {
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

    void el.offsetWidth;

    if (overlay) {
      overlay.style.transition = 'opacity 180ms ease';
      overlay.style.opacity = '1';
    }

    el.style.transition =
      'left 260ms cubic-bezier(0.22, 1, 0.36, 1), top 260ms cubic-bezier(0.22, 1, 0.36, 1), width 260ms cubic-bezier(0.22, 1, 0.36, 1), height 260ms cubic-bezier(0.22, 1, 0.36, 1), border-radius 260ms cubic-bezier(0.22, 1, 0.36, 1)';
    el.style.left = `${to.left}px`;
    el.style.top = `${to.top}px`;
    el.style.width = `${to.width}px`;
    el.style.height = `${to.height}px`;
    el.style.borderRadius = to.isCircle ? '50%' : '14px';

    const timerId = window.setTimeout(() => {
      if (targetEl) {
        targetEl.style.opacity = '';
      }
      if (overlay) {
        overlay.style.transition = '';
        overlay.style.opacity = '';
      }
      if (ghostRef.current) {
        ghostRef.current.style.display = 'none';
        ghostRef.current.innerHTML = '';
      }
    }, 270);

    return () => {
      window.clearTimeout(timerId);
      if (targetEl) targetEl.style.opacity = '';
      if (overlay) {
        overlay.style.transition = '';
        overlay.style.opacity = '';
      }
      if (ghostRef.current) {
        ghostRef.current.style.display = 'none';
        ghostRef.current.innerHTML = '';
      }
    };
  }, [triggerKey]);

  return <div ref={ghostRef} className="album-closing-ghost" style={{ display: 'none' }} />;
}
