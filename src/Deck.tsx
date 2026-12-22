import React, { useEffect, useRef, useState } from 'react';
import { type UserPhoto } from './ProfileHook';

export interface OriginRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

interface Props {
  photos: UserPhoto[];
  currentIndex: number;
  originRect: OriginRect | null;
  closingRect: OriginRect | null;
  navSignal: { dir: 'prev' | 'next'; seq: number } | null;
  onPrev: () => void;
  onNext: () => void;
}

export default function Deck({
  photos,
  currentIndex,
  originRect,
  closingRect,
  navSignal,
  onPrev,
  onNext,
}: Props) {
  const stageRef = useRef<HTMLDivElement>(null);
  const [dragX, setDragX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [animOffset, setAnimOffset] = useState(0);
  const [animating, setAnimating] = useState(false);

  const startXRef = useRef<number | null>(null);
  const lastSeqRef = useRef<number>(0);

  const count = photos.length;
  const activePhoto = photos[currentIndex] || null;
  const prevPhoto = count > 1 ? photos[(currentIndex - 1 + count) % count] : null;
  const nextPhoto = count > 1 ? photos[(currentIndex + 1) % count] : null;

  // Вылет из плитки при открытии
  useEffect(() => {
    const el = stageRef.current;
    if (!el || !originRect) return;

    const target = el.getBoundingClientRect();
    if (!target.width || !target.height) return;

    const originCx = originRect.left + originRect.width / 2;
    const originCy = originRect.top + originRect.height / 2;
    const targetCx = target.left + target.width / 2;
    const targetCy = target.top + target.height / 2;

    const dx = originCx - targetCx;
    const dy = originCy - targetCy;
    const scale = Math.max(0.15, Math.min(originRect.width / target.width, 0.9));

    el.style.transition = 'none';
    el.style.opacity = '0.35';
    el.style.transform = `translate3d(${dx}px, ${dy}px, 0) scale(${scale})`;

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        if (!stageRef.current) return;
        stageRef.current.style.transition =
          'transform 260ms cubic-bezier(0.22, 1, 0.36, 1), opacity 220ms ease';
        stageRef.current.style.opacity = '1';
        stageRef.current.style.transform = 'translate3d(0, 0, 0) scale(1)';
      });
    });
  }, [originRect]);

  // Обратный полёт в плитку при закрытии карусели в сетку
  useEffect(() => {
    const el = stageRef.current;
    if (!el || !closingRect) return;

    const current = el.getBoundingClientRect();
    if (!current.width || !current.height) return;

    const targetCx = closingRect.left + closingRect.width / 2;
    const targetCy = closingRect.top + closingRect.height / 2;
    const currentCx = current.left + current.width / 2;
    const currentCy = current.top + current.height / 2;

    const dx = targetCx - currentCx;
    const dy = targetCy - currentCy;
    const scale = Math.max(0.15, Math.min(closingRect.width / current.width, 0.9));

    el.style.transition =
      'transform 220ms cubic-bezier(0.32, 0, 0.67, 0), opacity 200ms ease';
    el.style.opacity = '0';
    el.style.transform = `translate3d(${dx}px, ${dy}px, 0) scale(${scale})`;
  }, [closingRect]);

  // Перелистывание при нажатии кнопок
  useEffect(() => {
    if (!navSignal || navSignal.seq === lastSeqRef.current) return;
    lastSeqRef.current = navSignal.seq;

    const width = stageRef.current?.clientWidth || 360;
    setAnimating(false);
    setDragX(0);
    setAnimOffset(navSignal.dir === 'next' ? width : -width);

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setAnimating(true);
        setAnimOffset(0);
      });
    });
  }, [navSignal]);

  const handleTouchStart = (e: React.TouchEvent) => {
    if (count <= 1 || animating || closingRect) return;
    startXRef.current = e.touches[0].clientX;
    setIsDragging(true);
    setAnimating(false);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (startXRef.current === null || !isDragging) return;
    setDragX(e.touches[0].clientX - startXRef.current);
  };

  const handleTouchEnd = () => {
    if (startXRef.current === null) return;
    startXRef.current = null;
    setIsDragging(false);

    const width = stageRef.current?.clientWidth || 360;
    const threshold = Math.min(75, width * 0.2);

    if (dragX <= -threshold && count > 1) {
      setAnimating(true);
      setDragX(-width);
      window.setTimeout(() => {
        setAnimating(false);
        setDragX(0);
        onNext();
      }, 210);
    } else if (dragX >= threshold && count > 1) {
      setAnimating(true);
      setDragX(width);
      window.setTimeout(() => {
        setAnimating(false);
        setDragX(0);
        onPrev();
      }, 210);
    } else {
      setAnimating(true);
      setDragX(0);
      window.setTimeout(() => setAnimating(false), 210);
    }
  };

  if (!activePhoto) return null;

  const trackShift = isDragging ? dragX : animOffset !== 0 ? animOffset : dragX;

  return (
    <div
      ref={stageRef}
      className="album-carousel-stage"
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={handleTouchEnd}
    >
      <div
        className={`album-carousel-track ${animating ? 'is-animating' : ''}`}
        style={{ transform: `translate3d(${trackShift}px, 0, 0)` }}
      >
        {count > 1 && prevPhoto && (
          <div className="album-carousel-slide is-prev">
            <img src={prevPhoto.url} alt="" className="album-carousel-img" draggable={false} />
          </div>
        )}

        <div className="album-carousel-slide is-current">
          <img src={activePhoto.url} alt="" className="album-carousel-img" draggable={false} />
        </div>

        {count > 1 && nextPhoto && (
          <div className="album-carousel-slide is-next">
            <img src={nextPhoto.url} alt="" className="album-carousel-img" draggable={false} />
          </div>
        )}
      </div>
    </div>
  );
}
