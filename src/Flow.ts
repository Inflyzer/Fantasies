import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { type UserPhoto } from './ProfileHook';

export interface OriginRect {
  left: number;
  top: number;
  width: number;
  height: number;
  isCircle?: boolean;
}

export interface ClosingFlight {
  url: string;
  from: OriginRect;
  to: OriginRect;
}

interface UseAlbumFlowParams {
  isOwner: boolean;
  photos: UserPhoto[];
  viewMode: 'grid' | 'carousel';
  currentIndex: number;
  cameFromGrid: boolean;
  reordering: boolean;
  loading: boolean;
  savingOrder: boolean;
  onDelete: (photo: UserPhoto, silent?: boolean) => Promise<void> | void;
  onSaveOrder: (ordered: UserPhoto[]) => Promise<boolean>;
  onStateChange: (mode: 'grid' | 'carousel' | null, idx: number, fromGrid: boolean) => void;
}

function measureHeroOrigin(idx: number): OriginRect | null {
  const candidates = Array.from(
    document.querySelectorAll(`[data-hero-photo-idx="${idx}"]`)
  ) as HTMLElement[];
  const target = candidates[candidates.length - 1] || candidates[0];
  if (!target) return null;
  const r = target.getBoundingClientRect();
  if (r.width <= 0 || r.height <= 0) return null;
  return { left: r.left, top: r.top, width: r.width, height: r.height, isCircle: true };
}

function measureGridTileOrigin(photoId?: string): OriginRect | null {
  if (!photoId) return null;
  const el = document.querySelector(`[data-photo-id="${photoId}"]`) as HTMLElement | null;
  if (!el) return null;
  const r = el.getBoundingClientRect();
  if (r.width <= 0 || r.height <= 0) return null;
  return { left: r.left, top: r.top, width: r.width, height: r.height, isCircle: false };
}

