import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { type UserPhoto } from './Types';
import { IconCheck, IconClose } from './Navicons';
import { useHistoryGuard } from './History';
import {
  MAX_ZOOM,
  type TransformState,
  type NormalizedCrop,
  isPhotoAvatarSource,
  extractAvatarCropStoragePath,
  parseAvatarCropFromUrl,
  clampTransform,
  normalizeTransform,
  denormalizeTransform,
  renderSquareFile,
} from './Cropmath';

export {
  isPhotoAvatarSource,
  extractAvatarCropStoragePath,
  parseAvatarCropFromUrl,
  type NormalizedCrop,
};

interface Props {
  photo: UserPhoto | null;
  initialCrop?: NormalizedCrop | null;
  saving?: boolean;
  onCancel: () => void;
  onConfirm: (photo: UserPhoto, croppedFile: File, cropMeta: NormalizedCrop) => void;
}

export default function AvaCrop({
  photo,
  initialCrop = null,
  saving = false,
  onCancel,
  onConfirm,
}: Props) {
  const stageRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);

  const [naturalSize, setNaturalSize] = useState<{ w: number; h: number } | null>(null);
  const [frameSize, setFrameSize] = useState(0);
  const [transform, setTransform] = useState<TransformState>({ scale: 1, x: 0, y: 0 });
  const [cropping, setCropping] = useState(false);

  const transformRef = useRef<TransformState>(transform);
  transformRef.current = transform;
  const natRef = useRef(naturalSize);
  natRef.current = naturalSize;
  const frameSizeRef = useRef(frameSize);
  frameSizeRef.current = frameSize;
  const appliedInitialRef = useRef(false);

  const gestureRef = useRef({
    mode: 'none' as 'none' | 'pan' | 'pinch',
    startX: 0,
    startY: 0,
    origX: 0,
    origY: 0,
    origScale: 1,
    startDist: 1,
    midOffsetX: 0,
    midOffsetY: 0,
  });

  const busy = saving || cropping;

  useHistoryGuard(Boolean(photo), '__avaCropModal', () => {
    if (busy) return false;
    onCancel();
    return true;
  });

  useEffect(() => {
    setNaturalSize(null);
    setTransform({ scale: 1, x: 0, y: 0 });
    setCropping(false);
    appliedInitialRef.current = false;
    gestureRef.current.mode = 'none';
  }, [photo?.id]);

  useEffect(() => {
    if (!photo) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [photo]);

  useLayoutEffect(() => {
    if (!photo) return;
    const measure = () => {
      if (!frameRef.current) return;
      const nextSize = frameRef.current.clientWidth;
      setFrameSize(nextSize);
      const nat = natRef.current;
      if (nat && nextSize > 0) {
        if (!appliedInitialRef.current && initialCrop) {
          appliedInitialRef.current = true;
          setTransform(denormalizeTransform(initialCrop, nat.w, nat.h, nextSize));
        } else {
          setTransform((prev) => clampTransform(prev, nat.w, nat.h, nextSize));
        }
      }
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [photo, initialCrop]);

  useLayoutEffect(() => {
    if (!naturalSize || frameSize <= 0 || appliedInitialRef.current) return;
    appliedInitialRef.current = true;
    if (initialCrop) {
      setTransform(denormalizeTransform(initialCrop, naturalSize.w, naturalSize.h, frameSize));
    }
  }, [naturalSize, frameSize, initialCrop]);

  if (!photo) return null;

  const updateClamped = (raw: TransformState) => {
    const nat = natRef.current;
    const fs = frameSizeRef.current;
    if (nat && fs > 0) setTransform(clampTransform(raw, nat.w, nat.h, fs));
  };

  const getStageCenter = () => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return { cx: window.innerWidth / 2, cy: window.innerHeight / 2 };
    return { cx: rect.left + rect.width / 2, cy: rect.top + rect.height / 2 };
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    if (busy || !natRef.current || frameSizeRef.current <= 0) return;
    const touches = e.touches;
    const cur = transformRef.current;

    if (touches.length === 1) {
      gestureRef.current = {
        ...gestureRef.current,
        mode: 'pan',
        startX: touches[0].clientX,
        startY: touches[0].clientY,
        origX: cur.x,
        origY: cur.y,
      };
    } else if (touches.length >= 2) {
      const [t1, t2] = [touches[0], touches[1]];
      const dist = Math.max(1, Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY));
      const { cx, cy } = getStageCenter();
      gestureRef.current = {
        ...gestureRef.current,
        mode: 'pinch',
        origX: cur.x,
        origY: cur.y,
        origScale: cur.scale,
        startDist: dist,
        midOffsetX: (t1.clientX + t2.clientX) / 2 - cx,
        midOffsetY: (t1.clientY + t2.clientY) / 2 - cy,
      };
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (busy || !natRef.current || frameSizeRef.current <= 0) return;
    const touches = e.touches;
    const g = gestureRef.current;

    if (g.mode === 'pan' && touches.length === 1) {
      updateClamped({
        scale: transformRef.current.scale,
        x: g.origX + (touches[0].clientX - g.startX),
        y: g.origY + (touches[0].clientY - g.startY),
      });
    } else if (g.mode === 'pinch' && touches.length >= 2) {
      const [t1, t2] = [touches[0], touches[1]];
      const dist = Math.max(1, Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY));
      const nextScale = Math.min(MAX_ZOOM, Math.max(1, g.origScale * (dist / g.startDist)));
      const ratio = nextScale / g.origScale;
      const { cx, cy } = getStageCenter();
      const curMidX = (t1.clientX + t2.clientX) / 2 - cx;
      const curMidY = (t1.clientY + t2.clientY) / 2 - cy;
      updateClamped({
        scale: nextScale,
        x: curMidX - (g.midOffsetX - g.origX) * ratio,
        y: curMidY - (g.midOffsetY - g.origY) * ratio,
      });
    }
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    const touches = e.touches;
    const cur = transformRef.current;
    if (touches.length === 1) {
      gestureRef.current = {
        ...gestureRef.current,
        mode: 'pan',
        startX: touches[0].clientX,
        startY: touches[0].clientY,
        origX: cur.x,
        origY: cur.y,
      };
    } else if (touches.length === 0) {
      gestureRef.current.mode = 'none';
    }
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    if (busy || e.button !== 0 || !natRef.current || frameSizeRef.current <= 0) return;
    const cur = transformRef.current;
    gestureRef.current = {
      ...gestureRef.current,
      mode: 'pan',
      startX: e.clientX,
      startY: e.clientY,
      origX: cur.x,
      origY: cur.y,
    };

    const onMouseMove = (ev: MouseEvent) => {
      if (gestureRef.current.mode !== 'pan') return;
      updateClamped({
        scale: transformRef.current.scale,
        x: gestureRef.current.origX + (ev.clientX - gestureRef.current.startX),
        y: gestureRef.current.origY + (ev.clientY - gestureRef.current.startY),
      });
    };

    const onMouseUp = () => {
      gestureRef.current.mode = 'none';
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
    };

    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
  };

  const handleWheel = (e: React.WheelEvent) => {
    if (busy || !natRef.current || frameSizeRef.current <= 0) return;
    const cur = transformRef.current;
    const factor = e.deltaY < 0 ? 1.12 : 0.89;
    const nextScale = Math.min(MAX_ZOOM, Math.max(1, cur.scale * factor));
    const ratio = nextScale / cur.scale;
    updateClamped({ scale: nextScale, x: cur.x * ratio, y: cur.y * ratio });
  };

  let imgStyle: React.CSSProperties | undefined;
  if (naturalSize && naturalSize.w > 0 && naturalSize.h > 0 && frameSize > 0) {
    const baseScale = frameSize / Math.min(naturalSize.w, naturalSize.h);
    imgStyle = {
      width: `${naturalSize.w * baseScale * transform.scale}px`,
      height: `${naturalSize.h * baseScale * transform.scale}px`,
      transform: `translate3d(${transform.x}px, ${transform.y}px, 0)`,
    };
  }

  const handleClose = () => {
    if (busy) return;
    if (window.history.state?.__avaCropModal) {
      window.history.back();
      return;
    }
    onCancel();
  };

  const handleApply = async () => {
    if (busy || !naturalSize || frameSize <= 0) return;
    setCropping(true);
    try {
      const curTransform = transformRef.current;
      const cropMeta = normalizeTransform(curTransform, frameSize);
      const file = await renderSquareFile(
        photo.url,
        naturalSize.w,
        naturalSize.h,
        frameSize,
        curTransform
      );
      if (window.history.state?.__avaCropModal) {
        window.history.back();
      }
      onConfirm(photo, file, cropMeta);
    } catch (err: any) {
      alert(err?.message || 'Не удалось подготовить аватарку');
    } finally {
      setCropping(false);
    }
  };

  const themeTarget = document.querySelector('.page-app') || document.body;

  return createPortal(
    <div className="avacrop-overlay">
      <div
        ref={stageRef}
        className="avacrop-stage"
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchEnd}
        onMouseDown={handleMouseDown}
        onWheel={handleWheel}
      >
        <img
          src={photo.url}
          alt=""
          className="avacrop-img"
          style={imgStyle}
          onLoad={(e) => {
            const el = e.currentTarget;
            if (el.naturalWidth > 0 && el.naturalHeight > 0) {
              setNaturalSize({ w: el.naturalWidth, h: el.naturalHeight });
            }
          }}
          draggable={false}
        />
        <div className="avacrop-mask" aria-hidden="true">
          <div ref={frameRef} className="avacrop-frame" />
        </div>
      </div>

      <div className="avacrop-bar">
        <button
          type="button"
          className="avacrop-btn avacrop-btn-cancel"
          disabled={busy}
          onClick={handleClose}
          aria-label="Отменить"
        >
          <IconClose />
        </button>

        <button
          type="button"
          className="avacrop-btn avacrop-btn-confirm"
          disabled={busy || !naturalSize}
          onClick={handleApply}
          aria-label="Сохранить аватарку"
        >
          {busy ? <span className="avacrop-wait">...</span> : <IconCheck />}
        </button>
      </div>
    </div>,
    themeTarget
  );
}
