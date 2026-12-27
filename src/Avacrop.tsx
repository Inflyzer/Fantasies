import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { type UserPhoto } from './Types';
import { IconCheck, IconClose } from './Navicons';

export interface AvatarCropMeta {
  scale: number;
  offsetX: number;
  offsetY: number;
}

export function getAvatarSourcePhotoId(avatarUrl: string | null): string | null {
  if (!avatarUrl) return null;
  const hashIdx = avatarUrl.indexOf('#');
  if (hashIdx === -1) return null;
  const params = new URLSearchParams(avatarUrl.slice(hashIdx + 1));
  return params.get('src');
}

export function isPhotoAvatarSource(avatarUrl: string | null, photo: UserPhoto): boolean {
  if (!avatarUrl) return false;
  const baseAvatar = avatarUrl.split('#')[0];
  const basePhoto = photo.url.split('#')[0];
  if (baseAvatar === basePhoto) return true;
  const srcId = getAvatarSourcePhotoId(avatarUrl);
  return Boolean(srcId && srcId === photo.id);
}

export function extractAvatarCropStoragePath(avatarUrl: string | null): string | null {
  if (!avatarUrl) return null;
  const hashIdx = avatarUrl.indexOf('#');
  if (hashIdx === -1) return null;
  const params = new URLSearchParams(avatarUrl.slice(hashIdx + 1));
  const raw = params.get('crop');
  return raw ? decodeURIComponent(raw) : null;
}

export function buildAvatarUrlWithMeta(
  publicUrl: string,
  photoId: string,
  cropStoragePath?: string | null,
  cropMeta?: AvatarCropMeta | null
): string {
  const base = publicUrl.split('#')[0];
  const params = new URLSearchParams();
  params.set('src', photoId);
  if (cropStoragePath) {
    params.set('crop', cropStoragePath);
  }
  if (cropMeta) {
    params.set('s', String(cropMeta.scale));
    params.set('x', String(cropMeta.offsetX));
    params.set('y', String(cropMeta.offsetY));
  }
  return `${base}#${params.toString()}`;
}

export function parseCropFromAvatarUrl(
  avatarUrl: string | null,
  photoId: string
): AvatarCropMeta | null {
  if (!avatarUrl) return null;
  const hashIdx = avatarUrl.indexOf('#');
  if (hashIdx === -1) return null;
  const params = new URLSearchParams(avatarUrl.slice(hashIdx + 1));
  if (params.get('src') !== photoId) return null;

  const scale = Number(params.get('s'));
  const offsetX = Number(params.get('x'));
  const offsetY = Number(params.get('y'));

  if (!Number.isFinite(scale) || scale < 1) return null;
  if (!Number.isFinite(offsetX) || !Number.isFinite(offsetY)) return null;

  return { scale, offsetX, offsetY };
}

interface Props {
  photo: UserPhoto;
  initialCrop?: AvatarCropMeta | null;
  saving?: boolean;
  onCancel: () => void;
  onConfirm: (croppedFile: File, cropMeta: AvatarCropMeta) => void;
}

interface TransformState {
  scale: number;
  tx: number;
  ty: number;
}

const MAX_ZOOM_MULT = 4;
const OUTPUT_SIZE = 640;

function getTouchDist(t1: React.Touch, t2: React.Touch): number {
  return Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
}

function getTouchMid(t1: React.Touch, t2: React.Touch): { x: number; y: number } {
  return {
    x: (t1.clientX + t2.clientX) / 2,
    y: (t1.clientY + t2.clientY) / 2,
  };
}

