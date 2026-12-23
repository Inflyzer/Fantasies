export interface HeroRect {
  left: number;
  top: number;
  width: number;
  height: number;
  isCircle?: boolean;
}

export interface ClosingFlight {
  url: string;
  from: HeroRect;
  to: HeroRect;
}

export function measureHeroCircle(idx: number): HeroRect | null {
  const candidates = Array.from(
    document.querySelectorAll(`[data-hero-photo-idx="${idx}"]`)
  ) as HTMLElement[];
  const target = candidates[candidates.length - 1] || candidates[0];
  if (!target) return null;
  const r = target.getBoundingClientRect();
  if (r.width <= 0 || r.height <= 0) return null;
  return { left: r.left, top: r.top, width: r.width, height: r.height, isCircle: true };
}

export function measureGridTile(photoId?: string): HeroRect | null {
  if (!photoId) return null;
  const el = document.querySelector(`[data-photo-id="${photoId}"]`) as HTMLElement | null;
  if (!el) return null;
  const r = el.getBoundingClientRect();
  if (r.width <= 0 || r.height <= 0) return null;
  return { left: r.left, top: r.top, width: r.width, height: r.height, isCircle: false };
}

export function measureStageRect(): HeroRect | null {
  const el = document.querySelector('.album-carousel-stage') as HTMLElement | null;
  if (!el) return null;
  const r = el.getBoundingClientRect();
  if (r.width <= 0 || r.height <= 0) return null;
  return { left: r.left, top: r.top, width: r.width, height: r.height, isCircle: false };
}
