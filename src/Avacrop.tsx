import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { type UserPhoto } from './Types';
import { IconCheck, IconClose } from './Navicons';
import { useHistoryGuard } from './History';

export interface CropMeta {
  scale: number;
  rx: number;
  ry: number;
}

interface Props {
  photo: UserPhoto | null;
  initialCrop?: CropMeta | null;
  saving?: boolean;
  onCancel: () => void;
  onConfirm: (photo: UserPhoto, croppedFile: File, cropMeta: CropMeta) => void;
}

const MAX_ZOOM = 4;
const OUT_SIZE = 640;

interface TransformState {
  scale: number;
  x: number;
  y: number;
}

export function isPhotoAvatarSource(avatarUrl: string | null | undefined, photo: UserPhoto | null | undefined): boolean {
  if (!avatarUrl || !photo) return false;
  if (avatarUrl === photo.url) return true;
  const hashIdx = avatarUrl.indexOf('#');
  if (hashIdx === -1) return false;
  const params = new URLSearchParams(avatarUrl.slice(hashIdx + 1));
  return params.get('src') === photo.id;
}

export function parseAvatarCropMeta(avatarUrl: string | null | undefined): CropMeta | null {
  if (!avatarUrl) return null;
  const hashIdx = avatarUrl.indexOf('#');
  if (hashIdx === -1) return null;
  const params = new URLSearchParams(avatarUrl.slice(hashIdx + 1));
  const s = Number(params.get('s'));
  const rx = Number(params.get('x'));
  const ry = Number(params.get('y'));
  if (!Number.isFinite(s) || s < 1 || !Number.isFinite(rx) || !Number.isFinite(ry)) {
    return null;
  }
  return { scale: Math.min(MAX_ZOOM, Math.max(1, s)), rx, ry };
}

export function buildAvatarUrlWithMeta(baseUrl: string, photoId: string, meta: CropMeta): string {
  const cleanBase = baseUrl.split('#')[0];
  const params = new URLSearchParams();
  params.set('src', photoId);
  params.set('s', meta.scale.toFixed(4));
  params.set('x', meta.rx.toFixed(5));
  params.set('y', meta.ry.toFixed(5));
  return `${cleanBase}#${params.toString()}`;
}

export function extractAvatarCropStoragePath(avatarUrl: string | null | undefined): string | null {
  if (!avatarUrl) return null;
  const hashIdx = avatarUrl.indexOf('#');
  if (hashIdx === -1) return null;
  const params = new URLSearchParams(avatarUrl.slice(hashIdx + 1));
  if (!params.get('src')) return null;
  const cleanUrl = avatarUrl.slice(0, hashIdx);
  const marker = '/chat-files/';
  const idx = cleanUrl.indexOf(marker);
  if (idx === -1) return null;
  const path = cleanUrl.slice(idx + marker.length).split('?')[0];
  return path ? decodeURIComponent(path) : null;
}

function clampTransform(
  t: TransformState,
  natW: number,
  natH: number,
  frameSize: number
): TransformState {
  if (natW <= 0 || natH <= 0 || frameSize <= 0) {
    return { scale: 1, x: 0, y: 0 };
  }
  const scale = Math.min(MAX_ZOOM, Math.max(1, t.scale));
  const baseScale = frameSize / Math.min(natW, natH);
  const dispW = natW * baseScale * scale;
  const dispH = natH * baseScale * scale;
  const maxX = Math.max(0, (dispW - frameSize) / 2);
  const maxY = Math.max(0, (dispH - frameSize) / 2);

  return {
    scale,
    x: Math.min(maxX, Math.max(-maxX, t.x)),
    y: Math.min(maxY, Math.max(-maxY, t.y)),
  };
}

