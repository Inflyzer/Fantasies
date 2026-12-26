import React, { useEffect, useRef, useState } from 'react';
import { type UserPhoto } from './Types';
import { moveArrayItem } from './Order';
import { useTileFlip } from './Flip';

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
  onDragStart?: (photo: UserPhoto, tileRect: DOMRect) => void;
  onDragMoveStart?: () => void;
  onDraftChange: (next: UserPhoto[]) => void;
  onDragCommit?: (
    finalList: UserPhoto[],
    changed: boolean,
    dropAction: DropZoneAction,
    draggedPhoto: UserPhoto | null,
    didMove: boolean
  ) => void;
}

export function triggerPhotoDragHaptic() {
  try {
    (window as any).__allowPhotoVibrate = true;
    navigator.vibrate?.(45);
  } catch {}
}

export function useGridDrag({
  canDrag,
  longPressDelay = 0,
  photos,
  draftPhotos,
  onDragStart,
  onDragMoveStart,
  onDraftChange,
  onDragCommit,
}: UseGridDragParams) {
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [floating, setFloating] = useState<FloatingTileState | null>(null);
  const [hoverZone, setHoverZone] = useState<DropZoneAction>(null);

  const pendingPhotoRef = useRef<UserPhoto | null>(null);
  const draggedPhotoRef = useRef<UserPhoto | null>(null);
  const startPosRef = useRef<{ x: number; y: number } | null>(null);
  const dragOriginPosRef = useRef<{ x: number; y: number } | null>(null);
  const pointerPosRef = useRef<{ x: number; y: number } | null>(null);
  const activeTileElRef = useRef<HTMLElement | null>(null);
  const draggingIdRef = useRef<string | null>(null);
  const didMoveRef = useRef<boolean>(false);
  const hoverZoneRef = useRef<DropZoneAction>(null);
  const suppressClickRef = useRef(false);
  const suppressTimerRef = useRef<number | null>(null);
  const lastTargetIdRef = useRef<string | null>(null);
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
  const onDragMoveStartRef = useRef(onDragMoveStart);
  onDragMoveStartRef.current = onDragMoveStart;
  const onDraftChangeRef = useRef(onDraftChange);
  onDraftChangeRef.current = onDraftChange;
  const onDragCommitRef = useRef(onDragCommit);
  onDragCommitRef.current = onDragCommit;

  const activeListForKey = draftPhotos.length > 0 ? draftPhotos : photos;
  const orderKey = activeListForKey.map((p) => p.id).join('|');
  const captureRects = useTileFlip(orderKey, draggingIdRef);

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

  const detectDropZone = (clientX: number, clientY: number): DropZoneAction => {
    const el = document.elementFromPoint(clientX, clientY);
    const zoneEl = el?.closest('[data-drop-zone]') as HTMLElement | null;
    const raw = zoneEl?.getAttribute('data-drop-zone');
    return raw === 'avatar' || raw === 'delete' ? raw : null;
  };

  const swapAtPoint = (clientX: number, clientY: number) => {
    const activeId = draggingIdRef.current;
    if (!activeId) return;

    const zone = detectDropZone(clientX, clientY);
    if (zone !== hoverZoneRef.current) {
      hoverZoneRef.current = zone;
      setHoverZone(zone);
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
    if (targetId === lastTargetIdRef.current && now - lastSwapAtRef.current < 240) return;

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
      if (draggingIdRef.current && didMoveRef.current && pos) {
        const scroller = document.querySelector('.album-grid-scroll') as HTMLElement | null;
        if (scroller) {
          const rect = scroller.getBoundingClientRect();
          const edge = 76;
          let delta = 0;
          const overCounter = Boolean(
            document.elementFromPoint(pos.x, pos.y)?.closest('.album-top-counter')
          );

          if (overCounter) delta = -11;
          else if (pos.y >= rect.top - 10 && pos.y < rect.top + edge) {
            delta = -Math.ceil(Math.min(1, (rect.top + edge - pos.y) / edge) * 14);
          } else if (pos.y > rect.bottom - edge && pos.y <= rect.bottom + 40) {
            delta = Math.ceil(Math.min(1, (pos.y - (rect.bottom - edge)) / edge) * 14);
          }

          if (delta !== 0) {
            const prevTop = scroller.scrollTop;
            scroller.scrollTop += delta;
            if (scroller.scrollTop !== prevTop) swapAtPoint(pos.x, pos.y);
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
      dragOriginPosRef.current = null;
      activeTileElRef.current = null;
      pointerPosRef.current = null;
      didMoveRef.current = false;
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
      didMoveRef.current = false;
      dragOriginPosRef.current = { x: curX, y: curY };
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

      triggerPhotoDragHaptic();
      onDragStartRef.current?.(photo, rect);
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

      if (!didMoveRef.current && dragOriginPosRef.current) {
        const moveDist = Math.hypot(
          clientX - dragOriginPosRef.current.x,
          clientY - dragOriginPosRef.current.y
        );
        if (moveDist >= 7) {
          didMoveRef.current = true;
          onDragMoveStartRef.current?.();
        }
      }

      const dx = clientX - startPosRef.current.x;
      const dy = clientY - startPosRef.current.y;
      setFloating((prev) => (prev ? { ...prev, dx, dy } : null));

      if (didMoveRef.current) {
        swapAtPoint(clientX, clientY);
      }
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
      dragOriginPosRef.current = null;
      activeTileElRef.current = null;
      pointerPosRef.current = null;
      lastTargetIdRef.current = null;

      if (draggingIdRef.current) {
        const finalList =
          latestOrderRef.current ||
          (draftPhotosRef.current.length > 0 ? draftPhotosRef.current : photosRef.current);
        const changed = finalList.map((p) => p.id).join('|') !== initialOrderRef.current;
        const dropAction = didMoveRef.current ? hoverZoneRef.current : null;
        const droppedPhoto = draggedPhotoRef.current;
        const moved = didMoveRef.current;

        draggingIdRef.current = null;
        draggedPhotoRef.current = null;
        latestOrderRef.current = null;
        didMoveRef.current = false;
        hoverZoneRef.current = null;
        setHoverZone(null);
        setDraggingId(null);
        setFloating(null);
        suppressClickRef.current = true;
        if (suppressTimerRef.current !== null) window.clearTimeout(suppressTimerRef.current);
        suppressTimerRef.current = window.setTimeout(() => {
          suppressClickRef.current = false;
        }, 160);

        onDragCommitRef.current?.(finalList, changed, dropAction, droppedPhoto, moved);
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

        const baseList =
          draftPhotosRef.current.length > 0 ? [...draftPhotosRef.current] : [...photosRef.current];
        initialOrderRef.current = baseList.map((p) => p.id).join('|');
        latestOrderRef.current = baseList;

        pendingPhotoRef.current = null;
        draggedPhotoRef.current = activePhoto;
        suppressClickRef.current = true;
        draggingIdRef.current = activePhoto.id;
        didMoveRef.current = false;
        dragOriginPosRef.current = { x: pos.x, y: pos.y };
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

        triggerPhotoDragHaptic();
        onDragStartRef.current?.(activePhoto, rect);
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
    hoverZone,
    suppressClickRef,
    captureRects,
    handleTileTouchStart,
    handleTileMouseDown,
  };
}