export function useAlbumFlow({
  isOwner,
  photos,
  viewMode,
  currentIndex,
  cameFromGrid,
  reordering,
  loading,
  savingOrder,
  onDelete,
  onSaveOrder,
  onStateChange,
}: UseAlbumFlowParams) {
  const [deletingAll, setDeletingAll] = useState(false);
  const [slideAnim, setSlideAnim] = useState<'none' | 'next' | 'prev'>('none');
  const [openingOrigin, setOpeningOrigin] = useState<OriginRect | null>(null);
  const [closingFlight, setClosingFlight] = useState<ClosingFlight | null>(null);

  const stageElRef = useRef<HTMLDivElement | null>(null);
  const prevModeRef = useRef<'grid' | 'carousel'>(viewMode);
  const prevIdxRef = useRef<number>(currentIndex);
  const closingToGridRef = useRef<boolean>(false);
  const bypassPopInterceptRef = useRef<boolean>(false);

  const photosRef = useRef(photos);
  photosRef.current = photos;
  const currentIndexRef = useRef(currentIndex);
  currentIndexRef.current = currentIndex;
  const viewModeRef = useRef(viewMode);
  viewModeRef.current = viewMode;
  const cameFromGridRef = useRef(cameFromGrid);
  cameFromGridRef.current = cameFromGrid;
  const reorderingRef = useRef(reordering);
  reorderingRef.current = reordering;
  const closingFlightRef = useRef(closingFlight);
  closingFlightRef.current = closingFlight;

  const setStageRef = (el: HTMLDivElement | null) => {
    stageElRef.current = el;
  };

  useLayoutEffect(() => {
    if (viewMode === 'carousel' && openingOrigin === null && prevModeRef.current !== 'carousel') {
      const origin = measureHeroOrigin(currentIndex);
      if (origin) {
        setOpeningOrigin(origin);
      }
    }

    if (viewMode === 'grid' && prevModeRef.current === 'carousel' && closingToGridRef.current) {
      closingToGridRef.current = false;
      const fromRect = (window as any).__albumLastStageRect as OriginRect | undefined;
      delete (window as any).__albumLastStageRect;

      const targetPhoto = photos[prevIdxRef.current];
      const toRect = measureGridTileOrigin(targetPhoto?.id);
      if (fromRect && toRect && targetPhoto) {
        setClosingFlight({
          url: targetPhoto.url,
          from: fromRect,
          to: toRect,
        });
      }
    }

    prevModeRef.current = viewMode;
    prevIdxRef.current = currentIndex;
  }, [viewMode, currentIndex, openingOrigin, photos]);

  useEffect(() => {
    if (viewMode !== 'carousel') {
      setOpeningOrigin(null);
      setSlideAnim('none');
    }
  }, [viewMode]);

  useEffect(() => {
    if (loading) return;
    if (photos.length === 0 && currentIndex !== 0) {
      onStateChange(viewMode, 0, cameFromGrid);
    } else if (photos.length > 0 && currentIndex >= photos.length) {
      onStateChange(viewMode, photos.length - 1, cameFromGrid);
    }
  }, [loading, photos.length, currentIndex, viewMode, cameFromGrid, onStateChange]);

  const captureCurrentStageRect = (): OriginRect | null => {
    const el = stageElRef.current;
    if (!el) return null;
    const r = el.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) return null;
    return { left: r.left, top: r.top, width: r.width, height: r.height, isCircle: false };
  };

  const openFromTile = (idx: number, originRect: OriginRect | null) => {
    setSlideAnim('none');
    setClosingFlight(null);
    setOpeningOrigin(originRect ? { ...originRect, isCircle: false } : null);
    onStateChange('carousel', idx, true);
  };

  const closeToGrid = () => {
    const fromRect = captureCurrentStageRect();
    if (fromRect) {
      (window as any).__albumLastStageRect = fromRect;
    }
    closingToGridRef.current = true;
    onStateChange('grid', 0, false);
  };

  const startHeroClosingAndBack = () => {
    const curPhotos = photosRef.current;
    const curIdx = currentIndexRef.current;
    const photo = curPhotos[curIdx];
    const fromRect = captureCurrentStageRect();
    const toRect = measureHeroOrigin(curIdx);

    if (photo && fromRect && toRect) {
      setClosingFlight({
        url: photo.url,
        from: fromRect,
        to: toRect,
      });
      window.setTimeout(() => {
        bypassPopInterceptRef.current = true;
        window.history.back();
      }, 235);
      return true;
    }
    return false;
  };

  const closeWithAnimation = () => {
    if (closingFlightRef.current) return;

    if (viewMode === 'carousel') {
      if (cameFromGrid) {
        closeToGrid();
        return;
      }

      if (startHeroClosingAndBack()) {
        return;
      }
    }

    bypassPopInterceptRef.current = true;
    window.history.back();
  };

  useEffect(() => {
    const onPop = (e: PopStateEvent) => {
      if (bypassPopInterceptRef.current) {
        bypassPopInterceptRef.current = false;
        return;
      }

      if (reorderingRef.current) return;
      if (viewModeRef.current !== 'carousel') return;

      if (cameFromGridRef.current) {
        const fromRect = captureCurrentStageRect();
        if (fromRect) {
          (window as any).__albumLastStageRect = fromRect;
        }
        closingToGridRef.current = true;
        return;
      }

      if (closingFlightRef.current) {
        e.stopImmediatePropagation();
        window.history.pushState({ __inApp: true }, '', window.location.href);
        return;
      }

      const curPhotos = photosRef.current;
      const curIdx = currentIndexRef.current;
      const photo = curPhotos[curIdx];
      const fromRect = captureCurrentStageRect();
      const toRect = measureHeroOrigin(curIdx);

      if (photo && fromRect && toRect) {
        e.stopImmediatePropagation();
        window.history.pushState({ __inApp: true }, '', window.location.href);
        setClosingFlight({
          url: photo.url,
          from: fromRect,
          to: toRect,
        });
        window.setTimeout(() => {
          bypassPopInterceptRef.current = true;
          window.history.back();
        }, 235);
      }
    };

    window.addEventListener('popstate', onPop, true);
    return () => window.removeEventListener('popstate', onPop, true);
  }, []);

  const makeFirst = async () => {
    if (!isOwner || savingOrder || photos.length <= 1 || currentIndex === 0) return;
    if (!confirm('Сделать это фото первым?')) return;

    const next = [...photos];
    const [picked] = next.splice(currentIndex, 1);
    next.unshift(picked);
    const ok = await onSaveOrder(next);
    if (ok) {
      setOpeningOrigin(null);
      setSlideAnim('prev');
      onStateChange('carousel', 0, cameFromGrid);
    }
  };

  const deleteAll = async () => {
    if (deletingAll || photos.length === 0) return;
    if (!confirm('Удалить все фото?')) return;

    setDeletingAll(true);
    for (const item of [...photos]) {
      await onDelete(item, true);
    }
    setDeletingAll(false);
  };

  const goPrev = () => {
    if (photos.length <= 1) return;
    setOpeningOrigin(null);
    setSlideAnim('prev');
    onStateChange('carousel', currentIndex === 0 ? photos.length - 1 : currentIndex - 1, cameFromGrid);
  };

  const goNext = () => {
    if (photos.length <= 1) return;
    setOpeningOrigin(null);
    setSlideAnim('next');
    onStateChange('carousel', currentIndex === photos.length - 1 ? 0 : currentIndex + 1, cameFromGrid);
  };

  const goFirst = () => {
    setOpeningOrigin(null);
    setSlideAnim('prev');
    onStateChange('carousel', 0, cameFromGrid);
  };

  return {
    deletingAll,
    slideAnim,
    openingOrigin,
    closingFlight,
    clearClosingFlight: () => setClosingFlight(null),
    setStageRef,
    openFromTile,
    closeToGrid,
    closeWithAnimation,
    makeFirst,
    deleteAll,
    goPrev,
    goNext,
    goFirst,
  };
}
