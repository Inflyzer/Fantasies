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
  mode: 'grid' | 'carousel' | null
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

  window.history.replaceState(null, '', base);
  window.history.pushState({ __inApp: true }, '', base);
  window.history.pushState({ __inApp: true }, '', pageUrl);

  if (mode === 'grid') {
    window.history.pushState({ __inApp: true }, '', gridUrl);
  }
}

export function initDirectLinkHistory(init: AppRouteState, displayName: string): boolean {
  const base = getBaseUrl();
  const curUrl = base + window.location.hash;

  if (init.view === 'profile') {
    const author = init.profileAuthor || displayName;
    if (init.albumMode === 'carousel') {
      setHardProfileHistory(author, null);
      window.history.pushState({ __inApp: true }, '', curUrl);
    } else {
      setHardProfileHistory(author, init.albumMode ?? null);
    }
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
