import { useEffect, useRef } from 'react';

interface UseDragScrollParams {
  active: boolean;
  getPointerPos: () => { x: number; y: number } | null;
  onScrolled: (x: number, y: number) => void;
}

export function useGridAutoScroll({
  active,
  getPointerPos,
  onScrolled,
}: UseDragScrollParams) {
  const getPointerPosRef = useRef(getPointerPos);
  getPointerPosRef.current = getPointerPos;

  const onScrolledRef = useRef(onScrolled);
  onScrolledRef.current = onScrolled;

  useEffect(() => {
    if (!active) return;
    let rafId = 0;

    const autoScrollLoop = () => {
      const pos = getPointerPosRef.current();
      if (pos) {
        const scroller = document.querySelector('.album-grid-scroll') as HTMLElement | null;
        if (scroller) {
          const rect = scroller.getBoundingClientRect();
          const topEdge = 32;
          const bottomEdge = 24;
          let delta = 0;
          const overCounter = Boolean(
            document.elementFromPoint(pos.x, pos.y)?.closest('.album-top-counter')
          );

          if (overCounter) delta = -11;
          else if (pos.y >= rect.top - 10 && pos.y < rect.top + topEdge) {
            delta = -Math.ceil(Math.min(1, (rect.top + topEdge - pos.y) / topEdge) * 14);
          } else if (pos.y > rect.bottom - bottomEdge && pos.y <= rect.bottom + 64) {
            delta = Math.ceil(Math.min(1, (pos.y - (rect.bottom - bottomEdge)) / bottomEdge) * 14);
          }

          if (delta !== 0) {
            const prevTop = scroller.scrollTop;
            scroller.scrollTop += delta;
            if (scroller.scrollTop !== prevTop) {
              onScrolledRef.current(pos.x, pos.y);
            }
          }
        }
      }
      rafId = window.requestAnimationFrame(autoScrollLoop);
    };

    rafId = window.requestAnimationFrame(autoScrollLoop);
    return () => window.cancelAnimationFrame(rafId);
  }, [active]);
}
