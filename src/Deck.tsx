import React, { useLayoutEffect, useRef } from 'react';
import { type UserPhoto } from './ProfileHook';

interface Props {
  photos: UserPhoto[];
  currentIndex: number;
  slideAnim: 'none' | 'next' | 'prev';
  onPrev: () => void;
  onNext: () => void;
}

export default function Deck({
  photos,
  currentIndex,
  slideAnim,
  onPrev,
  onNext,
}: Props) {
  const stageRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);

  const touchStartX = useRef<number | null>(null);
  const lastTouchX = useRef<number>(0);
  const swipeDoneRef = useRef(false);
  const busyRef = useRef(false);
  const busyTimerRef = useRef<number | null>(null);

  const prevIndexRef = useRef(currentIndex);
  const prevPhotoIdRef = useRef(photos[currentIndex]?.id || '');

  const total = photos.length;
  const currentPhoto = photos[currentIndex] || null;
  const prevPhoto = total > 1 ? photos[(currentIndex - 1 + total) % total] : null;
  const nextPhoto = total > 1 ? photos[(currentIndex + 1) % total] : null;

  useLayoutEffect(() => {
    const prevIdx = prevIndexRef.current;
    const prevId = prevPhotoIdRef.current;
    const curId = currentPhoto?.id || '';

    prevIndexRef.current = currentIndex;
    prevPhotoIdRef.current = curId;

    const track = trackRef.current;
    if (!track || !currentPhoto) return;

    if (prevIdx === currentIndex && prevId === curId) {
      return;
    }

    const width = stageRef.current?.clientWidth || 340;
    const step = width + 16;

    if (swipeDoneRef.current) {
      const startX = swipeDoneRef.current === 'next' ? step : -step;
      swipeDoneRef.current = false;

      track.style.transition = 'none';
      track.style.transform = `translate3d(${startX}px, 0, 0)`;
      void track.offsetWidth;

      track.style.transition = 'transform 320ms cubic-bezier(0.22, 1, 0.36, 1)';
      track.style.transform = 'translate3d(0px, 0, 0)';

      if (busyTimerRef.current) window.clearTimeout(busyTimerRef.current);
      busyTimerRef.current = window.setTimeout(() => {
        busyRef.current = false;
      }, 325);
      return;
    }

    const dir: 'next' | 'prev' =
      slideAnim !== 'none'
        ? slideAnim
        : currentIndex > prevIdx
        ? 'next'
        : 'prev';

    const startX = dir === 'next' ? step : -step;

    track.style.transition = 'none';
    track.style.transform = `translate3d(${startX}px, 0, 0)`;

    void track.offsetWidth;

    track.style.transition = 'transform 360ms cubic-bezier(0.22, 1, 0.36, 1)';
    track.style.transform = 'translate3d(0px, 0, 0)';
  }, [currentIndex, currentPhoto, slideAnim]);

  if (!currentPhoto) return null;

  const handleTouchStart = (e: React.TouchEvent) => {
    if (total <= 1 || busyRef.current) return;
    const x = e.touches[0].clientX;
    touchStartX.current = x;
    lastTouchX.current = x;

    const track = trackRef.current;
    if (track) {
      track.style.transition = 'none';
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const x = e.touches[0].clientX;
    lastTouchX.current = x;
    const diff = x - touchStartX.current;

    const track = trackRef.current;
    if (track) {
      track.style.transform = `translate3d(${diff}px, 0, 0)`;
    }
  };

  const handleTouchEnd = () => {
    if (touchStartX.current === null) return;
    const diff = lastTouchX.current - touchStartX.current;
    touchStartX.current = null;

    const track = trackRef.current;
    const width = stageRef.current?.clientWidth || 340;
    const threshold = Math.min(55, width * 0.16);

    if (Math.abs(diff) > threshold && total > 1) {
      busyRef.current = true;
      const goNextSlide = diff < 0;
      swipeDoneRef.current = goNextSlide ? 'next' : 'prev';

      if (goNextSlide) onNext();
      else onPrev();
    } else if (track) {
      track.style.transition = 'transform 320ms cubic-bezier(0.22, 1, 0.36, 1)';
      track.style.transform = 'translate3d(0px, 0, 0)';
    }
  };

  return (
    <div
      ref={stageRef}
      className="album-carousel-stage"
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={handleTouchEnd}
    >
      <div ref={trackRef} className="album-carousel-track">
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
