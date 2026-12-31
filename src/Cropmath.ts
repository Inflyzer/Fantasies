import { type UserPhoto } from './Types';

export const MAX_ZOOM = 4;
const OUT_SIZE = 640;

export interface TransformState {
  scale: number;
  x: number;
  y: number;
}

export interface NormalizedCrop {
  scale: number;
  rx: number;
  ry: number;
}

export function isPhotoAvatarSource(
  avatarUrl: string | null | undefined,
  photo: UserPhoto | null | undefined
): boolean {
  if (!avatarUrl || !photo) return false;
  if (avatarUrl === photo.url) return true;
  const hashIdx = avatarUrl.indexOf('#src=');
  if (hashIdx === -1) return false;
  const srcId = decodeURIComponent(avatarUrl.slice(hashIdx + 5).split('&')[0]);
  return srcId === photo.id;
}

export function parseAvatarCropFromUrl(
  avatarUrl: string | null | undefined,
  photo: UserPhoto | null | undefined
): NormalizedCrop | null {
  if (!avatarUrl || !photo || !isPhotoAvatarSource(avatarUrl, photo)) return null;
  const hashIdx = avatarUrl.indexOf('#');
  if (hashIdx === -1) return null;
  const params = new URLSearchParams(avatarUrl.slice(hashIdx + 1));
  const scale = Number(params.get('s'));
  const rx = Number(params.get('rx'));
  const ry = Number(params.get('ry'));
  if (!Number.isFinite(scale) || scale < 1 || !Number.isFinite(rx) || !Number.isFinite(ry)) {
    return null;
  }
  return { scale, rx, ry };
}

export function normalizeTransform(t: TransformState, frameSize: number): NormalizedCrop {
  if (frameSize <= 0) return { scale: 1, rx: 0, ry: 0 };
  return {
    scale: Math.min(MAX_ZOOM, Math.max(1, Number(t.scale.toFixed(4)))),
    rx: Number((t.x / frameSize).toFixed(5)),
    ry: Number((t.y / frameSize).toFixed(5)),
  };
}

export function denormalizeTransform(
  crop: NormalizedCrop | null | undefined,
  natW: number,
  natH: number,
  frameSize: number
): TransformState {
  if (!crop || frameSize <= 0) return { scale: 1, x: 0, y: 0 };
  return clampTransform(
    {
      scale: crop.scale,
      x: crop.rx * frameSize,
      y: crop.ry * frameSize,
    },
    natW,
    natH,
    frameSize
  );
}

export function extractAvatarCropStoragePath(
  avatarUrl: string | null | undefined
): string | null {
  if (!avatarUrl) return null;
  const hashIdx = avatarUrl.indexOf('#src=');
  if (hashIdx === -1) return null;
  const cleanUrl = avatarUrl.slice(0, hashIdx);
  const marker = '/chat-files/';
  const idx = cleanUrl.indexOf(marker);
  if (idx === -1) return null;
  const path = cleanUrl.slice(idx + marker.length).split('?')[0];
  return path ? decodeURIComponent(path) : null;
}

export function clampTransform(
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

export async function renderSquareFile(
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
