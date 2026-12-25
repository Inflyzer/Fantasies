import { useLayoutEffect, useRef } from 'react';

export function useTileFlip(orderKey: string, draggingIdRef: React.MutableRefObject<string | null>) {
  const prevRectsRef = useRef<Map<string, DOMRect>>(new Map());

  const captureRects = () => {
    const map = new Map<string, DOMRect>();
    document.querySelectorAll('[data-photo-id]').forEach((el) => {
      const id = el.getAttribute('data-photo-id');
      if (id) map.set(id, el.getBoundingClientRect());
    });
    prevRectsRef.current = map;
  };

  useLayoutEffect(() => {
    const prevRects = prevRectsRef.current;
    if (prevRects.size === 0) return;

    document.querySelectorAll('[data-photo-id]').forEach((el) => {
      const id = el.getAttribute('data-photo-id');
      if (!id || id === draggingIdRef.current) return;
      const oldRect = prevRects.get(id);
      if (!oldRect) return;

      const newRect = el.getBoundingClientRect();
      const dx = oldRect.left - newRect.left;
      const dy = oldRect.top - newRect.top;

      if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;

      const htmlEl = el as HTMLElement;
      htmlEl.style.transition = 'none';
      htmlEl.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;

      requestAnimationFrame(() => {
        htmlEl.style.transition = 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)';
        htmlEl.style.transform = '';
      });
    });

    prevRectsRef.current = new Map();
  }, [orderKey, draggingIdRef]);

  return captureRects;
}
