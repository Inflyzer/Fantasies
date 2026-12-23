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
  fromEl: HTMLElement | null;
}

type LandListener = (photoId: string, toEl: HTMLElement) => void;

let activeFlight: PhotoFlight | null = null;
const landListeners = new Set<LandListener>();

export function findPhotoElement(photoId: string, skipEl?: HTMLElement | null): HTMLElement | null {
  if (!photoId) return null;
  const all = Array.from(
    document.querySelectorAll(`[data-flight-id="${photoId}"]`)
  ) as HTMLElement[];

  for (let i = all.length - 1; i >= 0; i--) {
    const el = all[i];
    if (el === skipEl) continue;
    const r = el.getBoundingClientRect();
    if (r.width > 0 && r.height > 0) {
      return el;
    }
  }
  return null;
}

export function savePhotoFlight(photoId?: string | null, url?: string | null) {
  if (!photoId || !url) return;
  const el = findPhotoElement(photoId);
  if (!el) return;

  const r = el.getBoundingClientRect();
  activeFlight = {
    photoId,
    url,
    from: {
      left: r.left,
      top: r.top,
      width: r.width,
      height: r.height,
      isCircle: el.getAttribute('data-flight-circle') === '1',
    },
    fromEl: el,
  };
}

export function getActiveFlight(): PhotoFlight | null {
  return activeFlight;
}

export function clearActiveFlight() {
  activeFlight = null;
}

export function notifyFlightTargetMounted(photoId: string, el: HTMLElement) {
  if (!activeFlight || activeFlight.photoId !== photoId) return;
  if (el === activeFlight.fromEl) return;
  landListeners.forEach((fn) => fn(photoId, el));
}

export function subscribeLanding(fn: LandListener) {
  landListeners.add(fn);
  return () => {
    landListeners.delete(fn);
  };
}
