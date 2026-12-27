import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { type AvatarCropData, type UserPhoto } from './Types';
import { useHistoryGuard } from './History';

interface Props {
  photo: UserPhoto;
  initialCrop?: AvatarCropData | null;
  saving?: boolean;
  onCancel: () => void;
  onConfirm: (crop: AvatarCropData) => void;
}

export default function AvatarCrop({ photo, initialCrop, saving = false, onCancel, onConfirm }: Props) {
  const frameRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);

  const [imgLoaded, setImgLoaded] = useState(false);
  const [naturalSize, setNaturalSize] = useState<{ w: number; h: number }>({ w: 0, h: 0 });
  const [frameSize, setFrameSize] = useState<number>(0);

  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  const appliedInitialRef = useRef(false);
  const scaleRef = useRef(1);
  const offsetRef = useRef({ x: 0, y: 0 });
  const minScaleRef = useRef(1);
  const maxScaleRef = useRef(4);
  const naturalRef = useRef({ w: 0, h: 0 });
  const frameSizeRef = useRef(0);

  scaleRef.current = scale;
  offsetRef.current = offset;
  naturalRef.current = naturalSize;
  frameSizeRef.current = frameSize;

  useHistoryGuard(true, '__avatarCrop', () => {
    if (saving) return false;
    onCancel();
    return true;
  });

  useEffect(() => {
    setImgLoaded(false);
    appliedInitialRef.current = false;
  }, [photo.id]);

  useLayoutEffect(() => {
    const updateFrame = () => {
      const el = frameRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (rect.width > 0) setFrameSize(rect.width);
    };
    updateFrame();
    window.addEventListener('resize', updateFrame);
    return () => window.removeEventListener('resize', updateFrame);
  }, []);

  const getMinScale = (nw: number, nh: number, fs: number) => {
    if (!nw || !nh || !fs) return 1;
    return Math.max(fs / nw, fs / nh);
  };

  const clampOffset = (x: number, y: number, sc: number, nw: number, nh: number, fs: number) => {
    if (!nw || !nh || !fs) return { x: 0, y: 0 };
    const maxX = Math.max(0, (nw * sc - fs) / 2);
    const maxY = Math.max(0, (nh * sc - fs) / 2);
    return {
      x: Math.min(maxX, Math.max(-maxX, x)),
      y: Math.min(maxY, Math.max(-maxY, y)),
    };
  };

  useLayoutEffect(() => {
    if (!imgLoaded || !naturalSize.w || !naturalSize.h || !frameSize) return;
    const minS = getMinScale(naturalSize.w, naturalSize.h, frameSize);
    minScaleRef.current = minS;
    maxScaleRef.current = minS * 4.5;

    if (!appliedInitialRef.current) {
      appliedInitialRef.current = true;
      if (initialCrop && initialCrop.z >= 1) {
        const nextS = Math.min(maxScaleRef.current, Math.max(minS, minS * initialCrop.z));
        const rawX = -initialCrop.x * naturalSize.w * nextS;
        const rawY = -initialCrop.y * naturalSize.h * nextS;
        const clamped = clampOffset(rawX, rawY, nextS, naturalSize.w, naturalSize.h, frameSize);
        setScale(nextS);
        setOffset(clamped);
        return;
      }
      setScale(minS);
      setOffset({ x: 0, y: 0 });
      return;
    }

    setScale((prev) => {
      const nextS = Math.min(maxScaleRef.current, Math.max(minS, prev));
      setOffset((o) => clampOffset(o.x, o.y, nextS, naturalSize.w, naturalSize.h, frameSize));
      return nextS;
    });
  }, [imgLoaded, naturalSize.w, naturalSize.h, frameSize, initialCrop]);

  const dragRef = useRef<{
    mode: 'none' | 'pan' | 'pinch';
    startX: number;
    startY: number;
    startOffX: number;
    startOffY: number;
    startDist: number;
    startScale: number;
    midX: number;
    midY: number;
  }>({
    mode: 'none',
    startX: 0,
    startY: 0,
    startOffX: 0,
    startOffY: 0,
    startDist: 0,
    startScale: 1,
    midX: 0,
    midY: 0,
  });

  const handleTouchStart = (e: React.TouchEvent) => {
    if (saving || !imgLoaded) return;
    if (e.touches.length === 1) {
      const t = e.touches[0];
      dragRef.current = {
        ...dragRef.current,
        mode: 'pan',
        startX: t.clientX,
        startY: t.clientY,
        startOffX: offsetRef.current.x,
        startOffY: offsetRef.current.y,
      };
    } else if (e.touches.length >= 2) {
      const t1 = e.touches[0];
      const t2 = e.touches[1];
      const dist = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY) || 1;
      const rect = frameRef.current?.getBoundingClientRect();
      const cx = rect ? rect.left + rect.width / 2 : window.innerWidth / 2;
      const cy = rect ? rect.top + rect.height / 2 : window.innerHeight / 2;
      dragRef.current = {
        ...dragRef.current,
        mode: 'pinch',
        startDist: dist,
        startScale: scaleRef.current,
        startOffX: offsetRef.current.x,
        startOffY: offsetRef.current.y,
        midX: (t1.clientX + t2.clientX) / 2 - cx,
        midY: (t1.clientY + t2.clientY) / 2 - cy,
      };
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (saving || !imgLoaded) return;
    const d = dragRef.current;
    const { w, h } = naturalRef.current;
    const fs = frameSizeRef.current;

    if (d.mode === 'pan' && e.touches.length === 1) {
      const t = e.touches[0];
      const nx = d.startOffX + (t.clientX - d.startX);
      const ny = d.startOffY + (t.clientY - d.startY);
      setOffset(clampOffset(nx, ny, scaleRef.current, w, h, fs));
    } else if (d.mode === 'pinch' && e.touches.length >= 2) {
      const t1 = e.touches[0];
      const t2 = e.touches[1];
      const dist = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY) || 1;
      const ratio = dist / d.startDist;
      const nextScale = Math.min(maxScaleRef.current, Math.max(minScaleRef.current, d.startScale * ratio));
      const actualRatio = nextScale / d.startScale;

      const rect = frameRef.current?.getBoundingClientRect();
      const cx = rect ? rect.left + rect.width / 2 : window.innerWidth / 2;
      const cy = rect ? rect.top + rect.height / 2 : window.innerHeight / 2;
      const curMidX = (t1.clientX + t2.clientX) / 2 - cx;
      const curMidY = (t1.clientY + t2.clientY) / 2 - cy;

      const nx = curMidX - (d.midX - d.startOffX) * actualRatio;
      const ny = curMidY - (d.midY - d.startOffY) * actualRatio;

      setScale(nextScale);
      setOffset(clampOffset(nx, ny, nextScale, w, h, fs));
    }
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (e.touches.length === 0) {
      dragRef.current.mode = 'none';
    } else if (e.touches.length === 1) {
      const t = e.touches[0];
      dragRef.current = {
        ...dragRef.current,
        mode: 'pan',
        startX: t.clientX,
        startY: t.clientY,
        startOffX: offsetRef.current.x,
        startOffY: offsetRef.current.y,
      };
    }
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.button !== 0 || saving || !imgLoaded) return;
    e.preventDefault();
    dragRef.current = {
      ...dragRef.current,
      mode: 'pan',
      startX: e.clientX,
      startY: e.clientY,
      startOffX: offsetRef.current.x,
      startOffY: offsetRef.current.y,
    };

    const onMove = (ev: MouseEvent) => {
      if (dragRef.current.mode !== 'pan') return;
      const nx = dragRef.current.startOffX + (ev.clientX - dragRef.current.startX);
      const ny = dragRef.current.startOffY + (ev.clientY - dragRef.current.startY);
      setOffset(
        clampOffset(nx, ny, scaleRef.current, naturalRef.current.w, naturalRef.current.h, frameSizeRef.current)
      );
    };

    const onUp = () => {
      dragRef.current.mode = 'none';
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };

    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  const handleWheel = (e: React.WheelEvent) => {
    if (saving || !imgLoaded) return;
    const factor = e.deltaY < 0 ? 1.1 : 0.9;
    const nextScale = Math.min(maxScaleRef.current, Math.max(minScaleRef.current, scaleRef.current * factor));
    setScale(nextScale);
    setOffset((o) =>
      clampOffset(o.x, o.y, nextScale, naturalRef.current.w, naturalRef.current.h, frameSizeRef.current)
    );
  };

  const handleSave = () => {
    if (saving || !imgLoaded || !naturalSize.w || !naturalSize.h || !frameSize) return;
    const minS = minScaleRef.current || 1;
    const z = Math.max(1, Number((scale / minS).toFixed(4)));
    const x = Number((-offset.x / (naturalSize.w * scale)).toFixed(4));
    const y = Number((-offset.y / (naturalSize.h * scale)).toFixed(4));
    onConfirm({ x, y, z });
  };

  return (
    <div className="avatar-crop-backdrop">
      <div className="avatar-crop-top">
        <button
          type="button"
          className="btn-ghost avatar-crop-cancel"
          disabled={saving}
          onClick={onCancel}
        >
          Отмена
        </button>

        <div className="avatar-crop-title">Область аватарки</div>

        <button
          type="button"
          className="btn-pink avatar-crop-save"
          disabled={saving || !imgLoaded}
          onClick={handleSave}
        >
          {saving ? '...' : 'Сохранить'}
        </button>
      </div>

      <div
        className="avatar-crop-stage"
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchEnd}
        onMouseDown={handleMouseDown}
        onWheel={handleWheel}
      >
        <div ref={frameRef} className="avatar-crop-frame">
          <img
            ref={imgRef}
            src={photo.url}
            alt=""
            draggable={false}
            className="avatar-crop-img"
            style={{
              width: naturalSize.w ? `${naturalSize.w}px` : 'auto',
              height: naturalSize.h ? `${naturalSize.h}px` : 'auto',
              opacity: imgLoaded ? 1 : 0,
              transform: `translate3d(${offset.x}px, ${offset.y}px, 0) scale(${scale})`,
            }}
            onLoad={(e) => {
              const el = e.currentTarget;
              setNaturalSize({ w: el.naturalWidth || 1, h: el.naturalHeight || 1 });
              setImgLoaded(true);
            }}
          />
          <div className="avatar-crop-border" />
        </div>
      </div>

      <div className="avatar-crop-footer">
        <span className="avatar-crop-hint">Двигай и приближай фото пальцами</span>
      </div>
    </div>
  );
}
