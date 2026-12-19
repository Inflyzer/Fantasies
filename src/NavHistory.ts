import { buildRouteHash, type AppRouteState } from './Link';

export function getBaseUrl(): string {
  return window.location.pathname + window.location.search;
}

export function resetHistoryToMain() {
  const base = getBaseUrl();
  window.history.replaceState(null, '', base);
  window.history.pushState({ __inApp: true }, '', base);
}

export function setHardProfileHistory(
  author: string,
  mode: 'grid' | 'carousel' | null,
  idx = 0,
  fromGrid = false
) {
  const base = getBaseUrl();
  const pageUrl = `${base}${buildRouteHash({
    view: 'profile',
    path: [],
    chatKey: null,
    profileAuthor: author,
    albumMode: null,
  })}`;
  const gridUrl = `${base}${buildRouteHash({
    view: 'profile',
    path: [],
    chatKey: null,
    profileAuthor: author,
    albumMode: 'grid',
  })}`;
  const carouselUrl = `${base}${buildRouteHash({
    view: 'profile',
    path: [],
    chatKey: null,
    profileAuthor: author,
    albumMode: 'carousel',
    albumIndex: idx,
    albumFromGrid: fromGrid,
  })}`;

  window.history.replaceState(null, '', base);
  window.history.pushState({ __inApp: true }, '', base);
  window.history.pushState({ __inApp: true }, '', pageUrl);

  if (mode === 'grid') {
    window.history.pushState({ __inApp: true }, '', gridUrl);
  } else if (mode === 'carousel') {
    window.history.pushState({ __inApp: true }, '', gridUrl);
    window.history.pushState({ __inApp: true }, '', carouselUrl);
  }
}

export function initDirectLinkHistory(init: AppRouteState, displayName: string): boolean {
  const base = getBaseUrl();
  const curUrl = base + window.location.hash;

  if (init.view === 'profile') {
    setHardProfileHistory(
      init.profileAuthor || displayName,
      init.albumMode ?? null,
      init.albumIndex ?? 0,
      init.albumFromGrid ?? false
    );
    return true;
  }

  if (init.view === 'feed' && init.chatKey !== null) {
    const menuUrl = `${base}${buildRouteHash({
      view: 'feed',
      path: init.path,
      chatKey: null,
      profileAuthor: null,
    })}`;
    window.history.replaceState(null, '', base);
    window.history.pushState({ __inApp: true }, '', base);
    window.history.pushState({ __inApp: true }, '', menuUrl);
    window.history.pushState({ __inApp: true }, '', curUrl);
    return true;
  }

  if (init.view === 'feed' && init.path.length > 0) {
    window.history.replaceState(null, '', base);
    window.history.pushState({ __inApp: true }, '', base);
    window.history.pushState({ __inApp: true }, '', curUrl);
    return true;
  }

  return false;
}
