import React, { useRef } from 'react';
import { type UserPhoto } from './ProfileHook';

interface Props {
  photo: UserPhoto;
  currentIndex: number;
  opening: boolean;
  slideAnim: 'none' | 'next' | 'prev';
  onPrev: () => void;
  onNext: () => void;
}

export default function Deck({
  photo,
  currentIndex,
  opening,
  slideAnim,
  onPrev,
  onNext,
}: Props) {
  const touchStartX = useRef<number | null>(null);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const diff = touchStartX.current - e.changedTouches[0].clientX;
    touchStartX.current = null;
    if (Math.abs(diff) > 40) {
      if (diff > 0) onNext();
      else onPrev();
    }
  };

  return (
    <div
      className={`album-carousel-stage ${opening ? 'is-opening' : ''}`}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <img
        key={`${photo.id}-${currentIndex}`}
        src={photo.url}
        alt=""
        className={`album-carousel-img ${slideAnim !== 'none' ? `anim-${slideAnim}` : ''}`}
      />
    </div>
  );
}
