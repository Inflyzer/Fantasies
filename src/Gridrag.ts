import React, { useEffect, useRef, useState } from 'react';
import { type UserPhoto } from './Types';
import { moveArrayItem } from './Order';
import { useGridAutoScroll } from './Dragscroll';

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
  longPressDelay?: number;
  photos: UserPhoto[];
  draftPhotos: UserPhoto[];
  onDragStart?: () => void;
  onDraftChange: (next: UserPhoto[]) => void;
  onDragCommit?: (finalList: UserPhoto[], changed: boolean) => void;
}

export function triggerPhotoDragHaptic() {
  try {
    (window as any).__allowPhotoVibrate = true;
    navigator.vibrate?.(45);
  } catch {}
}

function findSlotIndexAtPoint(
  clientX: number,
  clientY: number,
  totalCount: number
): number {
  const gridEl = document.querySelector<HTMLElement>('.photo-grid');
  if (!gridEl || totalCount <= 0) return -1;

  const gridRect = gridEl.getBoundingClientRect();
  const cols = 3;
  const colW = gridRect.width / cols;
  if (colW <= 0) return -1;

  const firstTile = gridEl.querySelector<HTMLElement>('[data-photo-id]');
  const rowH = firstTile && firstTile.offsetHeight > 0 ? firstTile.offsetHeight : colW;

  const relX = clientX - gridRect.left;
  const relY = clientY - gridRect.top;

  if (relX < -12 || relX > gridRect.width + 12 || relY < -12) return -1;

  const clampedX = Math.max(0, Math.min(gridRect.width - 1, relX));
  const clampedY = Math.max(0, relY);

  const col = Math.floor(clampedX / colW);
  const row = Math.floor(clampedY / rowH);
  const idx = row * cols + col;

  if (idx < 0 || idx >= totalCount) return -1;

  const cellLeft = col * colW;
  const cellTop = row * rowH;
  const insetX = colW * 0.14;
  const insetY = rowH * 0.14;

  if (
    clampedX < cellLeft + insetX ||
    clampedX > cellLeft + colW - insetX ||
    clampedY < cellTop + insetY ||
    clampedY > cellTop + rowH - insetY
  ) {
    return -1;
  }

  return idx;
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

  const floatingElRef = useRef<HTMLDivElement | null>(null);
  const pendingPhotoRef = useRef<UserPhoto | null>(null);
  const startPosRef = useRef<{ x: number; y: number } | null>(null);
  const pointerPosRef = useRef<{ x: number; y: number } | null>(null);
  const activeTileElRef = useRef<HTMLElement | null>(null);
  const draggingIdRef = useRef<string | null>(null);
  const suppressClickRef = useRef(false);
  const suppressTimerRef = useRef<number | null>(null);
  const lastTargetIdxRef = useRef<number>(-1);
  const lastSwapAtRef = useRef<number>(0);
  const holdTimerRef = useRef<number | null>(null);
  const initialOrderRef = useRef<string>('');
  const latestOrderRef = useRef<UserPhoto[] | null>(null);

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

  useEffect(() => {
    return () => {
      if (suppressTimerRef.current !== null) window.clearTimeout(suppressTimerRef.current);
    };
  }, []);

  const swapAtPoint = (clientX: number, clientY: number) => {
    const activeId = draggingIdRef.current;
    if (!activeId) return;

    const list =
      latestOrderRef.current ||
      (draftPhotosRef.current.length > 0 ? draftPhotosRef.current : photosRef.current);

    const toIdx = findSlotIndexAtPoint(clientX, clientY, list.length);
    if (toIdx === -1) {
      lastTargetIdxRef.current = -1;
      return;
    }

    const fromIdx = list.findIndex((p) => p.id === activeId);
    if (fromIdx === -1 || fromIdx === toIdx) return;

    const now = performance.now();
    if (toIdx === lastTargetIdxRef.current && now - lastSwapAtRef.current < 90) return;

    lastTargetIdxRef.current = toIdx;
    lastSwapAtRef.current = now;

    const nextList = moveArrayItem(list, fromIdx, toIdx);
    latestOrderRef.current = nextList;
    onDraftChangeRef.current(nextList);
  };

  useGridAutoScroll({
    active: Boolean(draggingId),
    getPointerPos: () => (draggingIdRef.current ? pointerPosRef.current : null),
    onScrolled: swapAtPoint,
  });

  useEffect(() => {
    if (!canDrag) {
      clearHoldTimer();
      pendingPhotoRef.current = null;
      startPosRef.current = null;
      activeTileElRef.current = null;
      pointerPosRef.current = null;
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

      const activeEl = document.activeElement as HTMLElement | null;
      if (activeEl && typeof activeEl.blur === 'function') {
        activeEl.blur();
      }

      const baseList =
        draftPhotosRef.current.length > 0 ? [...draftPhotosRef.current] : [...photosRef.current];
      initialOrderRef.current = baseList.map((p) => p.id).join('|');
      latestOrderRef.current = baseList;

      pendingPhotoRef.current = null;
      suppressClickRef.current = true;
      draggingIdRef.current = photo.id;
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

      triggerPhotoDragHaptic();
      onDragStartRef.current?.();
    };

    const moveTileAt = (clientX: number, clientY: number) => {
      pointerPosRef.current = { x: clientX, y: clientY };

      if (!draggingIdRef.current && pendingPhotoRef.current && startPosRef.current) {
        const dist = Math.hypot(clientX - startPosRef.current.x, clientY - startPosRef.current.y);
        if (longPressDelayRef.current > 0) {
          if (dist >= 8) {
            clearHoldTimer();
            pendingPhotoRef.current = null;
            startPosRef.current = null;
            activeTileElRef.current = null;
          }
          return;
        }
        if (dist >= 5) startFloating(pendingPhotoRef.current, clientX, clientY);
      }

      const activeId = draggingIdRef.current;
      if (!activeId || !startPosRef.current) return;

      const dx = clientX - startPosRef.current.x;
      const dy = clientY - startPosRef.current.y;

      if (floatingElRef.current) {
        floatingElRef.current.style.transform = `translate3d(${dx}px, ${dy}px, 0) scale(1.18)`;
      }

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

    const handleMouseMove = (e: MouseEvent) => moveTileAt(e.clientX, e.clientY);

    const handleEnd = () => {
      clearHoldTimer();
      pendingPhotoRef.current = null;
      startPosRef.current = null;
      activeTileElRef.current = null;
      pointerPosRef.current = null;
      lastTargetIdxRef.current = -1;

      if (draggingIdRef.current) {
        const finalList =
          latestOrderRef.current ||
          (draftPhotosRef.current.length > 0 ? draftPhotosRef.current : photosRef.current);
        const changed = finalList.map((p) => p.id).join('|') !== initialOrderRef.current;

        draggingIdRef.current = null;
        latestOrderRef.current = null;
        setDraggingId(null);
        setFloating(null);
        suppressClickRef.current = true;
        if (suppressTimerRef.current !== null) window.clearTimeout(suppressTimerRef.current);
        suppressTimerRef.current = window.setTimeout(() => {
          suppressClickRef.current = false;
        }, 280);

        onDragCommitRef.current?.(finalList, changed);
      }
    };

    const handleSuppressClickCapture = (e: MouseEvent) => {
      if (draggingIdRef.current || suppressClickRef.current) {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
      }
    };

    document.addEventListener('touchmove', handleTouchMove, { capture: true, passive: false });
    document.addEventListener('touchend', handleEnd, true);
    document.addEventListener('touchcancel', handleEnd, true);
    document.addEventListener('mousemove', handleMouseMove, true);
    document.addEventListener('mouseup', handleEnd, true);
    document.addEventListener('click', handleSuppressClickCapture, true);

    return () => {
      clearHoldTimer();
      document.removeEventListener('touchmove', handleTouchMove, true);
      document.removeEventListener('touchend', handleEnd, true);
      document.removeEventListener('touchcancel', handleEnd, true);
      document.removeEventListener('mousemove', handleMouseMove, true);
      document.removeEventListener('mouseup', handleEnd, true);
      document.removeEventListener('click', handleSuppressClickCapture, true);
    };
  }, [canDrag]);

  const beginTouch = (
    clientX: number,
    clientY: number,
    photo: UserPhoto,
    tileEl: HTMLElement | null
  ) => {
    if (!canDragRef.current) return;
    const list = draftPhotosRef.current.length > 0 ? draftPhotosRef.current : photosRef.current;
    if (list.length === 0) return;

    clearHoldTimer();
    startPosRef.current = { x: clientX, y: clientY };
    pointerPosRef.current = { x: clientX, y: clientY };
    activeTileElRef.current = tileEl;
    pendingPhotoRef.current = photo;

    const delay = longPressDelayRef.current;
    if (delay > 0) {
      holdTimerRef.current = window.setTimeout(() => {
        holdTimerRef.current = null;
        if (!pendingPhotoRef.current || !startPosRef.current || !activeTileElRef.current) return;
        const pos = pointerPosRef.current || startPosRef.current;
        const activePhoto = pendingPhotoRef.current;

        const activeEl = document.activeElement as HTMLElement | null;
        if (activeEl && typeof activeEl.blur === 'function') {
          activeEl.blur();
        }

        const baseList =
          draftPhotosRef.current.length > 0 ? [...draftPhotosRef.current] : [...photosRef.current];
        initialOrderRef.current = baseList.map((p) => p.id).join('|');
        latestOrderRef.current = baseList;

        pendingPhotoRef.current = null;
        suppressClickRef.current = true;
        draggingIdRef.current = activePhoto.id;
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

        triggerPhotoDragHaptic();
        onDragStartRef.current?.();
      }, delay);
    }
  };

  const handleTileTouchStart = (e: React.TouchEvent, photo: UserPhoto) => {
    const t = e.touches[0];
    if (t) beginTouch(t.clientX, t.clientY, photo, e.currentTarget as HTMLElement);
  };

  const handleTileMouseDown = (e: React.MouseEvent, photo: UserPhoto) => {
    if (e.button === 0) beginTouch(e.clientX, e.clientY, photo, e.currentTarget as HTMLElement);
  };

  return {
    draggingId,
    floating,
    floatingElRef,
    suppressClickRef,
    handleTileTouchStart,
    handleTileMouseDown,
  };
}
