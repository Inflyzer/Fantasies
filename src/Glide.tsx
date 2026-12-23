import React, { useLayoutEffect, useRef } from 'react';
import { clearPhotoFlight, findPhotoRectOnScreen, peekPhotoFlight } from './Flight';

interface Props {
  triggerKey: string;
}

export default function Glide({ triggerKey }: Props) {
  const ghostRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const flight = peekPhotoFlight();
    const el = ghostRef.current;
    if (!flight || !el) return;

    const to = findPhotoRectOnScreen(flight.photoId);
    if (!to) return;

    clearPhotoFlight();

    const sameBox =
      Math.abs(flight.from.left - to.left) < 2 &&
      Math.abs(flight.from.top - to.top) < 2 &&
      Math.abs(flight.from.width - to.width) < 2 &&
      Math.abs(flight.from.height - to.height) < 2;

    if (sameBox) return;

    const candidates = Array.from(
      document.querySelectorAll(`[data-flight-id="${flight.photoId}"]`)
    ) as HTMLElement[];
    const targetEl = candidates[candidates.length - 1] || null;

    if (targetEl) {
      targetEl.style.opacity = '0';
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
      if (ghostRef.current) {
        ghostRef.current.style.display = 'none';
        ghostRef.current.innerHTML = '';
      }
    }, 265);

    return () => {
      window.clearTimeout(timerId);
      if (targetEl) targetEl.style.opacity = '';
      if (ghostRef.current) {
        ghostRef.current.style.display = 'none';
        ghostRef.current.innerHTML = '';
      }
    };
  }, [triggerKey]);

  return <div ref={ghostRef} className="album-closing-ghost" style={{ display: 'none' }} />;
}
