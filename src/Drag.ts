import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { type UserPhoto } from './ProfileHook';
import { moveArrayItem } from './Move';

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
  photos: UserPhoto[];
  draftPhotos: UserPhoto[];
  onDraftChange: (next: UserPhoto[]) => void;
}

export function useGridDrag({
  canDrag,
  photos,
  draftPhotos,
  onDraftChange,
}: UseGridDragParams) {
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [floating, setFloating] = useState<FloatingTileState | null>(null);

  const pendingPhotoRef = useRef<UserPhoto | null>(null);
  const startPosRef = useRef<{ x: number; y: number } | null>(null);
  const activeTileElRef = useRef<HTMLElement | null>(null);
  const draggingIdRef = useRef<string | null>(null);
  const suppressClickRef = useRef(false);
  const prevRectsRef = useRef<Map<string, DOMRect>>(new Map());
  const pointerPosRef = useRef<{ x: number; y: number } | null>(null);
  const lastTargetIdRef = useRef<string | null>(null);
  const lastSwapAtRef = useRef<number>(0);

  const photosRef = useRef(photos);
  photosRef.current = photos;
  const draftPhotosRef = useRef(draftPhotos);
  draftPhotosRef.current = draftPhotos;
  const canDragRef = useRef(canDrag);
  canDragRef.current = canDrag;

  const onDraftChangeRef = useRef(onDraftChange);
  onDraftChangeRef.current = onDraftChange;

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

    if (!targetId || targetId === activeId) {
      lastTargetIdRef.current = null;
      return;
    }

    const now = performance.now();
    if (targetId === lastTargetIdRef.current && now - lastSwapAtRef.current < 240) {
      return;
    }

    const rect = tile!.getBoundingClientRect();
    const insetX = rect.width * 0.16;
    const insetY = rect.height * 0.16;
    if (
      clientX < rect.left + insetX ||
      clientX > rect.right - insetX ||
      clientY < rect.top + insetY ||
      clientY > rect.bottom - insetY
    ) {
      return;
    }

    const list =
      draftPhotosRef.current.length > 0 ? draftPhotosRef.current : photosRef.current;
    const fromIdx = list.findIndex((p) => p.id === activeId);
    const toIdx = list.findIndex((p) => p.id === targetId);

    if (fromIdx === -1 || toIdx === -1 || fromIdx === toIdx) return;

    lastTargetIdRef.current = targetId;
    lastSwapAtRef.current = now;

    captureRects();
    onDraftChangeRef.current(moveArrayItem(list, fromIdx, toIdx));
  };

  useEffect(() => {
    if (!draggingId) return;

    let rafId = 0;

    const autoScrollLoop = () => {
      const pos = pointerPosRef.current;
      if (draggingIdRef.current && pos) {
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
    return () => window.cancelAnimationFrame(rafId);
  }, [draggingId]);

  useEffect(() => {
    if (!canDrag) return;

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

    const moveTileAt = (clientX: number, clientY: number) => {
      pointerPosRef.current = { x: clientX, y: clientY };

      if (!draggingIdRef.current && pendingPhotoRef.current && startPosRef.current) {
        const dist = Math.hypot(
          clientX - startPosRef.current.x,
          clientY - startPosRef.current.y
        );
        if (dist >= 5) {
          const photo = pendingPhotoRef.current;
          pendingPhotoRef.current = null;
          suppressClickRef.current = true;
          draggingIdRef.current = photo.id;
          setDraggingId(photo.id);
          startFloating(photo);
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
      if ((draggingIdRef.current || pendingPhotoRef.current) && e.cancelable) {
        e.preventDefault();
      }
      moveTileAt(t.clientX, t.clientY);
    };

    const handleMouseMove = (e: MouseEvent) => {
      moveTileAt(e.clientX, e.clientY);
    };

    const handleEnd = () => {
      pendingPhotoRef.current = null;
      startPosRef.current = null;
      activeTileElRef.current = null;
      pointerPosRef.current = null;
      lastTargetIdRef.current = null;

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
      document.removeEventListener('touchmove', handleTouchMove);
      document.removeEventListener('touchend', handleEnd);
      document.removeEventListener('touchcancel', handleEnd);
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleEnd);
    };
  }, [canDrag]);

  const beginTouch = (
    clientX: number,
    clientY: number,
    photo: UserPhoto,
    tileEl: HTMLElement | null
  ) => {
    if (!canDragRef.current) return;

    const list =
      draftPhotosRef.current.length > 0 ? draftPhotosRef.current : photosRef.current;
    if (list.length <= 1) return;

    startPosRef.current = { x: clientX, y: clientY };
    pointerPosRef.current = { x: clientX, y: clientY };
    activeTileElRef.current = tileEl;
    pendingPhotoRef.current = photo;
  };

  const handleTileTouchStart = (e: React.TouchEvent, photo: UserPhoto) => {
    const t = e.touches[0];
    if (!t) return;
    beginTouch(t.clientX, t.clientY, photo, e.currentTarget as HTMLElement);
  };

  const handleTileMouseDown = (e: React.MouseEvent, photo: UserPhoto) => {
    if (e.button !== 0) return;
    beginTouch(e.clientX, e.clientY, photo, e.currentTarget as HTMLElement);
  };

  return {
    draggingId,
    floating,
    suppressClickRef,
    captureRects,
    handleTileTouchStart,
    handleTileMouseDown,
  };
}
