import { type UserPhoto } from './Types';

export interface AvatarCropMeta {
  scale: number;
  offsetX: number;
  offsetY: number;
}

export const MAX_ZOOM_MULT = 4;
const OUTPUT_SIZE = 640;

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

export async function renderCroppedAvatarFile(
  photoUrl: string,
  fallbackImg: HTMLImageElement | null,
  naturalSize: { w: number; h: number },
  frameSize: number,
  cur: { scale: number; tx: number; ty: number }
): Promise<{ file: File; cropMeta: AvatarCropMeta } | null> {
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
    const res = await fetch(photoUrl);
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
    sourceImg = fallbackImg;
  }

  if (!sourceImg) return null;

  const canvas = document.createElement('canvas');
  canvas.width = OUTPUT_SIZE;
  canvas.height = OUTPUT_SIZE;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.drawImage(sourceImg, sx, sy, sSize, sSize, 0, 0, OUTPUT_SIZE, OUTPUT_SIZE);

  const outBlob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob((b) => resolve(b), 'image/jpeg', 0.86);
  });

  if (!outBlob) return null;

  const file = new File([outBlob], `ava_${Date.now()}.jpg`, { type: 'image/jpeg' });
  return { file, cropMeta };
}
