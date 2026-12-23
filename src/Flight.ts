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

type FlightListener = (flight: PhotoFlight) => void;

let currentFlight: PhotoFlight | null = null;
const listeners = new Set<FlightListener>();

export function findPhotoRectOnScreen(photoId: string): HeroRect | null {
  if (!photoId) return null;
  const all = Array.from(
    document.querySelectorAll(`[data-flight-id="${photoId}"]`)
  ) as HTMLElement[];

  for (let i = all.length - 1; i >= 0; i--) {
    const el = all[i];
    const r = el.getBoundingClientRect();
    if (r.width > 0 && r.height > 0) {
      return {
        left: r.left,
        top: r.top,
        width: r.width,
        height: r.height,
        isCircle: el.getAttribute('data-flight-circle') === '1',
      };
    }
  }
  return null;
}

export function savePhotoFlight(photoId?: string | null, url?: string | null) {
  if (!photoId || !url) return;
  const from = findPhotoRectOnScreen(photoId);
  if (!from) return;

  currentFlight = { photoId, url, from };
  listeners.forEach((fn) => fn(currentFlight!));
}

export function subscribeFlight(fn: FlightListener) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export function consumeFlight(): PhotoFlight | null {
  const f = currentFlight;
  currentFlight = null;
  return f;
}
