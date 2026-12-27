import React, { useEffect, useLayoutEffect, useRef } from 'react';
import { type UserPhoto } from './Types';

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
  const touchStartY = useRef<number>(0);
  const lastTouchX = useRef<number>(0);
  const lastTouchY = useRef<number>(0);
  const movedRef = useRef<boolean>(false);
  const suppressClickRef = useRef<boolean>(false);
  const dragOffsetRef = useRef<number>(0);
  const swipeDirRef = useRef<'next' | 'prev' | null>(null);
  const busyRef = useRef(false);
  const busyTimerRef = useRef<number | null>(null);

  const prevIndexRef = useRef(currentIndex);
  const prevPhotoIdRef = useRef(photos[currentIndex]?.id || '');

  useEffect(() => {
    return () => {
      if (busyTimerRef.current) window.clearTimeout(busyTimerRef.current);
    };
  }, []);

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

    if (prevIdx === currentIndex && prevId === curId) return;

    const width = stageRef.current?.clientWidth || 340;
    const step = width + 16;

    if (swipeDirRef.current) {
      const dir = swipeDirRef.current;
      const startX = dir === 'next' ? step + dragOffsetRef.current : -step + dragOffsetRef.current;
      swipeDirRef.current = null;
      dragOffsetRef.current = 0;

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
    if (busyRef.current) return;
    const t = e.touches[0];
    touchStartX.current = t.clientX;
    touchStartY.current = t.clientY;
    lastTouchX.current = t.clientX;
    lastTouchY.current = t.clientY;
    movedRef.current = false;
    dragOffsetRef.current = 0;

    const track = trackRef.current;
    if (track) track.style.transition = 'none';
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const t = e.touches[0];
    lastTouchX.current = t.clientX;
    lastTouchY.current = t.clientY;
    const diffX = t.clientX - touchStartX.current;
    const diffY = t.clientY - touchStartY.current;

    if (Math.hypot(diffX, diffY) > 8) {
      movedRef.current = true;
    }

    if (total <= 1) return;
    dragOffsetRef.current = diffX;

    const track = trackRef.current;
    if (track) track.style.transform = `translate3d(${diffX}px, 0, 0)`;
  };

  const handleTouchEnd = () => {
    if (touchStartX.current === null) return;
    const diffX = lastTouchX.current - touchStartX.current;
    const diffY = lastTouchY.current - touchStartY.current;
    const wasTap = !movedRef.current && Math.hypot(diffX, diffY) <= 8;
    touchStartX.current = null;

    if (wasTap) {
      suppressClickRef.current = true;
      window.setTimeout(() => {
        suppressClickRef.current = false;
      }, 350);
      window.history.back();
      return;
    }

    const track = trackRef.current;
    const width = stageRef.current?.clientWidth || 340;
    const threshold = Math.min(55, width * 0.16);

    if (Math.abs(diffX) > threshold && total > 1) {
      busyRef.current = true;
      const goNextSlide = diffX < 0;
      swipeDirRef.current = goNextSlide ? 'next' : 'prev';
      dragOffsetRef.current = diffX;

      if (goNextSlide) onNext();
      else onPrev();
    } else if (track) {
      dragOffsetRef.current = 0;
      track.style.transition = 'transform 320ms cubic-bezier(0.22, 1, 0.36, 1)';
      track.style.transform = 'translate3d(0px, 0, 0)';
    }
  };

  const handleStageClick = () => {
    if (suppressClickRef.current || busyRef.current) return;
    window.history.back();
  };

  return (
    <div
      ref={stageRef}
      className="album-carousel-stage"
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={handleTouchEnd}
      onClick={handleStageClick}
    >
      <div ref={trackRef} className="album-carousel-track">
        {prevPhoto && (
          <div key={prevPhoto.id} className="album-slide-pane slot-prev">
            <img src={prevPhoto.url} alt="" decoding="async" className="album-carousel-img" draggable={false} />
          </div>
        )}

        <div key={currentPhoto.id} className="album-slide-pane slot-cur">
          <img
            src={currentPhoto.url}
            alt=""
            decoding="async"
            className="album-carousel-img"
            draggable={false}
          />
        </div>

        {nextPhoto && (
          <div key={nextPhoto.id} className="album-slide-pane slot-next">
            <img src={nextPhoto.url} alt="" decoding="async" className="album-carousel-img" draggable={false} />
          </div>
        )}
      </div>
    </div>
  );
}
