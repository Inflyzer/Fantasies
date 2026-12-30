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
  onDragCommit?: (finalList: UserPhoto[], changed: boolean, droppedPhotoId: string) => void;
}

export function triggerPhotoDragHaptic() {
  try {
    (window as any).__allowPhotoVibrate = true;
    navigator.vibrate?.(45);
  } catch {}
}

function findSlotIndexAtCenter(
  centerX: number,
  centerY: number,
  totalCount: number,
  curIdx: number
): number {
  const gridEl = document.querySelector<HTMLElement>('.photo-grid');
  if (!gridEl || totalCount <= 0) return -1;

  const gridRect = gridEl.getBoundingClientRect();
  const cols = 3;
  const colW = gridRect.width / cols;
  if (colW <= 0) return -1;

  const firstTile = gridEl.querySelector<HTMLElement>('[data-photo-id]');
  const rowH = firstTile && firstTile.offsetHeight > 0 ? firstTile.offsetHeight : colW;

  const relX = centerX - gridRect.left;
  const relY = centerY - gridRect.top;

  const maxRows = Math.ceil(totalCount / cols);
  const clampedX = Math.max(0, Math.min(gridRect.width - 1, relX));
  const clampedY = Math.max(0, Math.min(maxRows * rowH - 1, relY));

  const col = Math.floor(clampedX / colW);
  const row = Math.floor(clampedY / rowH);
  const targetIdx = Math.min(totalCount - 1, Math.max(0, row * cols + col));

  if (targetIdx === curIdx || curIdx < 0) return targetIdx;

  const curCol = curIdx % cols;
  const curRow = Math.floor(curIdx / cols);
  const curCenterX = (curCol + 0.5) * colW;
  const curCenterY = (curRow + 0.5) * rowH;

  const thresholdX = colW * 0.58;
  const thresholdY = rowH * 0.58;

  const movedEnoughX = col === curCol || Math.abs(clampedX - curCenterX) >= thresholdX;
  const movedEnoughY = row === curRow || Math.abs(clampedY - curCenterY) >= thresholdY;

  if (!movedEnoughX || !movedEnoughY) return curIdx;

  return targetIdx;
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
  const [isActiveDrag, setIsActiveDrag] = useState(false);
  const [floating, setFloating] = useState<FloatingTileState | null>(null);

  const floatingElRef = useRef<HTMLDivElement | null>(null);
  const pendingPhotoRef = useRef<UserPhoto | null>(null);
  const startPosRef = useRef<{ x: number; y: number } | null>(null);
  const startCenterRef = useRef<{ x: number; y: number } | null>(null);
  const originRectRef = useRef<{ left: number; top: number } | null>(null);
  const pointerPosRef = useRef<{ x: number; y: number } | null>(null);
  const activeTileElRef = useRef<HTMLElement | null>(null);
  const draggingIdRef = useRef<string | null>(null);
  const settlingRef = useRef<boolean>(false);
  const settleTimerRef = useRef<number | null>(null);
  const suppressClickRef = useRef(false);
  const suppressTimerRef = useRef<number | null>(null);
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
      if (settleTimerRef.current !== null) window.clearTimeout(settleTimerRef.current);
    };
  }, []);

  const swapAtPoint = (clientX: number, clientY: number) => {
    const activeId = draggingIdRef.current;
    if (!activeId || settlingRef.current || !startPosRef.current || !startCenterRef.current) return;

    const list =
      latestOrderRef.current ||
      (draftPhotosRef.current.length > 0 ? draftPhotosRef.current : photosRef.current);

    const fromIdx = list.findIndex((p) => p.id === activeId);
    if (fromIdx === -1) return;

    const dx = clientX - startPosRef.current.x;
    const dy = clientY - startPosRef.current.y;
    const tileCenterX = startCenterRef.current.x + dx;
    const tileCenterY = startCenterRef.current.y + dy;

    const toIdx = findSlotIndexAtCenter(tileCenterX, tileCenterY, list.length, fromIdx);
    if (toIdx === -1 || fromIdx === toIdx) return;

    const nextList = moveArrayItem(list, fromIdx, toIdx);
    latestOrderRef.current = nextList;
    onDraftChangeRef.current(nextList);
  };

  useGridAutoScroll({
    active: isActiveDrag,
    getPointerPos: () => (draggingIdRef.current && !settlingRef.current ? pointerPosRef.current : null),
    onScrolled: swapAtPoint,
  });

  useEffect(() => {
    if (!canDrag) {
      clearHoldTimer();
      if (settleTimerRef.current !== null) {
        window.clearTimeout(settleTimerRef.current);
        settleTimerRef.current = null;
      }
      settlingRef.current = false;
      pendingPhotoRef.current = null;
      startPosRef.current = null;
      startCenterRef.current = null;
      originRectRef.current = null;
      activeTileElRef.current = null;
      pointerPosRef.current = null;
      setIsActiveDrag(false);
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

      if (settleTimerRef.current !== null) {
        window.clearTimeout(settleTimerRef.current);
        settleTimerRef.current = null;
      }
      settlingRef.current = false;

      const activeEl = document.activeElement as HTMLElement | null;
      if (activeEl && typeof activeEl.blur === 'function') {
        activeEl.blur();
      }

      const baseList =
        draftPhotosRef.current.length > 0 ? [...draftPhotosRef.current] : [...photosRef.current];
      initialOrderRef.current = baseList.map((p) => p.id).join('|');
      latestOrderRef.current = baseList;

      const rect = el.getBoundingClientRect();
      originRectRef.current = { left: rect.left, top: rect.top };
      startCenterRef.current = {
        x: rect.left + rect.width / 2,
        y: rect.top + rect.height / 2,
      };

      pendingPhotoRef.current = null;
      suppressClickRef.current = true;
      draggingIdRef.current = photo.id;
      setDraggingId(photo.id);
      setIsActiveDrag(true);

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
      if (settlingRef.current) return;
      pointerPosRef.current = { x: clientX, y: clientY };

      if (!draggingIdRef.current && pendingPhotoRef.current && startPosRef.current) {
        const dist = Math.hypot(clientX - startPosRef.current.x, clientY - startPosRef.current.y);
        if (longPressDelayRef.current > 0) {
          if (dist >= 8) {
            clearHoldTimer();
            pendingPhotoRef.current = null;
            startPosRef.current = null;
            startCenterRef.current = null;
            originRectRef.current = null;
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
        floatingElRef.current.style.transition = 'none';
        floatingElRef.current.style.transform = `translate3d(${dx}px, ${dy}px, 0) scale(1.18)`;
      }

      swapAtPoint(clientX, clientY);
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (settlingRef.current) return;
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

      if (!draggingIdRef.current) {
        startPosRef.current = null;
        startCenterRef.current = null;
        originRectRef.current = null;
        activeTileElRef.current = null;
        pointerPosRef.current = null;
        return;
      }

      if (settlingRef.current) return;

      setIsActiveDrag(false);

      const droppedId = draggingIdRef.current;
      const finalList =
        latestOrderRef.current ||
        (draftPhotosRef.current.length > 0 ? draftPhotosRef.current : photosRef.current);
      const changed = finalList.map((p) => p.id).join('|') !== initialOrderRef.current;

      const targetSlotEl = document.querySelector<HTMLElement>(
        `.photo-grid [data-photo-id="${droppedId}"]`
      );
      const floatEl = floatingElRef.current;
      const origin = originRectRef.current;

      startPosRef.current = null;
      startCenterRef.current = null;
      originRectRef.current = null;
      activeTileElRef.current = null;
      pointerPosRef.current = null;

      suppressClickRef.current = true;
      if (suppressTimerRef.current !== null) window.clearTimeout(suppressTimerRef.current);
      suppressTimerRef.current = window.setTimeout(() => {
        suppressClickRef.current = false;
      }, 320);

      const finishDrop = () => {
        settleTimerRef.current = null;
        settlingRef.current = false;
        draggingIdRef.current = null;
        latestOrderRef.current = null;
        setDraggingId(null);
        setFloating(null);
        onDragCommitRef.current?.(finalList, changed, droppedId);
      };

      if (targetSlotEl && floatEl && origin) {
        settlingRef.current = true;
        const targetRect = targetSlotEl.getBoundingClientRect();
        const landDx = targetRect.left - origin.left;
        const landDy = targetRect.top - origin.top;

        floatEl.style.transition =
          'transform 185ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 185ms ease';
        floatEl.style.boxShadow = '0 4px 12px rgba(0, 0, 0, 0.35)';
        floatEl.style.transform = `translate3d(${landDx}px, ${landDy}px, 0) scale(1)`;

        settleTimerRef.current = window.setTimeout(finishDrop, 190);
      } else {
        finishDrop();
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
    if (!canDragRef.current || settlingRef.current) return;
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

        const rect = activeTileElRef.current.getBoundingClientRect();
        originRectRef.current = { left: rect.left, top: rect.top };
        startCenterRef.current = {
          x: rect.left + rect.width / 2,
          y: rect.top + rect.height / 2,
        };

        pendingPhotoRef.current = null;
        suppressClickRef.current = true;
        draggingIdRef.current = activePhoto.id;
        setDraggingId(activePhoto.id);
        setIsActiveDrag(true);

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
    isActiveDrag,
    floating,
    floatingElRef,
    suppressClickRef,
    handleTileTouchStart,
    handleTileMouseDown,
  };
}
