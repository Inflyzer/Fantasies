import React, { useLayoutEffect, useRef } from 'react';
import { type UserPhoto } from './ProfileHook';
import { type OriginRect } from './Flow';

interface Props {
  photos: UserPhoto[];
  currentIndex: number;
  openingOrigin: OriginRect | null;
  hiddenForClose: boolean;
  slideAnim: 'none' | 'next' | 'prev';
  onStageRef: (el: HTMLDivElement | null) => void;
  onPrev: () => void;
  onNext: () => void;
}

export default function Deck({
  photos,
  currentIndex,
  openingOrigin,
  hiddenForClose,
  slideAnim,
  onStageRef,
  onPrev,
  onNext,
}: Props) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement>(null);

  const touchStartX = useRef<number | null>(null);
  const lastTouchX = useRef<number>(0);
  const swipeDoneRef = useRef(false);
  const busyRef = useRef(false);
  const openedAnimatedRef = useRef(false);

  const prevIndexRef = useRef(currentIndex);
  const prevPhotoIdRef = useRef(photos[currentIndex]?.id || '');

  const total = photos.length;
  const currentPhoto = photos[currentIndex] || null;
  const prevPhoto = total > 1 ? photos[(currentIndex - 1 + total) % total] : null;
  const nextPhoto = total > 1 ? photos[(currentIndex + 1) % total] : null;

  useLayoutEffect(() => {
    const stage = stageRef.current;
    if (!stage || !openingOrigin || openedAnimatedRef.current) return;
    openedAnimatedRef.current = true;

    const target = stage.getBoundingClientRect();
    if (target.width <= 0 || target.height <= 0) return;

    const dx =
      openingOrigin.left + openingOrigin.width / 2 - (target.left + target.width / 2);
    const dy =
      openingOrigin.top + openingOrigin.height / 2 - (target.top + target.height / 2);
    const sx = openingOrigin.width / target.width;
    const sy = openingOrigin.height / target.height;
    const startRadius = openingOrigin.isCircle
      ? `${Math.round(50 / Math.max(sx, 0.05))}% / ${Math.round(50 / Math.max(sy, 0.05))}%`
      : '24px';

    stage.style.transition = 'none';
    stage.style.transform = `translate3d(${dx}px, ${dy}px, 0) scale(${sx}, ${sy})`;
    stage.style.borderRadius = startRadius;
    stage.style.opacity = '0.6';

    void stage.offsetWidth;

    stage.style.transition =
      'transform 260ms cubic-bezier(0.22, 1, 0.36, 1), border-radius 260ms cubic-bezier(0.22, 1, 0.36, 1), opacity 200ms ease';
    stage.style.transform = 'translate3d(0px, 0px, 0) scale(1, 1)';
    stage.style.borderRadius = '18px';
    stage.style.opacity = '1';

    const timer = window.setTimeout(() => {
      if (stageRef.current) {
        stageRef.current.style.transition = '';
        stageRef.current.style.transform = '';
        stageRef.current.style.borderRadius = '';
        stageRef.current.style.opacity = '';
      }
    }, 280);

    return () => window.clearTimeout(timer);
  }, [openingOrigin]);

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

    if (swipeDoneRef.current) {
      swipeDoneRef.current = false;
      busyRef.current = false;
      track.style.transition = 'none';
      track.style.transform = 'translate3d(0px, 0, 0)';
      return;
    }

    const dir: 'next' | 'prev' =
      slideAnim !== 'none'
        ? slideAnim
        : currentIndex > prevIdx
        ? 'next'
        : 'prev';

    const width = stageRef.current?.clientWidth || 340;
    const startX = dir === 'next' ? width + 16 : -(width + 16);

    track.style.transition = 'none';
    track.style.transform = `translate3d(${startX}px, 0, 0)`;

    void track.offsetWidth;

    track.style.transition = 'transform 260ms cubic-bezier(0.22, 1, 0.36, 1)';
    track.style.transform = 'translate3d(0px, 0, 0)';
  }, [currentIndex, currentPhoto, slideAnim]);

  if (!currentPhoto) return null;

  const handleTouchStart = (e: React.TouchEvent) => {
    if (total <= 1 || busyRef.current || hiddenForClose) return;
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
      const targetX = goNextSlide ? -(width + 16) : width + 16;

      if (track) {
        track.style.transition = 'transform 210ms cubic-bezier(0.22, 1, 0.36, 1)';
        track.style.transform = `translate3d(${targetX}px, 0, 0)`;
      }

      window.setTimeout(() => {
        swipeDoneRef.current = true;
        if (goNextSlide) onNext();
        else onPrev();
      }, 215);
    } else if (track) {
      track.style.transition = 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)';
      track.style.transform = 'translate3d(0px, 0, 0)';
    }
  };

  return (
    <div
      ref={(el) => {
        stageRef.current = el;
        onStageRef(el);
      }}
      className="album-carousel-stage"
      style={hiddenForClose ? { opacity: 0, pointerEvents: 'none' } : undefined}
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
