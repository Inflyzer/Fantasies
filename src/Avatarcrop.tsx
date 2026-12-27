import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { type UserPhoto } from './Types';
import { useHistoryGuard } from './History';

interface Props {
  photo: UserPhoto | null;
  saving: boolean;
  onCancel: () => void;
  onSave: (croppedFile: File, photo: UserPhoto) => Promise<void> | void;
}

const OUTPUT_SIZE = 720;

export default function AvatarCrop({ photo, saving, onCancel, onSave }: Props) {
  const boxRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);

  const [boxSize, setBoxSize] = useState(300);
  const [natSize, setNatSize] = useState<{ w: number; h: number } | null>(null);
  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [rendering, setRendering] = useState(false);

  const scaleRef = useRef(1);
  scaleRef.current = scale;
  const offsetRef = useRef({ x: 0, y: 0 });
  offsetRef.current = offset;
  const natRef = useRef<{ w: number; h: number } | null>(null);
  natRef.current = natSize;
  const boxRefSize = useRef(300);
  boxRefSize.current = boxSize;

  const gestureRef = useRef<
    | { mode: 'pan'; startX: number; startY: number; origX: number; origY: number }
    | {
        mode: 'pinch';
        startDist: number;
        startScale: number;
        origX: number;
        origY: number;
        midX: number;
        midY: number;
      }
    | null
  >(null);

  useHistoryGuard(Boolean(photo), '__avatarCrop', () => {
    if (saving || rendering) return false;
    onCancel();
    return true;
  });

  useEffect(() => {
    if (!photo) {
      setNatSize(null);
      setScale(1);
      setOffset({ x: 0, y: 0 });
      gestureRef.current = null;
    }
  }, [photo]);

  useLayoutEffect(() => {
    if (!photo) return;
    const measure = () => {
      const el = boxRef.current;
      if (el) {
        const w = el.clientWidth;
        if (w > 0) setBoxSize(w);
      }
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [photo]);

  const getBaseDims = useCallback((nat: { w: number; h: number }, side: number) => {
    const ratio = nat.w / nat.h;
    if (ratio >= 1) {
      return { baseW: side * ratio, baseH: side };
    }
    return { baseW: side, baseH: side / ratio };
  }, []);

  const clampOffset = useCallback(
    (nx: number, ny: number, sc: number, nat: { w: number; h: number }, side: number) => {
      const { baseW, baseH } = getBaseDims(nat, side);
      const maxX = Math.max(0, (baseW * sc - side) / 2);
      const maxY = Math.max(0, (baseH * sc - side) / 2);
      return {
        x: Math.min(maxX, Math.max(-maxX, nx)),
        y: Math.min(maxY, Math.max(-maxY, ny)),
      };
    },
    [getBaseDims]
  );

  useEffect(() => {
    if (!natSize) return;
    setOffset((prev) => clampOffset(prev.x, prev.y, scale, natSize, boxSize));
  }, [boxSize, natSize, scale, clampOffset]);

  if (!photo) return null;

  const busy = saving || rendering;
  const minScale = 1;
  const maxScale = 4;

  const handleImgLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget;
    if (img.naturalWidth > 0 && img.naturalHeight > 0) {
      setNatSize({ w: img.naturalWidth, h: img.naturalHeight });
      setScale(1);
      setOffset({ x: 0, y: 0 });
    }
  };

  const applyZoom = (nextScaleRaw: number, focalX = 0, focalY = 0) => {
    const nat = natRef.current;
    if (!nat) return;
    const side = boxRefSize.current;
    const prevScale = scaleRef.current;
    const nextScale = Math.min(maxScale, Math.max(minScale, nextScaleRaw));
    const ratio = nextScale / prevScale;
    const prevOff = offsetRef.current;
    const rawX = focalX - ratio * (focalX - prevOff.x);
    const rawY = focalY - ratio * (focalY - prevOff.y);
    setScale(nextScale);
    setOffset(clampOffset(rawX, rawY, nextScale, nat, side));
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    if (busy || !natRef.current) return;
    if (e.touches.length === 1) {
      const t = e.touches[0];
      gestureRef.current = {
        mode: 'pan',
        startX: t.clientX,
        startY: t.clientY,
        origX: offsetRef.current.x,
        origY: offsetRef.current.y,
      };
    } else if (e.touches.length >= 2) {
      const t1 = e.touches[0];
      const t2 = e.touches[1];
      const rect = boxRef.current?.getBoundingClientRect();
      const cx = rect ? rect.left + rect.width / 2 : window.innerWidth / 2;
      const cy = rect ? rect.top + rect.height / 2 : window.innerHeight / 2;
      gestureRef.current = {
        mode: 'pinch',
        startDist: Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY) || 1,
        startScale: scaleRef.current,
        origX: offsetRef.current.x,
        origY: offsetRef.current.y,
        midX: (t1.clientX + t2.clientX) / 2 - cx,
        midY: (t1.clientY + t2.clientY) / 2 - cy,
      };
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    const g = gestureRef.current;
    const nat = natRef.current;
    if (!g || !nat || busy) return;
    if (e.cancelable) e.preventDefault();
    const side = boxRefSize.current;

    if (g.mode === 'pan' && e.touches.length === 1) {
      const t = e.touches[0];
      const nx = g.origX + (t.clientX - g.startX);
      const ny = g.origY + (t.clientY - g.startY);
      setOffset(clampOffset(nx, ny, scaleRef.current, nat, side));
    } else if (g.mode === 'pinch' && e.touches.length >= 2) {
      const t1 = e.touches[0];
      const t2 = e.touches[1];
      const dist = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
      const nextScale = Math.min(maxScale, Math.max(minScale, g.startScale * (dist / g.startDist)));
      const ratio = nextScale / g.startScale;

      const rect = boxRef.current?.getBoundingClientRect();
      const cx = rect ? rect.left + rect.width / 2 : window.innerWidth / 2;
      const cy = rect ? rect.top + rect.height / 2 : window.innerHeight / 2;
      const curMidX = (t1.clientX + t2.clientX) / 2 - cx;
      const curMidY = (t1.clientY + t2.clientY) / 2 - cy;

      const rawX = curMidX - ratio * (g.midX - g.origX);
      const rawY = curMidY - ratio * (g.midY - g.origY);

      setScale(nextScale);
      setOffset(clampOffset(rawX, rawY, nextScale, nat, side));
    }
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (e.touches.length === 1 && natRef.current) {
      const t = e.touches[0];
      gestureRef.current = {
        mode: 'pan',
        startX: t.clientX,
        startY: t.clientY,
        origX: offsetRef.current.x,
        origY: offsetRef.current.y,
      };
    } else {
      gestureRef.current = null;
    }
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.button !== 0 || busy || !natRef.current) return;
    e.preventDefault();
    const startX = e.clientX;
    const startY = e.clientY;
    const origX = offsetRef.current.x;
    const origY = offsetRef.current.y;

    const onMove = (ev: MouseEvent) => {
      const nat = natRef.current;
      if (!nat) return;
      const nx = origX + (ev.clientX - startX);
      const ny = origY + (ev.clientY - startY);
      setOffset(clampOffset(nx, ny, scaleRef.current, nat, boxRefSize.current));
    };

    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };

    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  const handleWheel = (e: React.WheelEvent) => {
    if (busy || !natRef.current) return;
    e.preventDefault();
    const step = e.deltaY < 0 ? 0.16 : -0.16;
    applyZoom(scaleRef.current + step);
  };

  const handleCloseBtn = () => {
    if (busy) return;
    if (window.history.state?.__avatarCrop) {
      window.history.back();
      return;
    }
    onCancel();
  };

  const handleConfirm = async () => {
    if (busy || !natSize) return;
    setRendering(true);

    try {
      const res = await fetch(photo.url);
      const blob = await res.blob();
      const objUrl = URL.createObjectURL(blob);

      const loadedImg = await new Promise<HTMLImageElement>((resolve, reject) => {
        const im = new Image();
        im.onload = () => resolve(im);
        im.onerror = () => reject(new Error('Не удалось загрузить изображение'));
        im.src = objUrl;
      });

      const nw = loadedImg.naturalWidth || natSize.w;
      const nh = loadedImg.naturalHeight || natSize.h;
      const { baseW, baseH } = getBaseDims({ w: nw, h: nh }, boxSize);
      const dispW = baseW * scale;
      const dispH = baseH * scale;

      const imgLeft = (boxSize - dispW) / 2 + offset.x;
      const imgTop = (boxSize - dispH) / 2 + offset.y;

      const ratioX = nw / dispW;
      const ratioY = nh / dispH;

      let sx = Math.max(0, -imgLeft * ratioX);
      let sy = Math.max(0, -imgTop * ratioY);
      let sSize = Math.min(boxSize * ratioX, nw - sx, nh - sy);
      sSize = Math.max(1, sSize);

      const canvas = document.createElement('canvas');
      canvas.width = OUTPUT_SIZE;
      canvas.height = OUTPUT_SIZE;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        URL.revokeObjectURL(objUrl);
        throw new Error('Ошибка обработки изображения');
      }

      ctx.drawImage(loadedImg, sx, sy, sSize, sSize, 0, 0, OUTPUT_SIZE, OUTPUT_SIZE);
      URL.revokeObjectURL(objUrl);

      const outBlob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), 'image/jpeg', 0.88)
      );

      if (!outBlob) throw new Error('Не удалось сохранить область');

      const croppedFile = new File([outBlob], `avatar_${Date.now()}.jpg`, {
        type: 'image/jpeg',
      });

      await onSave(croppedFile, photo);
    } catch (err: any) {
      alert(err?.message || 'Не удалось обрезать аватарку');
    } finally {
      setRendering(false);
    }
  };

  const dims = natSize ? getBaseDims(natSize, boxSize) : null;
  const portalTarget = document.querySelector('.page-app') || document.body;

  return createPortal(
    <div className="avatar-crop-backdrop">
      <div className="avatar-crop-top">
        <button
          type="button"
          className="btn-ghost avatar-crop-cancel"
          disabled={busy}
          onClick={handleCloseBtn}
        >
          Отмена
        </button>

        <span className="avatar-crop-title">Область аватарки</span>

        <button
          type="button"
          className="btn-pink avatar-crop-save"
          disabled={busy || !natSize}
          onClick={handleConfirm}
        >
          {busy ? '...' : 'Сохранить'}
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
        <div ref={boxRef} className="avatar-crop-frame">
          <img
            ref={imgRef}
            src={photo.url}
            alt=""
            draggable={false}
            onLoad={handleImgLoad}
            className="avatar-crop-img"
            style={
              dims
                ? {
                    width: dims.baseW,
                    height: dims.baseH,
                    transform: `translate3d(${offset.x}px, ${offset.y}px, 0) scale(${scale})`,
                  }
                : undefined
            }
          />
          <div className="avatar-crop-border" />
        </div>
      </div>

      <div className="avatar-crop-footer">
        <span className="avatar-crop-hint">Двигай и приближай фото пальцами</span>
      </div>
    </div>,
    portalTarget
  );
}
