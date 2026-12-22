import { useEffect, useState } from 'react';
import { type UserPhoto } from './ProfileHook';

interface UseAlbumFlowParams {
  isOwner: boolean;
  photos: UserPhoto[];
  viewMode: 'grid' | 'carousel';
  currentIndex: number;
  cameFromGrid: boolean;
  loading: boolean;
  savingOrder: boolean;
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
  onDelete,
  onSaveOrder,
  onStateChange,
}: UseAlbumFlowParams) {
  const [deletingAll, setDeletingAll] = useState(false);
  const [slideAnim, setSlideAnim] = useState<'none' | 'next' | 'prev'>('none');
  const [carouselOpening, setCarouselOpening] = useState(false);

  useEffect(() => {
    if (viewMode !== 'carousel') {
      setCarouselOpening(false);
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

  const openFromTile = (idx: number) => {
    setSlideAnim('none');
    setCarouselOpening(true);
    onStateChange('carousel', idx, true);
  };

  const closeToGrid = () => {
    onStateChange('grid', 0, false);
  };

  const makeFirst = async () => {
    if (!isOwner || savingOrder || photos.length <= 1 || currentIndex === 0) return;
    if (!confirm('Сделать это фото первым?')) return;

    const next = [...photos];
    const [picked] = next.splice(currentIndex, 1);
    next.unshift(picked);
    const ok = await onSaveOrder(next);
    if (ok) {
      setCarouselOpening(false);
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
    setCarouselOpening(false);
    setSlideAnim('prev');
    onStateChange('carousel', currentIndex === 0 ? photos.length - 1 : currentIndex - 1, cameFromGrid);
  };

  const goNext = () => {
    if (photos.length <= 1) return;
    setCarouselOpening(false);
    setSlideAnim('next');
    onStateChange('carousel', currentIndex === photos.length - 1 ? 0 : currentIndex + 1, cameFromGrid);
  };

  const goFirst = () => {
    setCarouselOpening(false);
    setSlideAnim('prev');
    onStateChange('carousel', 0, cameFromGrid);
  };

  return {
    deletingAll,
    slideAnim,
    carouselOpening,
    openFromTile,
    closeToGrid,
    makeFirst,
    deleteAll,
    goPrev,
    goNext,
    goFirst,
  };
}
