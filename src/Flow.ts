import React, { useEffect, useRef, useState } from 'react';
import { type UserPhoto } from './ProfileHook';
import { type OriginRect } from './Deck';

interface UseAlbumFlowParams {
  isOwner: boolean;
  photos: UserPhoto[];
  viewMode: 'grid' | 'carousel';
  currentIndex: number;
  cameFromGrid: boolean;
  loading: boolean;
  savingOrder: boolean;
  overlayRef: React.RefObject<HTMLDivElement | null>;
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
  overlayRef,
  onDelete,
  onSaveOrder,
  onStateChange,
}: UseAlbumFlowParams) {
  const [deletingAll, setDeletingAll] = useState(false);
  const [originRect, setOriginRect] = useState<OriginRect | null>(null);
  const [closingRect, setClosingRect] = useState<OriginRect | null>(null);
  const [navSignal, setNavSignal] = useState<{ dir: 'prev' | 'next'; seq: number } | null>(null);
  const seqRef = useRef(0);

  useEffect(() => {
    if (viewMode !== 'carousel') {
      setOriginRect(null);
      setClosingRect(null);
      setNavSignal(null);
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

  const triggerNav = (dir: 'prev' | 'next') => {
    seqRef.current += 1;
    setOriginRect(null);
    setNavSignal({ dir, seq: seqRef.current });
  };

  const openFromTile = (idx: number, rect: OriginRect | null) => {
    setClosingRect(null);
    setNavSignal(null);
    setOriginRect(rect);
    onStateChange('carousel', idx, true);
  };

  const closeToGrid = () => {
    if (closingRect) return;
    const container = overlayRef.current?.querySelector('.album-inner');
    const cRect = container?.getBoundingClientRect();

    if (cRect) {
      const pad = 10;
      const gap = 6;
      const colW = (cRect.width - pad * 2 - gap * 2) / 3;
      const row = Math.floor(currentIndex / 3);
      const col = currentIndex % 3;
      const left = cRect.left + pad + col * (colW + gap);
      const top = cRect.top + 54 + row * (colW + gap);

      setOriginRect(null);
      setClosingRect({ left, top, width: colW, height: colW });
      window.setTimeout(() => {
        setClosingRect(null);
        onStateChange('grid', 0, false);
      }, 210);
    } else {
      onStateChange('grid', 0, false);
    }
  };

  const makeFirst = async () => {
    if (!isOwner || savingOrder || photos.length <= 1 || currentIndex === 0) return;
    if (!confirm('Сделать это фото первым?')) return;

    const next = [...photos];
    const [picked] = next.splice(currentIndex, 1);
    next.unshift(picked);
    const ok = await onSaveOrder(next);
    if (ok) {
      triggerNav('prev');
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
    onStateChange('carousel', currentIndex === 0 ? photos.length - 1 : currentIndex - 1, cameFromGrid);
  };

  const goNext = () => {
    if (photos.length <= 1) return;
    onStateChange('carousel', currentIndex === photos.length - 1 ? 0 : currentIndex + 1, cameFromGrid);
  };

  return {
    deletingAll,
    originRect,
    closingRect,
    navSignal,
    triggerNav,
    openFromTile,
    closeToGrid,
    makeFirst,
    deleteAll,
    goPrev,
    goNext,
  };
}
