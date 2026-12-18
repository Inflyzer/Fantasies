import { getComboKey } from './Tree';

const SEP = '|||';

export type RouteView = 'feed' | 'create' | 'manage' | 'chats' | 'bookmarks';

export interface AppRouteState {
  view: RouteView;
  path: string[];
  chatKey: string | null;
}

export function buildMenuShareUrl(path: string[]): string {
  const base = window.location.origin + window.location.pathname;
  if (path.length === 0) return base;
  const comboKey = getComboKey(path);
  return `${base}#p=${encodeURIComponent(comboKey)}`;
}

export function buildChatShareUrl(path: string[]): string {
  const base = window.location.origin + window.location.pathname;
  const comboKey = getComboKey(path);
  return `${base}#c=${encodeURIComponent(comboKey)}`;
}

export function parseRouteFromLocation(): AppRouteState {
  const rawHash = window.location.hash.replace(/^#/, '');
  if (!rawHash || rawHash === 'guard' || rawHash === 'home') {
    return { view: 'feed', path: [], chatKey: null };
  }

  const params = new URLSearchParams(rawHash || window.location.search);

  const viewParam = params.get('v') as RouteView | null;
  if (viewParam && ['create', 'manage', 'chats', 'bookmarks'].includes(viewParam)) {
    return { view: viewParam, path: [], chatKey: null };
  }

  const chatParam = params.get('c');
  if (chatParam !== null) {
    if (chatParam === '__GLOBAL__' || chatParam === '') {
      return { view: 'feed', path: [], chatKey: '__GLOBAL__' };
    }
    const chatPath = chatParam.split(SEP).filter(Boolean);
    return { view: 'feed', path: chatPath, chatKey: chatParam };
  }

  const menuParam = params.get('p');
  if (menuParam !== null && menuParam !== '__GLOBAL__') {
    const menuPath = menuParam.split(SEP).filter(Boolean);
    return { view: 'feed', path: menuPath, chatKey: null };
  }

  return { view: 'feed', path: [], chatKey: null };
}

export function syncRouteToUrl(state: AppRouteState, push = true) {
  const base = window.location.pathname + window.location.search;
  let nextUrl = `${base}#home`;

  if (state.view !== 'feed') {
    nextUrl = `${base}#v=${encodeURIComponent(state.view)}`;
  } else if (state.chatKey !== null) {
    nextUrl = `${base}#c=${encodeURIComponent(state.chatKey || '__GLOBAL__')}`;
  } else if (state.path.length > 0) {
    nextUrl = `${base}#p=${encodeURIComponent(getComboKey(state.path))}`;
  }

  const currentUrl = window.location.pathname + window.location.search + window.location.hash;
  if (currentUrl !== nextUrl && window.location.hash !== '#guard') {
    if (push) window.history.pushState({ __appRoute: true }, '', nextUrl);
    else window.history.replaceState({ __appRoute: true }, '', nextUrl);
  }
}

export async function shareLink(url: string, title: string, onCopied?: () => void) {
  if (navigator.share) {
    try {
      await navigator.share({ title, url });
      return;
    } catch {
      return;
    }
  }

  try {
    await navigator.clipboard.writeText(url);
    onCopied?.();
  } catch {
    prompt('Скопируйте ссылку:', url);
  }
}
