import { useEffect, useRef, useState } from 'react';
import { triggerPhotoDragHaptic } from './Gridrag';

interface UseLongPressMenuParams {
  disabled: boolean;
  delay?: number;
  onTrigger: (targetId: string) => void;
}

export function useLongPressMenu({
  disabled,
  delay = 340,
  onTrigger,
}: UseLongPressMenuParams) {
  const [menuTargetId, setMenuTargetId] = useState<string | null>(null);

  const holdTimerRef = useRef<number | null>(null);
  const startPosRef = useRef<{ x: number; y: number } | null>(null);
  const suppressClickRef = useRef(false);
  const suppressTimerRef = useRef<number | null>(null);

  const onTriggerRef = useRef(onTrigger);
  onTriggerRef.current = onTrigger;

  const clearHold = () => {
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    startPosRef.current = null;
  };

  useEffect(() => {
    return () => {
      clearHold();
      if (suppressTimerRef.current !== null) {
        window.clearTimeout(suppressTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (disabled) {
      clearHold();
      setMenuTargetId(null);
      return;
    }

    const onMove = (x: number, y: number) => {
      if (!startPosRef.current || holdTimerRef.current === null) return;
      if (Math.hypot(x - startPosRef.current.x, y - startPosRef.current.y) >= 8) {
        clearHold();
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      const t = e.touches[0];
      if (t) onMove(t.clientX, t.clientY);
    };

    const handleMouseMove = (e: MouseEvent) => onMove(e.clientX, e.clientY);
    const handleEnd = () => clearHold();

    document.addEventListener('touchmove', handleTouchMove, { passive: true });
    document.addEventListener('touchend', handleEnd);
    document.addEventListener('touchcancel', handleEnd);
    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleEnd);

    return () => {
      clearHold();
      document.removeEventListener('touchmove', handleTouchMove);
      document.removeEventListener('touchend', handleEnd);
      document.removeEventListener('touchcancel', handleEnd);
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleEnd);
    };
  }, [disabled]);

  const beginHold = (clientX: number, clientY: number, targetId: string) => {
    if (disabled) return;
    clearHold();
    startPosRef.current = { x: clientX, y: clientY };
    holdTimerRef.current = window.setTimeout(() => {
      holdTimerRef.current = null;
      startPosRef.current = null;
      suppressClickRef.current = true;
      if (suppressTimerRef.current !== null) {
        window.clearTimeout(suppressTimerRef.current);
      }
      suppressTimerRef.current = window.setTimeout(() => {
        suppressClickRef.current = false;
      }, 360);
      triggerPhotoDragHaptic();
      setMenuTargetId(targetId);
      onTriggerRef.current(targetId);
    }, delay);
  };

  return {
    menuTargetId,
    setMenuTargetId,
    suppressClickRef,
    beginHold,
  };
}
