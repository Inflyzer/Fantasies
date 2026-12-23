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
  backdropHtml?: string;
  backdropBg?: string;
  hasGridUnderneath?: boolean;
}

type StartListener = (flight: PhotoFlight) => void;

let activeFlight: PhotoFlight | null = null;
const listeners = new Set<StartListener>();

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

export function isElementInActiveLayer(el: HTMLElement): boolean {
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
    if (!isElementInActiveLayer(el)) continue;
    const r = el.getBoundingClientRect();
    if (r.width > 0 && r.height > 0) {
      return el;
    }
  }
  return null;
}

function captureClosingSnapshot(el: HTMLElement): {
  html?: string;
  bg?: string;
  hasGridUnderneath: boolean;
} {
  const carouselLayer = el.closest('.album-carousel-layer') as HTMLElement | null;
  if (carouselLayer) {
    const bg =
      getComputedStyle(carouselLayer).backgroundImage ||
      getComputedStyle(carouselLayer).backgroundColor;
    const clone = carouselLayer.cloneNode(true) as HTMLElement;
    const curImg = clone.querySelector('.slot-cur img') as HTMLElement | null;
    if (curImg) curImg.style.opacity = '0';
    const hasGridUnderneath = Boolean(
      document.querySelector('.album-overlay .photo-grid')
    );
    return { html: clone.outerHTML, bg, hasGridUnderneath };
  }

  const albumOverlay = el.closest('.album-overlay') as HTMLElement | null;
  if (albumOverlay) {
    const bg =
      getComputedStyle(albumOverlay).backgroundImage ||
      getComputedStyle(albumOverlay).backgroundColor;
    const clone = albumOverlay.cloneNode(true) as HTMLElement;
    clone.querySelectorAll(`[data-flight-id]`).forEach((node) => {
      const h = node as HTMLElement;
      if (h.getAttribute('data-flight-id') === el.getAttribute('data-flight-id')) {
        h.style.opacity = '0';
      }
    });
    return { html: clone.outerHTML, bg, hasGridUnderneath: false };
  }

  return { hasGridUnderneath: false };
}

export function savePhotoFlight(
  photoId?: string | null,
  url?: string | null,
  explicitFromEl?: HTMLElement | null
) {
  if (!photoId || !url) return;
  const el = explicitFromEl || findPhotoElement(photoId);
  if (!el) return;

  const snap = captureClosingSnapshot(el);

  activeFlight = {
    photoId,
    url,
    from: getElementFlightRect(el),
    fromEl: el,
    backdropHtml: snap.html,
    backdropBg: snap.bg,
    hasGridUnderneath: snap.hasGridUnderneath,
  };

  listeners.forEach((fn) => fn(activeFlight!));
}

export function getActiveFlight(): PhotoFlight | null {
  return activeFlight;
}

export function clearActiveFlight() {
  activeFlight = null;
}

export function subscribeFlightStart(fn: StartListener) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}
