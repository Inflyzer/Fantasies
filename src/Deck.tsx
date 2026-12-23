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

export default function Deck({
  photos,
  currentIndex,
  opening,
  slideAnim,
  onPrev,
  onNext,
}: Props) {
  const stageRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);

  const touchStartX = useRef<number | null>(null);
  const lastTouchX = useRef<number>(0);
  const swipeDoneRef = useRef(false);

  const [dragOffset, setDragOffset] = useState(0);
  const [dragging, setDragging] = useState(false);

  const prevIndexRef = useRef(currentIndex);
  const prevPhotoIdRef = useRef(photos[currentIndex]?.id || '');

  const total = photos.length;
  const currentPhoto = photos[currentIndex] || null;
  const prevPhoto = total > 1 ? photos[(currentIndex - 1 + total) % total] : null;
  const nextPhoto = total > 1 ? photos[(currentIndex + 1) % total] : null;

  useEffect(() => {
    const prevIdx = prevIndexRef.current;
    const prevId = prevPhotoIdRef.current;
    const curId = currentPhoto?.id || '';

    prevIndexRef.current = currentIndex;
    prevPhotoIdRef.current = curId;

    if (!currentPhoto || (prevIdx === currentIndex && prevId === curId)) return;

    if (swipeDoneRef.current) {
      swipeDoneRef.current = false;
      const track = trackRef.current;
      if (track) {
        track.style.transition = 'none';
        track.style.transform = 'translate3d(0px, 0, 0)';
      }
      setDragOffset(0);
      return;
    }

    const dir: 'next' | 'prev' =
      slideAnim !== 'none'
        ? slideAnim
        : currentIndex > prevIdx
        ? 'next'
        : 'prev';

    const track = trackRef.current;
    const width = stageRef.current?.clientWidth || 340;
    if (!track) return;

    const startX = dir === 'next' ? width + 16 : -(width + 16);
    track.style.transition = 'none';
    track.style.transform = `translate3d(${startX}px, 0, 0)`;

    void track.offsetWidth;

    track.style.transition = 'transform 260ms cubic-bezier(0.22, 1, 0.36, 1)';
    track.style.transform = 'translate3d(0px, 0, 0)';
  }, [currentIndex, currentPhoto, slideAnim]);

  if (!currentPhoto) return null;

  const handleTouchStart = (e: React.TouchEvent) => {
    if (total <= 1) return;
    const x = e.touches[0].clientX;
    touchStartX.current = x;
    lastTouchX.current = x;
    setDragging(true);
    setDragOffset(0);

    const track = trackRef.current;
    if (track) {
      track.style.transition = 'none';
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const x = e.touches[0].clientX;
    lastTouchX.current = x;
    setDragOffset(x - touchStartX.current);
  };

  const handleTouchEnd = () => {
    if (touchStartX.current === null) return;
    const diff = lastTouchX.current - touchStartX.current;
    touchStartX.current = null;
    setDragging(false);

    const track = trackRef.current;
    const width = stageRef.current?.clientWidth || 340;
    const threshold = Math.min(55, width * 0.16);

    if (Math.abs(diff) > threshold && total > 1) {
      const goNextSlide = diff < 0;
      const targetX = goNextSlide ? -(width + 16) : width + 16;

      if (track) {
        track.style.transition = 'transform 210ms cubic-bezier(0.22, 1, 0.36, 1)';
        track.style.transform = `translate3d(${targetX}px, 0, 0)`;
      }

      window.setTimeout(() => {
        swipeDoneRef.current = true;
        if (goNextSlide) onNext();
        else onPrev();
      }, 210);
    } else {
      setDragOffset(0);
      if (track) {
        track.style.transition = 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)';
        track.style.transform = 'translate3d(0px, 0, 0)';
      }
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
      <div
        ref={trackRef}
        className="album-carousel-track"
        style={
          dragging
            ? { transform: `translate3d(${dragOffset}px, 0, 0)`, transition: 'none' }
            : undefined
        }
      >
        {prevPhoto && (
          <div className="album-slide-pane slot-prev">
            <img src={prevPhoto.url} alt="" className="album-carousel-img" draggable={false} />
          </div>
        )}

        <div className="album-slide-pane slot-cur">
          <img
            src={currentPhoto.url}
            alt=""
            className="album-carousel-img"
            draggable={false}
          />
        </div>

        {nextPhoto && (
          <div className="album-slide-pane slot-next">
            <img src={nextPhoto.url} alt="" className="album-carousel-img" draggable={false} />
          </div>
        )}
      </div>
    </div>
  );
}
