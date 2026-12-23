import React, { useEffect, useRef, useState } from 'react';
import { type UserPhoto } from './ProfileHook';

interface Props {
  photos: UserPhoto[];
  currentIndex: number;
  opening: boolean;
  slideAnim: 'none' | 'next' | 'prev';
  onPrev: () => void;
  onNext: () => void;
}

interface SlideSnapshot {
  key: string;
  url: string;
  dir: 'next' | 'prev';
}

export default function Deck({
  photos,
  currentIndex,
  opening,
  slideAnim,
  onPrev,
  onNext,
}: Props) {
  const stageRef = useRef<HTMLDivElement>(null);
  const touchStartX = useRef<number | null>(null);
  const lastTouchX = useRef<number>(0);

  const [dragX, setDragX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [leaving, setLeaving] = useState<SlideSnapshot | null>(null);
  const [enteringDir, setEnteringDir] = useState<'none' | 'next' | 'prev'>('none');

  const currentPhoto = photos[currentIndex] || null;
  const prevRenderedRef = useRef<{ index: number; photo: UserPhoto | null }>({
    index: currentIndex,
    photo: currentPhoto,
  });

  useEffect(() => {
    const prev = prevRenderedRef.current;
    if (!currentPhoto) {
      prevRenderedRef.current = { index: currentIndex, photo: null };
      return;
    }

    if (prev.photo && (prev.index !== currentIndex || prev.photo.id !== currentPhoto.id)) {
      const dir: 'next' | 'prev' =
        slideAnim !== 'none'
          ? slideAnim
          : currentIndex > prev.index
          ? 'next'
          : 'prev';

      setLeaving({
        key: `${prev.photo.id}-${prev.index}-${Date.now()}`,
        url: prev.photo.url,
        dir,
      });
      setEnteringDir(dir);

      const timer = window.setTimeout(() => {
        setLeaving(null);
        setEnteringDir('none');
      }, 280);

      prevRenderedRef.current = { index: currentIndex, photo: currentPhoto };
      return () => window.clearTimeout(timer);
    }

    prevRenderedRef.current = { index: currentIndex, photo: currentPhoto };
  }, [currentIndex, currentPhoto, slideAnim]);

  if (!currentPhoto) return null;

  const total = photos.length;
  const prevPhoto = total > 1 ? photos[(currentIndex - 1 + total) % total] : null;
  const nextPhoto = total > 1 ? photos[(currentIndex + 1) % total] : null;

  const handleTouchStart = (e: React.TouchEvent) => {
    if (total <= 1) return;
    const x = e.touches[0].clientX;
    touchStartX.current = x;
    lastTouchX.current = x;
    setIsDragging(true);
    setLeaving(null);
    setEnteringDir('none');
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const x = e.touches[0].clientX;
    lastTouchX.current = x;
    setDragX(x - touchStartX.current);
  };

  const handleTouchEnd = () => {
    if (touchStartX.current === null) return;
    const diff = touchStartX.current - lastTouchX.current;
    touchStartX.current = null;
    setIsDragging(false);
    setDragX(0);

    const width = stageRef.current?.clientWidth || 320;
    const threshold = Math.min(60, width * 0.18);

    if (Math.abs(diff) > threshold) {
      if (diff > 0) onNext();
      else onPrev();
    }
  };

  return (
    <div
      ref={stageRef}
      className={`album-carousel-stage ${opening ? 'is-opening' : ''}`}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={handleTouchEnd}
    >
      {isDragging && prevPhoto && dragX > 0 && (
        <div
          className="album-slide-pane is-neighbor"
          style={{
            transform: `translate3d(calc(-100% - 14px + ${dragX}px), 0, 0)`,
          }}
        >
          <img src={prevPhoto.url} alt="" className="album-carousel-img" draggable={false} />
        </div>
      )}

      {isDragging && nextPhoto && dragX < 0 && (
        <div
          className="album-slide-pane is-neighbor"
          style={{
            transform: `translate3d(calc(100% + 14px + ${dragX}px), 0, 0)`,
          }}
        >
          <img src={nextPhoto.url} alt="" className="album-carousel-img" draggable={false} />
        </div>
      )}

      {!isDragging && leaving && (
        <div
          key={leaving.key}
          className={`album-slide-pane leave-${leaving.dir}`}
        >
          <img src={leaving.url} alt="" className="album-carousel-img" draggable={false} />
        </div>
      )}

      <div
        key={`${currentPhoto.id}-${currentIndex}`}
        className={`album-slide-pane ${
          isDragging
            ? 'is-dragging'
            : enteringDir !== 'none'
            ? `enter-${enteringDir}`
            : ''
        }`}
        style={
          isDragging
            ? { transform: `translate3d(${dragX}px, 0, 0)` }
            : dragX === 0 && enteringDir === 'none'
            ? { transition: 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)' }
            : undefined
        }
      >
        <img
          src={currentPhoto.url}
          alt=""
          className="album-carousel-img"
          draggable={false}
        />
      </div>
    </div>
  );
}