export default function AvaCrop({
  photo,
  initialCrop = null,
  saving = false,
  onCancel,
  onConfirm,
}: Props) {
  const frameRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);

  const [frameSize, setFrameSize] = useState(0);
  const [naturalSize, setNaturalSize] = useState<{ w: number; h: number } | null>(null);
  const [transform, setTransform] = useState<TransformState>({ scale: 1, tx: 0, ty: 0 });
  const [processing, setProcessing] = useState(false);

  const transformRef = useRef<TransformState>(transform);
  transformRef.current = transform;

  const gestureRef = useRef<{
    mode: 'none' | 'pan' | 'pinch';
    startX: number;
    startY: number;
    startTx: number;
    startTy: number;
    startDist: number;
    startScale: number;
    midX: number;
    midY: number;
  }>({
    mode: 'none',
    startX: 0,
    startY: 0,
    startTx: 0,
    startTy: 0,
    startDist: 1,
    startScale: 1,
    midX: 0,
    midY: 0,
  });

  useEffect(() => {
    setNaturalSize(null);
    setTransform({ scale: 1, tx: 0, ty: 0 });
  }, [photo.id]);

  const baseScale =
    frameSize > 0 && naturalSize
      ? frameSize / Math.min(naturalSize.w, naturalSize.h)
      : 1;
  const minScale = baseScale;
  const maxScale = baseScale * MAX_ZOOM_MULT;

  const clampTransform = useCallback(
    (scale: number, tx: number, ty: number): TransformState => {
      if (!naturalSize || frameSize <= 0) {
        return { scale, tx, ty };
      }
      const bScale = frameSize / Math.min(naturalSize.w, naturalSize.h);
      const clampedScale = Math.max(bScale, Math.min(bScale * MAX_ZOOM_MULT, scale));

      const dispW = naturalSize.w * clampedScale;
      const dispH = naturalSize.h * clampedScale;

      const maxTx = Math.max(0, (dispW - frameSize) / 2);
      const maxTy = Math.max(0, (dispH - frameSize) / 2);

      return {
        scale: clampedScale,
        tx: Math.max(-maxTx, Math.min(maxTx, tx)),
        ty: Math.max(-maxTy, Math.min(maxTy, ty)),
      };
    },
    [naturalSize, frameSize]
  );

  useLayoutEffect(() => {
    const measure = () => {
      const el = frameRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const nextSize = Math.round(Math.min(rect.width, rect.height));
      if (nextSize <= 0) return;

      setFrameSize(nextSize);
      if (naturalSize) {
        const bScale = nextSize / Math.min(naturalSize.w, naturalSize.h);
        if (initialCrop) {
          setTransform(
            clampTransform(
              bScale * initialCrop.scale,
              initialCrop.offsetX * nextSize,
              initialCrop.offsetY * nextSize
            )
          );
        } else {
          setTransform((prev) => clampTransform(Math.max(prev.scale, bScale), prev.tx, prev.ty));
        }
      }
    };

    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [naturalSize, initialCrop, clampTransform]);

  const handleImageLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget;
    if (!img.naturalWidth || !img.naturalHeight) return;

    const nat = { w: img.naturalWidth, h: img.naturalHeight };
    setNaturalSize(nat);

    const rect = frameRef.current?.getBoundingClientRect();
    const curSize = rect ? Math.round(Math.min(rect.width, rect.height)) : frameSize;

    if (curSize > 0) {
      const bScale = curSize / Math.min(nat.w, nat.h);
      if (initialCrop) {
        const clampedScale = Math.max(
          bScale,
          Math.min(bScale * MAX_ZOOM_MULT, bScale * initialCrop.scale)
        );
        const maxTx = Math.max(0, (nat.w * clampedScale - curSize) / 2);
        const maxTy = Math.max(0, (nat.h * clampedScale - curSize) / 2);

        setTransform({
          scale: clampedScale,
          tx: Math.max(-maxTx, Math.min(maxTx, initialCrop.offsetX * curSize)),
          ty: Math.max(-maxTy, Math.min(maxTy, initialCrop.offsetY * curSize)),
        });
      } else {
        setTransform({ scale: bScale, tx: 0, ty: 0 });
      }
    }
  };

  const getStageCenter = () => {
    const stage = stageRef.current;
    if (!stage) return { cx: window.innerWidth / 2, cy: window.innerHeight / 2 };
    const r = stage.getBoundingClientRect();
    return { cx: r.left + r.width / 2, cy: r.top + r.height / 2 };
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    if (saving || processing || !naturalSize) return;
    if (e.touches.length === 1) {
      const t = e.touches[0];
      gestureRef.current = {
        ...gestureRef.current,
        mode: 'pan',
        startX: t.clientX,
        startY: t.clientY,
        startTx: transformRef.current.tx,
        startTy: transformRef.current.ty,
      };
    } else if (e.touches.length >= 2) {
      const t1 = e.touches[0];
      const t2 = e.touches[1];
      const mid = getTouchMid(t1, t2);
      gestureRef.current = {
        ...gestureRef.current,
        mode: 'pinch',
        startDist: Math.max(10, getTouchDist(t1, t2)),
        startScale: transformRef.current.scale,
        startTx: transformRef.current.tx,
        startTy: transformRef.current.ty,
        midX: mid.x,
        midY: mid.y,
      };
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (saving || processing || !naturalSize) return;
    const g = gestureRef.current;

    if (e.touches.length === 1 && g.mode === 'pan') {
      const t = e.touches[0];
      setTransform(
        clampTransform(
          transformRef.current.scale,
          g.startTx + (t.clientX - g.startX),
          g.startTy + (t.clientY - g.startY)
        )
      );
    } else if (e.touches.length >= 2) {
      const t1 = e.touches[0];
      const t2 = e.touches[1];
      const dist = Math.max(10, getTouchDist(t1, t2));
      const mid = getTouchMid(t1, t2);

      if (g.mode !== 'pinch') {
        gestureRef.current = {
          ...g,
          mode: 'pinch',
          startDist: dist,
          startScale: transformRef.current.scale,
          startTx: transformRef.current.tx,
          startTy: transformRef.current.ty,
          midX: mid.x,
          midY: mid.y,
        };
        return;
      }

      const clampedScale = Math.max(
        minScale,
        Math.min(maxScale, g.startScale * (dist / g.startDist))
      );
      const effectiveRatio = clampedScale / g.startScale;
      const { cx, cy } = getStageCenter();
      const focalX = g.midX - cx;
      const focalY = g.midY - cy;

      setTransform(
        clampTransform(
          clampedScale,
          focalX - (focalX - g.startTx) * effectiveRatio + (mid.x - g.midX),
          focalY - (focalY - g.startTy) * effectiveRatio + (mid.y - g.midY)
        )
      );
    }
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (e.touches.length === 1) {
      const t = e.touches[0];
      gestureRef.current = {
        ...gestureRef.current,
        mode: 'pan',
        startX: t.clientX,
        startY: t.clientY,
        startTx: transformRef.current.tx,
        startTy: transformRef.current.ty,
      };
    } else if (e.touches.length === 0) {
      gestureRef.current.mode = 'none';
    }
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.button !== 0 || saving || processing || !naturalSize) return;
    e.preventDefault();
    gestureRef.current = {
      ...gestureRef.current,
      mode: 'pan',
      startX: e.clientX,
      startY: e.clientY,
      startTx: transformRef.current.tx,
      startTy: transformRef.current.ty,
    };

    const onMove = (ev: MouseEvent) => {
      if (gestureRef.current.mode !== 'pan') return;
      setTransform(
        clampTransform(
          transformRef.current.scale,
          gestureRef.current.startTx + (ev.clientX - gestureRef.current.startX),
          gestureRef.current.startTy + (ev.clientY - gestureRef.current.startY)
        )
      );
    };

    const onUp = () => {
      gestureRef.current.mode = 'none';
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };

    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  const handleWheel = (e: React.WheelEvent) => {
    if (saving || processing || !naturalSize) return;
    const factor = e.deltaY < 0 ? 1.12 : 0.89;
    const cur = transformRef.current;
    const nextScale = Math.max(minScale, Math.min(maxScale, cur.scale * factor));
    const ratio = nextScale / cur.scale;
    setTransform(clampTransform(nextScale, cur.tx * ratio, cur.ty * ratio));
  };

  const handleConfirmCrop = async () => {
    if (saving || processing || !naturalSize || frameSize <= 0) return;
    setProcessing(true);

    try {
      const cur = transformRef.current;
      const bScale = frameSize / Math.min(naturalSize.w, naturalSize.h);
      const cropMeta: AvatarCropMeta = {
        scale: Number((cur.scale / bScale).toFixed(4)),
        offsetX: Number((cur.tx / frameSize).toFixed(4)),
        offsetY: Number((cur.ty / frameSize).toFixed(4)),
      };

      const dispW = naturalSize.w * cur.scale;
      const dispH = naturalSize.h * cur.scale;

      const imgLeft = -dispW / 2 + cur.tx;
      const imgTop = -dispH / 2 + cur.ty;

      const cropLeftInDisp = -frameSize / 2 - imgLeft;
      const cropTopInDisp = -frameSize / 2 - imgTop;

      const sx = Math.max(0, cropLeftInDisp / cur.scale);
      const sy = Math.max(0, cropTopInDisp / cur.scale);
      const sSize = Math.min(
        frameSize / cur.scale,
        naturalSize.w - sx,
        naturalSize.h - sy
      );

      let sourceImg: HTMLImageElement | null = null;

      try {
        const res = await fetch(photo.url);
        const blob = await res.blob();
        const objUrl = URL.createObjectURL(blob);
        sourceImg = await new Promise<HTMLImageElement>((resolve, reject) => {
          const im = new Image();
          im.onload = () => {
            URL.revokeObjectURL(objUrl);
            resolve(im);
          };
          im.onerror = () => {
            URL.revokeObjectURL(objUrl);
            reject(new Error('blob load failed'));
          };
          im.src = objUrl;
        });
      } catch {
        sourceImg = imgRef.current;
      }

      if (!sourceImg) {
        setProcessing(false);
        alert('Не удалось подготовить изображение');
        return;
      }

      const canvas = document.createElement('canvas');
      canvas.width = OUTPUT_SIZE;
      canvas.height = OUTPUT_SIZE;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        setProcessing(false);
        return;
      }

      ctx.drawImage(sourceImg, sx, sy, sSize, sSize, 0, 0, OUTPUT_SIZE, OUTPUT_SIZE);

      const outBlob = await new Promise<Blob | null>((resolve) => {
        canvas.toBlob((b) => resolve(b), 'image/jpeg', 0.86);
      });

      if (!outBlob) {
        setProcessing(false);
        alert('Не удалось сохранить область аватарки');
        return;
      }

      const file = new File([outBlob], `ava_${Date.now()}.jpg`, { type: 'image/jpeg' });
      setProcessing(false);
      onConfirm(file, cropMeta);
    } catch {
      setProcessing(false);
      alert('Ошибка при обработке аватарки');
    }
  };

  const portalTarget = document.querySelector('.page-app') || document.body;
  const busy = saving || processing;

  const imgStyle: React.CSSProperties | undefined = naturalSize
    ? {
        width: `${naturalSize.w}px`,
        height: `${naturalSize.h}px`,
        transform: `translate3d(calc(-50% + ${transform.tx}px), calc(-50% + ${transform.ty}px), 0) scale(${transform.scale})`,
      }
    : undefined;

  return createPortal(
    <div className="avacrop-overlay" onClick={(e) => e.stopPropagation()}>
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
          ref={imgRef}
          src={photo.url}
          alt=""
          className={`avacrop-img ${naturalSize ? 'is-ready' : ''}`}
          style={imgStyle}
          onLoad={handleImageLoad}
          draggable={false}
        />

        <div className="avacrop-mask-layer" aria-hidden="true">
          <div ref={frameRef} className="avacrop-square-frame" />
        </div>
      </div>

      <div className="avacrop-bottom-bar">
        <button
          type="button"
          className="avacrop-btn is-cancel"
          disabled={busy}
          onClick={onCancel}
          aria-label="Отменить"
        >
          <IconClose />
        </button>

        <button
          type="button"
          className="avacrop-btn is-confirm"
          disabled={busy || !naturalSize}
          onClick={handleConfirmCrop}
          aria-label="Подтвердить"
        >
          {busy ? <span className="avacrop-busy-dots">...</span> : <IconCheck />}
        </button>
      </div>
    </div>,
    portalTarget
  );
}