async function renderSquareFile(
  photoUrl: string,
  natW: number,
  natH: number,
  frameSize: number,
  transform: TransformState
): Promise<File> {
  const res = await fetch(photoUrl);
  const blob = await res.blob();
  const objUrl = URL.createObjectURL(blob);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Не удалось загрузить изображение для обрезки'));
      el.src = objUrl;
    });

    const realW = img.naturalWidth || natW;
    const realH = img.naturalHeight || natH;
    const baseScale = frameSize / Math.min(realW, realH);
    const totalScale = baseScale * transform.scale;

    const cropSide = frameSize / totalScale;
    const centerX = realW / 2 - transform.x / totalScale;
    const centerY = realH / 2 - transform.y / totalScale;

    let sx = centerX - cropSide / 2;
    let sy = centerY - cropSide / 2;
    sx = Math.max(0, Math.min(realW - cropSide, sx));
    sy = Math.max(0, Math.min(realH - cropSide, sy));

    const targetSide = Math.min(OUT_SIZE, Math.max(120, Math.round(cropSide)));
    const canvas = document.createElement('canvas');
    canvas.width = targetSide;
    canvas.height = targetSide;

    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas недоступен');

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, sx, sy, cropSide, cropSide, 0, 0, targetSide, targetSide);

    const outBlob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error('Ошибка кодирования JPEG'))),
        'image/jpeg',
        0.86
      );
    });

    return new File([outBlob], `avatar_${Date.now()}.jpg`, { type: 'image/jpeg' });
  } finally {
    URL.revokeObjectURL(objUrl);
  }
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

  const initialCropRef = useRef<CropMeta | null>(initialCrop);
  initialCropRef.current = initialCrop;

  const userTouchedRef = useRef(false);

  const gestureRef = useRef<{
    mode: 'none' | 'pan' | 'pinch';
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    origScale: number;
    startDist: number;
    midOffsetX: number;
    midOffsetY: number;
  }>({
    mode: 'none',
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

  useLayoutEffect(() => {
    userTouchedRef.current = false;
    setNaturalSize(null);
    setTransform({ scale: 1, x: 0, y: 0 });
    setCropping(false);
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

    const syncLayout = () => {
      if (!frameRef.current) return;
      const nextSize = frameRef.current.clientWidth;
      if (nextSize <= 0) return;
      setFrameSize(nextSize);

      const nat = natRef.current;
      if (!nat) return;

      const init = initialCropRef.current;
      if (init && !userTouchedRef.current) {
        setTransform(
          clampTransform(
            {
              scale: init.scale,
              x: init.rx * nextSize,
              y: init.ry * nextSize,
            },
            nat.w,
            nat.h,
            nextSize
          )
        );
      } else {
        setTransform((prev) => clampTransform(prev, nat.w, nat.h, nextSize));
      }
    };

    syncLayout();
    window.addEventListener('resize', syncLayout);
    return () => window.removeEventListener('resize', syncLayout);
  }, [photo, naturalSize, initialCrop]);

  if (!photo) return null;

  const updateClamped = (raw: TransformState) => {
    const nat = natRef.current;
    const fs = frameSizeRef.current;
    if (!nat || fs <= 0) return;
    userTouchedRef.current = true;
    setTransform(clampTransform(raw, nat.w, nat.h, fs));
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
      const t1 = touches[0];
      const t2 = touches[1];
      const dist = Math.max(1, Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY));
      const { cx, cy } = getStageCenter();
      const midX = (t1.clientX + t2.clientX) / 2 - cx;
      const midY = (t1.clientY + t2.clientY) / 2 - cy;

      gestureRef.current = {
        ...gestureRef.current,
        mode: 'pinch',
        origX: cur.x,
        origY: cur.y,
        origScale: cur.scale,
        startDist: dist,
        midOffsetX: midX,
        midOffsetY: midY,
      };
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (busy || !natRef.current || frameSizeRef.current <= 0) return;
    const touches = e.touches;
    const g = gestureRef.current;

    if (g.mode === 'pan' && touches.length === 1) {
      const dx = touches[0].clientX - g.startX;
      const dy = touches[0].clientY - g.startY;
      updateClamped({
        scale: transformRef.current.scale,
        x: g.origX + dx,
        y: g.origY + dy,
      });
    } else if (g.mode === 'pinch' && touches.length >= 2) {
      const t1 = touches[0];
      const t2 = touches[1];
      const dist = Math.max(1, Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY));
      const nextScale = Math.min(MAX_ZOOM, Math.max(1, g.origScale * (dist / g.startDist)));
      const ratio = nextScale / g.origScale;

      const { cx, cy } = getStageCenter();
      const curMidX = (t1.clientX + t2.clientX) / 2 - cx;
      const curMidY = (t1.clientY + t2.clientY) / 2 - cy;

      const nextX = curMidX - (g.midOffsetX - g.origX) * ratio;
      const nextY = curMidY - (g.midOffsetY - g.origY) * ratio;

      updateClamped({ scale: nextScale, x: nextX, y: nextY });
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
      const dx = ev.clientX - gestureRef.current.startX;
      const dy = ev.clientY - gestureRef.current.startY;
      updateClamped({
        scale: transformRef.current.scale,
        x: gestureRef.current.origX + dx,
        y: gestureRef.current.origY + dy,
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
    updateClamped({
      scale: nextScale,
      x: cur.x * ratio,
      y: cur.y * ratio,
    });
  };

  let imgStyle: React.CSSProperties | undefined;
  if (naturalSize && naturalSize.w > 0 && naturalSize.h > 0 && frameSize > 0) {
    const baseScale = frameSize / Math.min(naturalSize.w, naturalSize.h);
    const dispW = naturalSize.w * baseScale * transform.scale;
    const dispH = naturalSize.h * baseScale * transform.scale;
    imgStyle = {
      width: `${dispW}px`,
      height: `${dispH}px`,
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
      const cur = transformRef.current;
      const file = await renderSquareFile(
        photo.url,
        naturalSize.w,
        naturalSize.h,
        frameSize,
        cur
      );
      const cropMeta: CropMeta = {
        scale: cur.scale,
        rx: cur.x / frameSize,
        ry: cur.y / frameSize,
      };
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
              const nat = { w: el.naturalWidth, h: el.naturalHeight };
              natRef.current = nat;
              setNaturalSize(nat);

              const fs = frameRef.current?.clientWidth || frameSizeRef.current;
              const init = initialCropRef.current;
              if (fs > 0 && init && !userTouchedRef.current) {
                setFrameSize(fs);
                setTransform(
                  clampTransform(
                    {
                      scale: init.scale,
                      x: init.rx * fs,
                      y: init.ry * fs,
                    },
                    nat.w,
                    nat.h,
                    fs
                  )
                );
              }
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
