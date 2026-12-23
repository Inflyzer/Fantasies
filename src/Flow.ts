import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { type UserPhoto } from './ProfileHook';
import {
  measureHeroCircle,
  measureGridTile,
  type HeroRect,
  type ClosingFlight,
} from './Flight';

export type { HeroRect as OriginRect, ClosingFlight };

interface UseAlbumFlowParams {
  isOwner: boolean;
  photos: UserPhoto[];
  viewMode: 'grid' | 'carousel';
  currentIndex: number;
  cameFromGrid: boolean;
  loading: boolean;
  savingOrder: boolean;
  externalClosingFlight?: ClosingFlight | null;
  onClearExternalClosing?: () => void;
  onDelete: (photo: UserPhoto, silent?: boolean) => Promise<void> | void;
  onSaveOrder: (ordered: UserPhoto[]) => Promise<boolean>;
  onStateChange: (mode: 'grid' | 'carousel' | null, idx: number, fromGrid: boolean) => void;
}

export function useAlbumFlow({
  isOwner,
  photos,
  viewMode,
  currentIndex,
  cameFromGrid,
  loading,
  savingOrder,
  externalClosingFlight = null,
  onClearExternalClosing,
  onDelete,
  onSaveOrder,
  onStateChange,
}: UseAlbumFlowParams) {
  const [deletingAll, setDeletingAll] = useState(false);
  const [slideAnim, setSlideAnim] = useState<'none' | 'next' | 'prev'>('none');
  const [openingOrigin, setOpeningOrigin] = useState<HeroRect | null>(null);
  const [localClosingFlight, setLocalClosingFlight] = useState<ClosingFlight | null>(null);

  const stageElRef = useRef<HTMLDivElement | null>(null);
  const prevModeRef = useRef<'grid' | 'carousel'>(viewMode);

  const setStageRef = (el: HTMLDivElement | null) => {
    stageElRef.current = el;
  };

  useLayoutEffect(() => {
    if (viewMode === 'carousel' && openingOrigin === null && prevModeRef.current !== 'carousel') {
      const origin = measureHeroCircle(currentIndex);
      if (origin) {
        setOpeningOrigin(origin);
      }
    }

    if (viewMode === 'grid') {
      const gridReturn = (window as any).__albumGridReturn as
        | { url: string; from: HeroRect; index: number }
        | undefined;
      if (gridReturn) {
        delete (window as any).__albumGridReturn;
        const targetPhoto = photos[gridReturn.index];
        const toRect = measureGridTile(targetPhoto?.id);
        if (toRect) {
          setLocalClosingFlight({
            url: gridReturn.url,
            from: gridReturn.from,
            to: toRect,
          });
        }
      }
    }

    prevModeRef.current = viewMode;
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

  const captureCurrentStageRect = (): HeroRect | null => {
    const el = stageElRef.current;
    if (!el) return null;
    const r = el.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) return null;
    return { left: r.left, top: r.top, width: r.width, height: r.height, isCircle: false };
  };

  const openFromTile = (idx: number, originRect: HeroRect | null) => {
    setSlideAnim('none');
    setLocalClosingFlight(null);
    setOpeningOrigin(originRect ? { ...originRect, isCircle: false } : null);
    onStateChange('carousel', idx, true);
  };

  const closeToGrid = () => {
    const fromRect = captureCurrentStageRect();
    const photo = photos[currentIndex];
    if (fromRect && photo) {
      (window as any).__albumGridReturn = {
        url: photo.url,
        from: fromRect,
        index: currentIndex,
      };
    }
    onStateChange('grid', 0, false);
  };

  const closeWithAnimation = () => {
    window.history.back();
  };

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

  const activeClosingFlight = externalClosingFlight || localClosingFlight;

  const clearClosingFlight = () => {
    setLocalClosingFlight(null);
    onClearExternalClosing?.();
  };

  return {
    deletingAll,
    slideAnim,
    openingOrigin,
    closingFlight: activeClosingFlight,
    clearClosingFlight,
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
