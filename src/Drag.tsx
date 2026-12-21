import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { type UserPhoto } from './ProfileHook';

export interface FloatingTileState {
  photo: UserPhoto;
  width: number;
  height: number;
  left: number;
  top: number;
  dx: number;
  dy: number;
}

interface UseGridDragParams {
  canDrag: boolean;
  canLongPress: boolean;
  photos: UserPhoto[];
  draftPhotos: UserPhoto[];
  onLongPress: (photo: UserPhoto) => void;
  onDraftChange: (next: UserPhoto[]) => void;
}

export function useGridDrag({
  canDrag,
  canLongPress,
  photos,
  draftPhotos,
  onLongPress,
  onDraftChange,
}: UseGridDragParams) {
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [floating, setFloating] = useState<FloatingTileState | null>(null);

  const pressTimerRef = useRef<number | null>(null);
  const startPosRef = useRef<{ x: number; y: number } | null>(null);
  const activeTileElRef = useRef<HTMLElement | null>(null);
  const draggingIdRef = useRef<string | null>(null);
  const suppressClickRef = useRef(false);
  const prevRectsRef = useRef<Map<string, DOMRect>>(new Map());
  const pointerPosRef = useRef<{ x: number; y: number } | null>(null);

  const photosRef = useRef(photos);
  photosRef.current = photos;
  const draftPhotosRef = useRef(draftPhotos);
  draftPhotosRef.current = draftPhotos;
  const canDragRef = useRef(canDrag);
  canDragRef.current = canDrag;

  const onLongPressRef = useRef(onLongPress);
  onLongPressRef.current = onLongPress;
  const onDraftChangeRef = useRef(onDraftChange);
  onDraftChangeRef.current = onDraftChange;

  const clearPressTimer = () => {
    if (pressTimerRef.current !== null) {
      window.clearTimeout(pressTimerRef.current);
      pressTimerRef.current = null;
    }
  };

  const captureRects = () => {
    const map = new Map<string, DOMRect>();
    document.querySelectorAll('[data-photo-id]').forEach((el) => {
      const id = el.getAttribute('data-photo-id');
      if (id) map.set(id, el.getBoundingClientRect());
    });
    prevRectsRef.current = map;
  };

  const orderKey = (canDrag && draftPhotos.length > 0 ? draftPhotos : photos)
    .map((p) => p.id)
    .join('|');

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
  }, [orderKey]);

  const swapAtPoint = (clientX: number, clientY: number) => {
    const activeId = draggingIdRef.current;
    if (!activeId) return;

    const el = document.elementFromPoint(clientX, clientY);
    const tile = el?.closest('[data-photo-id]') as HTMLElement | null;
    const targetId = tile?.getAttribute('data-photo-id');

    if (!targetId || targetId === activeId) return;

    const list =
      draftPhotosRef.current.length > 0 ? draftPhotosRef.current : photosRef.current;
    const fromIdx = list.findIndex((p) => p.id === activeId);
    const toIdx = list.findIndex((p) => p.id === targetId);

    if (fromIdx === -1 || toIdx === -1 || fromIdx === toIdx) return;

    captureRects();
    const next = [...list];
    const [moved] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, moved);
    onDraftChangeRef.current(next);
  };

  useEffect(() => {
    let rafId = 0;

    const autoScrollLoop = () => {
      const activeId = draggingIdRef.current;
      const pos = pointerPosRef.current;
      if (activeId && pos) {
        const scroller = document.querySelector('.album-grid-scroll') as HTMLElement | null;
        if (scroller) {
          const rect = scroller.getBoundingClientRect();
          const edge = 72;
          let delta = 0;

          if (pos.y < rect.top + edge) {
            const ratio = Math.min(1, (rect.top + edge - pos.y) / edge);
            delta = -Math.ceil(ratio * 14);
          } else if (pos.y > rect.bottom - edge) {
            const ratio = Math.min(1, (pos.y - (rect.bottom - edge)) / edge);
            delta = Math.ceil(ratio * 14);
          }

          if (delta !== 0) {
            const prevTop = scroller.scrollTop;
            scroller.scrollTop += delta;
            if (scroller.scrollTop !== prevTop) {
              swapAtPoint(pos.x, pos.y);
            }
          }
        }
      }
      rafId = window.requestAnimationFrame(autoScrollLoop);
    };

    rafId = window.requestAnimationFrame(autoScrollLoop);

    const moveTileAt = (clientX: number, clientY: number) => {
      pointerPosRef.current = { x: clientX, y: clientY };

      if (pressTimerRef.current !== null && startPosRef.current) {
        const dx = clientX - startPosRef.current.x;
        const dy = clientY - startPosRef.current.y;
        if (Math.hypot(dx, dy) > 12) {
          clearPressTimer();
        }
      }

      const activeId = draggingIdRef.current;
      if (!activeId || !startPosRef.current) return;

      const dx = clientX - startPosRef.current.x;
      const dy = clientY - startPosRef.current.y;
      setFloating((prev) => (prev ? { ...prev, dx, dy } : null));

      swapAtPoint(clientX, clientY);
    };

    const handleTouchMove = (e: TouchEvent) => {
      const t = e.touches[0];
      if (!t) return;
      if (draggingIdRef.current && e.cancelable) {
        e.preventDefault();
      }
      moveTileAt(t.clientX, t.clientY);
    };

    const handleMouseMove = (e: MouseEvent) => {
      moveTileAt(e.clientX, e.clientY);
    };

    const handleEnd = () => {
      clearPressTimer();
      startPosRef.current = null;
      activeTileElRef.current = null;
      pointerPosRef.current = null;

      if (draggingIdRef.current) {
        draggingIdRef.current = null;
        setDraggingId(null);
        setFloating(null);
        suppressClickRef.current = true;
        window.setTimeout(() => {
          suppressClickRef.current = false;
        }, 150);
      }
    };

    document.addEventListener('touchmove', handleTouchMove, { passive: false });
    document.addEventListener('touchend', handleEnd);
    document.addEventListener('touchcancel', handleEnd);
    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleEnd);

    return () => {
      window.cancelAnimationFrame(rafId);
      clearPressTimer();
      document.removeEventListener('touchmove', handleTouchMove);
      document.removeEventListener('touchend', handleEnd);
      document.removeEventListener('touchcancel', handleEnd);
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleEnd);
    };
  }, []);

  const startFloating = (photo: UserPhoto) => {
    const el = activeTileElRef.current;
    if (!el) return;

    const rect = el.getBoundingClientRect();
    setFloating({
      photo,
      width: rect.width,
      height: rect.height,
      left: rect.left,
      top: rect.top,
      dx: 0,
      dy: 0,
    });
  };

  const beginHold = (
    clientX: number,
    clientY: number,
    photo: UserPhoto,
    tileEl: HTMLElement | null
  ) => {
    startPosRef.current = { x: clientX, y: clientY };
    pointerPosRef.current = { x: clientX, y: clientY };
    activeTileElRef.current = tileEl;
    clearPressTimer();

    if (canDragRef.current) {
      const list =
        draftPhotosRef.current.length > 0 ? draftPhotosRef.current : photosRef.current;
      if (list.length <= 1) return;

      pressTimerRef.current = window.setTimeout(() => {
        pressTimerRef.current = null;
        suppressClickRef.current = true;
        draggingIdRef.current = photo.id;
        setDraggingId(photo.id);
        startFloating(photo);

        if (navigator.vibrate) {
          try {
            navigator.vibrate(20);
          } catch {}
        }
      }, 150);
      return;
    }

    if (!canLongPress) return;

    pressTimerRef.current = window.setTimeout(() => {
      pressTimerRef.current = null;
      suppressClickRef.current = true;
      onLongPressRef.current(photo);

      if (navigator.vibrate) {
        try {
          navigator.vibrate(25);
        } catch {}
      }
    }, 340);
  };

  const handleTileTouchStart = (e: React.TouchEvent, photo: UserPhoto) => {
    if ((e.target as HTMLElement).closest('button')) return;
    const t = e.touches[0];
    if (!t) return;
    beginHold(t.clientX, t.clientY, photo, e.currentTarget as HTMLElement);
  };

  const handleTileMouseDown = (e: React.MouseEvent, photo: UserPhoto) => {
    if (e.button !== 0) return;
    if ((e.target as HTMLElement).closest('button')) return;
    beginHold(e.clientX, e.clientY, photo, e.currentTarget as HTMLElement);
  };

  return {
    draggingId,
    floating,
    suppressClickRef,
    handleTileTouchStart,
    handleTileMouseDown,
  };
}
