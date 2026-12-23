export interface HeroRect {
  left: number;
  top: number;
  width: number;
  height: number;
  isCircle?: boolean;
}

export interface PhotoFlight {
  photoId: string;
  url: string;
  from: HeroRect;
}

export function findPhotoRectOnScreen(photoId: string): HeroRect | null {
  if (!photoId) return null;
  const all = Array.from(
    document.querySelectorAll(`[data-flight-id="${photoId}"]`)
  ) as HTMLElement[];

  for (let i = all.length - 1; i >= 0; i--) {
    const el = all[i];
    const r = el.getBoundingClientRect();
    if (r.width > 0 && r.height > 0) {
      const isCircle = el.getAttribute('data-flight-circle') === '1';
      return {
        left: r.left,
        top: r.top,
        width: r.width,
        height: r.height,
        isCircle,
      };
    }
  }
  return null;
}

export function savePhotoFlight(photoId?: string | null, url?: string | null) {
  if (!photoId || !url) return;
  const from = findPhotoRectOnScreen(photoId);
  if (!from) return;
  (window as any).__activePhotoFlight = {
    photoId,
    url,
    from,
  } as PhotoFlight;
}

export function consumePhotoFlight(): PhotoFlight | null {
  const flight = (window as any).__activePhotoFlight as PhotoFlight | undefined;
  if (!flight) return null;
  delete (window as any).__activePhotoFlight;
  return flight;
}
