import { getComboKey } from './Tree';

const SEP = '|||';

export type RouteView = 'feed' | 'create' | 'manage' | 'chats' | 'bookmarks' | 'profile';

export interface AppRouteState {
  view: RouteView;
  path: string[];
  chatKey: string | null;
  profileAuthor: string | null;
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

export function buildProfileShareUrl(author: string): string {
  const base = window.location.origin + window.location.pathname;
  return `${base}#u=${encodeURIComponent(author)}`;
}

export function parseRouteFromLocation(): AppRouteState {
  const rawHash = window.location.hash.replace(/^#/, '');
  if (!rawHash) {
    return { view: 'feed', path: [], chatKey: null, profileAuthor: null };
  }

  const params = new URLSearchParams(rawHash || window.location.search);

  const userParam = params.get('u');
  if (userParam && userParam.trim()) {
    return { view: 'profile', path: [], chatKey: null, profileAuthor: userParam.trim() };
  }

  const viewParam = params.get('v') as RouteView | null;
  if (viewParam && ['create', 'manage', 'chats', 'bookmarks', 'profile'].includes(viewParam)) {
    return { view: viewParam, path: [], chatKey: null, profileAuthor: null };
  }

  const chatParam = params.get('c');
  if (chatParam !== null) {
    if (chatParam === '__GLOBAL__' || chatParam === '') {
      return { view: 'feed', path: [], chatKey: '__GLOBAL__', profileAuthor: null };
    }
    const chatPath = chatParam.split(SEP).filter(Boolean);
    return { view: 'feed', path: chatPath, chatKey: chatParam, profileAuthor: null };
  }

  const menuParam = params.get('p');
  if (menuParam !== null && menuParam !== '__GLOBAL__') {
    const menuPath = menuParam.split(SEP).filter(Boolean);
    return { view: 'feed', path: menuPath, chatKey: null, profileAuthor: null };
  }

  return { view: 'feed', path: [], chatKey: null, profileAuthor: null };
}

export function buildRouteHash(state: AppRouteState): string {
  if (state.view === 'profile' && state.profileAuthor) {
    const curHash = window.location.hash.replace(/^#/, '');
    const curParams = new URLSearchParams(curHash);
    if (curParams.get('u') === state.profileAuthor && curParams.get('album')) {
      return `#${curParams.toString()}`;
    }
    return `#u=${encodeURIComponent(state.profileAuthor)}`;
  }
  if (state.view !== 'feed') {
    return `#v=${encodeURIComponent(state.view)}`;
  }
  if (state.chatKey !== null) {
    return `#c=${encodeURIComponent(state.chatKey || '__GLOBAL__')}`;
  }
  if (state.path.length > 0) {
    return `#p=${encodeURIComponent(getComboKey(state.path))}`;
  }
  return '';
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
