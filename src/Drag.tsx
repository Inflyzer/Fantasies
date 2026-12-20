import React, { useEffect, useRef, useState } from 'react';
import { type UserPhoto } from './ProfileHook';

interface UseGridDragParams {
  isOwner: boolean;
  photos: UserPhoto[];
  reordering: boolean;
  draftPhotos: UserPhoto[];
  onStartReorder: () => void;
  onDraftChange: (next: UserPhoto[]) => void;
}

export function useGridDrag({
  isOwner,
  photos,
  reordering,
  draftPhotos,
  onStartReorder,
  onDraftChange,
}: UseGridDragParams) {
  const [draggingId, setDraggingId] = useState<string | null>(null);

  const pressTimerRef = useRef<number | null>(null);
  const startPosRef = useRef<{ x: number; y: number } | null>(null);
  const draggingIdRef = useRef<string | null>(null);
  const suppressClickRef = useRef(false);

  const photosRef = useRef(photos);
  photosRef.current = photos;
  const draftPhotosRef = useRef(draftPhotos);
  draftPhotosRef.current = draftPhotos;
  const reorderingRef = useRef(reordering);
  reorderingRef.current = reordering;

  const onStartReorderRef = useRef(onStartReorder);
  onStartReorderRef.current = onStartReorder;
  const onDraftChangeRef = useRef(onDraftChange);
  onDraftChangeRef.current = onDraftChange;

  const clearPressTimer = () => {
    if (pressTimerRef.current !== null) {
      window.clearTimeout(pressTimerRef.current);
      pressTimerRef.current = null;
    }
  };

  useEffect(() => {
    const moveTileAt = (clientX: number, clientY: number) => {
      if (pressTimerRef.current !== null && startPosRef.current) {
        const dx = clientX - startPosRef.current.x;
        const dy = clientY - startPosRef.current.y;
        if (Math.hypot(dx, dy) > 14) {
          clearPressTimer();
        }
      }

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

      const next = [...list];
      const [moved] = next.splice(fromIdx, 1);
      next.splice(toIdx, 0, moved);
      onDraftChangeRef.current(next);
    };

    const handleTouchMove = (e: TouchEvent) => {
      const t = e.touches[0];
      if (!t) return;
      if (draggingIdRef.current || reorderingRef.current) {
        if (e.cancelable) e.preventDefault();
      }
      moveTileAt(t.clientX, t.clientY);
    };

    const handleMouseMove = (e: MouseEvent) => {
      moveTileAt(e.clientX, e.clientY);
    };

    const handleEnd = () => {
      clearPressTimer();
      startPosRef.current = null;

      if (draggingIdRef.current) {
        draggingIdRef.current = null;
        setDraggingId(null);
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
      clearPressTimer();
      document.removeEventListener('touchmove', handleTouchMove);
      document.removeEventListener('touchend', handleEnd);
      document.removeEventListener('touchcancel', handleEnd);
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleEnd);
    };
  }, []);

  const beginHold = (clientX: number, clientY: number, photoId: string) => {
    if (!isOwner || photos.length <= 1) return;

    startPosRef.current = { x: clientX, y: clientY };
    clearPressTimer();

    if (reorderingRef.current) {
      draggingIdRef.current = photoId;
      setDraggingId(photoId);
      return;
    }

    pressTimerRef.current = window.setTimeout(() => {
      pressTimerRef.current = null;
      suppressClickRef.current = true;

      onStartReorderRef.current();
      draggingIdRef.current = photoId;
      setDraggingId(photoId);

      if (navigator.vibrate) {
        try {
          navigator.vibrate(25);
        } catch {}
      }
    }, 320);
  };

  const handleTileTouchStart = (e: React.TouchEvent, photoId: string) => {
    if ((e.target as HTMLElement).closest('button')) return;
    const t = e.touches[0];
    if (!t) return;
    beginHold(t.clientX, t.clientY, photoId);
  };

  const handleTileMouseDown = (e: React.MouseEvent, photoId: string) => {
    if (e.button !== 0) return;
    if ((e.target as HTMLElement).closest('button')) return;
    beginHold(e.clientX, e.clientY, photoId);
  };

  return {
    draggingId,
    suppressClickRef,
    handleTileTouchStart,
    handleTileMouseDown,
  };
}
