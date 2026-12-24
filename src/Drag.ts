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

export type DropZoneAction = 'avatar' | 'delete' | null;

interface UseGridDragParams {
  canDrag: boolean;
  longPressDelay?: number;
  photos: UserPhoto[];
  draftPhotos: UserPhoto[];
  onDragStart?: () => void;
  onDraftChange: (next: UserPhoto[]) => void;
  onDragCommit?: (
    finalList: UserPhoto[],
    changed: boolean,
    dropAction: DropZoneAction,
    draggedPhoto: UserPhoto | null
  ) => void;
}

function triggerHapticNudge() {
  try {
    if (typeof window !== 'undefined' && window.navigator && typeof window.navigator.vibrate === 'function') {
      window.navigator.vibrate(100);
    }
  } catch {}
}

export function useGridDrag({
  canDrag,
  longPressDelay = 0,
  photos,
  draftPhotos,
  onDragStart,
  onDraftChange,
  onDragCommit,
}: UseGridDragParams) {
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [floating, setFloating] = useState<FloatingTileState | null>(null);
  const [hoverZone, setHoverZone] = useState<DropZoneAction>(null);

  const pendingPhotoRef = useRef<UserPhoto | null>(null);
  const draggedPhotoRef = useRef<UserPhoto | null>(null);
  const startPosRef = useRef<{ x: number; y: number } | null>(null);
  const pointerPosRef = useRef<{ x: number; y: number } | null>(null);
  const activeTileElRef = useRef<HTMLElement | null>(null);
  const draggingIdRef = useRef<string | null>(null);
  const hoverZoneRef = useRef<DropZoneAction>(null);
  const suppressClickRef = useRef(false);
  const prevRectsRef = useRef<Map<string, DOMRect>>(new Map());
  const lastTargetIdRef = useRef<string | null>(null);
  const lastSwapAtRef = useRef<number>(0);
  const holdTimerRef = useRef<number | null>(null);
  const initialOrderRef = useRef<string>('');
  const latestOrderRef = useRef<UserPhoto[] | null>(null);
  const hasUserInteractionRef = useRef(false);

  const photosRef = useRef(photos);
  photosRef.current = photos;
  const draftPhotosRef = useRef(draftPhotos);
  draftPhotosRef.current = draftPhotos;
  const canDragRef = useRef(canDrag);
  canDragRef.current = canDrag;
  const longPressDelayRef = useRef(longPressDelay);
  longPressDelayRef.current = longPressDelay;

  const onDragStartRef = useRef(onDragStart);
  onDragStartRef.current = onDragStart;
  const onDraftChangeRef = useRef(onDraftChange);
  onDraftChangeRef.current = onDraftChange;
  const onDragCommitRef = useRef(onDragCommit);
  onDragCommitRef.current = onDragCommit;

  const clearHoldTimer = () => {
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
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

  const activeListForKey = draftPhotos.length > 0 ? draftPhotos : photos;
  const orderKey = activeListForKey.map((p) => p.id).join('|');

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

  const detectDropZone = (clientX: number, clientY: number): DropZoneAction => {
    const el = document.elementFromPoint(clientX, clientY);
    const zoneEl = el?.closest('[data-drop-zone]') as HTMLElement | null;
    const raw = zoneEl?.getAttribute('data-drop-zone');
    if (raw === 'avatar' || raw === 'delete') return raw;
    return null;
  };

  const swapAtPoint = (clientX: number, clientY: number) => {
    const activeId = draggingIdRef.current;
    if (!activeId) return;

    const zone = detectDropZone(clientX, clientY);
    if (zone !== hoverZoneRef.current) {
      hoverZoneRef.current = zone;
      setHoverZone(zone);
      if (zone) {
        try {
          window.navigator.vibrate?.(45);
        } catch {}
      }
    }

    if (zone) {
      lastTargetIdRef.current = null;
      return;
    }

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
      latestOrderRef.current ||
      (draftPhotosRef.current.length > 0 ? draftPhotosRef.current : photosRef.current);
    const fromIdx = list.findIndex((p) => p.id === activeId);
    const toIdx = list.findIndex((p) => p.id === targetId);

    if (fromIdx === -1 || toIdx === -1 || fromIdx === toIdx) return;

    lastTargetIdRef.current = targetId;
    lastSwapAtRef.current = now;

    captureRects();
    const nextList = moveArrayItem(list, fromIdx, toIdx);
    latestOrderRef.current = nextList;
    onDraftChangeRef.current(nextList);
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
          const edge = 76;
          let delta = 0;

          const overCounter = Boolean(
            document.elementFromPoint(pos.x, pos.y)?.closest('.album-top-counter')
          );

          if (overCounter) {
            delta = -11;
          } else if (pos.y >= rect.top - 10 && pos.y < rect.top + edge) {
            const ratio = Math.min(1, (rect.top + edge - pos.y) / edge);
            delta = -Math.ceil(ratio * 14);
          } else if (pos.y > rect.bottom - edge && pos.y <= rect.bottom + 40) {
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
    if (!canDrag) {
      clearHoldTimer();
      pendingPhotoRef.current = null;
      draggedPhotoRef.current = null;
      startPosRef.current = null;
      activeTileElRef.current = null;
      pointerPosRef.current = null;
      hoverZoneRef.current = null;
      setHoverZone(null);
      if (draggingIdRef.current) {
        draggingIdRef.current = null;
        setDraggingId(null);
        setFloating(null);
      }
      return;
    }

    const startFloating = (photo: UserPhoto, curX: number, curY: number) => {
      const el = activeTileElRef.current;
      if (!el || !startPosRef.current) return;

      const baseList =
        draftPhotosRef.current.length > 0 ? [...draftPhotosRef.current] : [...photosRef.current];
      initialOrderRef.current = baseList.map((p) => p.id).join('|');
      latestOrderRef.current = baseList;

      pendingPhotoRef.current = null;
      draggedPhotoRef.current = photo;
      suppressClickRef.current = true;
      draggingIdRef.current = photo.id;
      hoverZoneRef.current = null;
      setHoverZone(null);
      setDraggingId(photo.id);

      const rect = el.getBoundingClientRect();
      setFloating({
        photo,
        width: rect.width,
        height: rect.height,
        left: rect.left,
        top: rect.top,
        dx: curX - startPosRef.current.x,
        dy: curY - startPosRef.current.y,
      });

      triggerHapticNudge();
      onDragStartRef.current?.();
    };

    const moveTileAt = (clientX: number, clientY: number) => {
      pointerPosRef.current = { x: clientX, y: clientY };

      if (!draggingIdRef.current && pendingPhotoRef.current && startPosRef.current) {
        const dist = Math.hypot(
          clientX - startPosRef.current.x,
          clientY - startPosRef.current.y
        );

        if (longPressDelayRef.current > 0) {
          if (dist >= 8) {
            clearHoldTimer();
            pendingPhotoRef.current = null;
            startPosRef.current = null;
            activeTileElRef.current = null;
          }
          return;
        }

        if (dist >= 5) {
          startFloating(pendingPhotoRef.current, clientX, clientY);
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
      if (
        (draggingIdRef.current || (pendingPhotoRef.current && longPressDelayRef.current === 0)) &&
        e.cancelable
      ) {
        e.preventDefault();
      }
      moveTileAt(t.clientX, t.clientY);
    };

    const handleMouseMove = (e: MouseEvent) => {
      moveTileAt(e.clientX, e.clientY);
    };

    const handleEnd = () => {
      clearHoldTimer();
      pendingPhotoRef.current = null;
      startPosRef.current = null;
      activeTileElRef.current = null;
      pointerPosRef.current = null;
      lastTargetIdRef.current = null;

      if (draggingIdRef.current) {
        const finalList =
          latestOrderRef.current ||
          (draftPhotosRef.current.length > 0 ? draftPhotosRef.current : photosRef.current);
        const changed = finalList.map((p) => p.id).join('|') !== initialOrderRef.current;
        const dropAction = hoverZoneRef.current;
        const droppedPhoto = draggedPhotoRef.current;

        draggingIdRef.current = null;
        draggedPhotoRef.current = null;
        latestOrderRef.current = null;
        hoverZoneRef.current = null;
        setHoverZone(null);
        setDraggingId(null);
        setFloating(null);
        suppressClickRef.current = true;
        window.setTimeout(() => {
          suppressClickRef.current = false;
        }, 160);

        onDragCommitRef.current?.(finalList, changed, dropAction, droppedPhoto);
      }
    };

    document.addEventListener('touchmove', handleTouchMove, { passive: false });
    document.addEventListener('touchend', handleEnd);
    document.addEventListener('touchcancel', handleEnd);
    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleEnd);

    return () => {
      clearHoldTimer();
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
    if (list.length === 0) return;

    clearHoldTimer();
    startPosRef.current = { x: clientX, y: clientY };
    pointerPosRef.current = { x: clientX, y: clientY };
    activeTileElRef.current = tileEl;
    pendingPhotoRef.current = photo;

    if (!hasUserInteractionRef.current) {
      hasUserInteractionRef.current = true;
      try {
        window.navigator.vibrate?.(1);
      } catch {}
    }

    const delay = longPressDelayRef.current;
    if (delay > 0) {
      holdTimerRef.current = window.setTimeout(() => {
        holdTimerRef.current = null;
        if (!pendingPhotoRef.current || !startPosRef.current || !activeTileElRef.current) return;
        const pos = pointerPosRef.current || startPosRef.current;
        const activePhoto = pendingPhotoRef.current;

        const baseList =
          draftPhotosRef.current.length > 0 ? [...draftPhotosRef.current] : [...photosRef.current];
        initialOrderRef.current = baseList.map((p) => p.id).join('|');
        latestOrderRef.current = baseList;

        pendingPhotoRef.current = null;
        draggedPhotoRef.current = activePhoto;
        suppressClickRef.current = true;
        draggingIdRef.current = activePhoto.id;
        hoverZoneRef.current = null;
        setHoverZone(null);
        setDraggingId(activePhoto.id);

        const rect = activeTileElRef.current.getBoundingClientRect();
        setFloating({
          photo: activePhoto,
          width: rect.width,
          height: rect.height,
          left: rect.left,
          top: rect.top,
          dx: pos.x - startPosRef.current.x,
          dy: pos.y - startPosRef.current.y,
        });

        triggerHapticNudge();
        onDragStartRef.current?.();
      }, delay);
    }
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
    hoverZone,
    suppressClickRef,
    captureRects,
    handleTileTouchStart,
    handleTileMouseDown,
  };
}
