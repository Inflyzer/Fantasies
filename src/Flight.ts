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

export function computeContainedRect(
  containerRect: DOMRect,
  imgEl: HTMLImageElement | null
): HeroRect {
  const natW = imgEl?.naturalWidth || 0;
  const natH = imgEl?.naturalHeight || 0;

  if (natW <= 0 || natH <= 0 || containerRect.width <= 0 || containerRect.height <= 0) {
    return {
      left: containerRect.left,
      top: containerRect.top,
      width: containerRect.width,
      height: containerRect.height,
      isCircle: false,
    };
  }

  const containerRatio = containerRect.width / containerRect.height;
  const imgRatio = natW / natH;

  let width = containerRect.width;
  let height = containerRect.height;

  if (imgRatio > containerRatio) {
    height = width / imgRatio;
  } else {
    width = height * imgRatio;
  }

  const left = containerRect.left + (containerRect.width - width) / 2;
  const top = containerRect.top + (containerRect.height - height) / 2;

  return { left, top, width, height, isCircle: false };
}

export function getElementFlightRect(el: HTMLElement): HeroRect {
  const r = el.getBoundingClientRect();
  const isCircle = el.getAttribute('data-flight-circle') === '1';

  if (el.classList.contains('album-carousel-stage')) {
    const img = el.querySelector('.slot-cur img') as HTMLImageElement | null;
    return computeContainedRect(r, img);
  }

  return {
    left: r.left,
    top: r.top,
    width: r.width,
    height: r.height,
    isCircle,
  };
}

export function isElementVisibleLayer(el: HTMLElement): boolean {
  const albumOverlay = document.querySelector('.album-overlay');
  if (albumOverlay) {
    return albumOverlay.contains(el);
  }
  return true;
}

export function findPhotoElement(photoId: string, skipEl?: HTMLElement | null): HTMLElement | null {
  if (!photoId) return null;
  const all = Array.from(
    document.querySelectorAll(`[data-flight-id="${photoId}"]`)
  ) as HTMLElement[];

  for (let i = all.length - 1; i >= 0; i--) {
    const el = all[i];
    if (el === skipEl) continue;
    if (!isElementVisibleLayer(el)) continue;
    const r = el.getBoundingClientRect();
    if (r.width > 0 && r.height > 0) {
      return el;
    }
  }
  return null;
}

export function hideFlightElements(photoId: string, skipEl?: HTMLElement | null) {
  if (!photoId) return;
  const all = Array.from(
    document.querySelectorAll(`[data-flight-id="${photoId}"]`)
  ) as HTMLElement[];

  all.forEach((el) => {
    if (el === skipEl) return;
    el.style.visibility = 'hidden';
  });
}

export function restoreAllFlightElements() {
  const all = Array.from(document.querySelectorAll('[data-flight-id]')) as HTMLElement[];
  all.forEach((el) => {
    if (el.style.visibility === 'hidden') {
      el.style.visibility = '';
    }
  });
}

export function savePhotoFlight(
  photoId?: string | null,
  url?: string | null,
  explicitFromEl?: HTMLElement | null
) {
  if (!photoId || !url) return;
  const el = explicitFromEl || findPhotoElement(photoId);
  if (!el) return;

  restoreAllFlightElements();

  activeFlight = {
    photoId,
    url,
    from: getElementFlightRect(el),
    fromEl: el,
  };

  hideFlightElements(photoId, el);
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
  if (!isElementVisibleLayer(el)) return;

  el.style.visibility = 'hidden';
  landListeners.forEach((fn) => fn(photoId, el));
}

export function subscribeLanding(fn: LandListener) {
  landListeners.add(fn);
  return () => {
    landListeners.delete(fn);
  };
}
