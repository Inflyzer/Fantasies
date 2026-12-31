import { type CategoryId, type RouteView } from './Types';
import { isValidCategory } from './Catalog';
import { getComboKey, isCategoryRootKey } from './Tree';

const SEP = '|||';

export interface AppRouteState {
  view: RouteView;
  category?: CategoryId;
  path: string[];
  chatKey: string | null;
  profileAuthor: string | null;
  directPeer?: string | null;
  albumMode?: 'grid' | 'carousel' | null;
  albumIndex?: number;
  albumFromGrid?: boolean;
}

function buildFullUrl(state: AppRouteState): string {
  return `${window.location.origin}${window.location.pathname}${buildRouteHash(state)}`;
}

export function buildMenuShareUrl(category: CategoryId, path: string[]): string {
  return buildFullUrl({ view: 'feed', category, path, chatKey: null, profileAuthor: null });
}

export function buildChatShareUrl(category: CategoryId, path: string[]): string {
  return buildFullUrl({ view: 'feed', category, path, chatKey: getComboKey(path, category), profileAuthor: null });
}

export function buildProfileShareUrl(author: string): string {
  return buildFullUrl({ view: 'profile', path: [], chatKey: null, profileAuthor: author });
}

export function buildAlbumShareUrl(author: string, mode: 'grid' | 'carousel', idx = 0): string {
  return buildFullUrl({
    view: 'profile',
    path: [],
    chatKey: null,
    profileAuthor: author,
    albumMode: mode,
    albumIndex: idx,
  });
}

export function parseRouteFromLocation(): AppRouteState {
  const rawHash = window.location.hash.replace(/^#/, '');
  if (!rawHash) {
    return { view: 'hub', category: 'fantasies', path: [], chatKey: null, profileAuthor: null };
  }

  const params = new URLSearchParams(rawHash);
  const catRaw = params.get('cat');
  const category: CategoryId = isValidCategory(catRaw) ? catRaw : 'fantasies';

  const userParam = params.get('u');
  if (userParam && userParam.trim()) {
    const albumParam = params.get('album');
    const albumMode =
      albumParam === 'carousel' ? 'carousel' : albumParam === 'grid' ? 'grid' : null;
    const albumIndex = Math.max(0, parseInt(params.get('idx') || '0', 10) || 0);
    const albumFromGrid = params.get('from') === 'grid';

    return {
      view: 'profile',
      category,
      path: [],
      chatKey: null,
      profileAuthor: userParam.trim(),
      albumMode,
      albumIndex,
      albumFromGrid,
    };
  }

  const viewParam = params.get('v') as RouteView | null;
  const chatParam = params.get('c');

  if (viewParam === 'direct') {
    const dmParam = params.get('dm');
    return {
      view: 'direct',
      category,
      path: [],
      chatKey: null,
      profileAuthor: null,
      directPeer: dmParam && dmParam.trim() ? dmParam.trim() : null,
    };
  }

  if (viewParam && ['feed', 'create', 'manage', 'chats', 'bookmarks', 'ready', 'profile'].includes(viewParam)) {
    return {
      view: viewParam,
      category,
      path: [],
      chatKey: (viewParam === 'chats' || viewParam === 'ready') && chatParam !== null ? chatParam : null,
      profileAuthor: null,
    };
  }

  if (chatParam !== null) {
    if (chatParam === '__GLOBAL__' || isCategoryRootKey(chatParam) || chatParam === '') {
      const targetCat: CategoryId = isValidCategory(chatParam) ? chatParam : category;
      return { view: 'feed', category: targetCat, path: [], chatKey: targetCat, profileAuthor: null };
    }
    return { view: 'feed', category, path: chatParam.split(SEP).filter(Boolean), chatKey: chatParam, profileAuthor: null };
  }

  const menuParam = params.get('p');
  if (menuParam !== null && menuParam !== '__GLOBAL__' && !isCategoryRootKey(menuParam)) {
    return { view: 'feed', category, path: menuParam.split(SEP).filter(Boolean), chatKey: null, profileAuthor: null };
  }

  return { view: 'hub', category, path: [], chatKey: null, profileAuthor: null };
}

export function buildRouteHash(state: AppRouteState): string {
  const cat = state.category || 'fantasies';
  if (state.view === 'hub') return '';
  if (state.view === 'direct') {
    return state.directPeer ? `#v=direct&dm=${encodeURIComponent(state.directPeer)}` : `#v=direct`;
  }
  if (state.view === 'profile' && state.profileAuthor) {
    const params = new URLSearchParams();
    params.set('u', state.profileAuthor);
    if (state.albumMode) {
      params.set('album', state.albumMode);
      if (state.albumMode === 'carousel') {
        if ((state.albumIndex || 0) > 0) params.set('idx', String(state.albumIndex));
        if (state.albumFromGrid) params.set('from', 'grid');
      }
    }
    return `#${params.toString()}`;
  }
  if (state.view === 'chats' || state.view === 'ready') {
    return state.chatKey !== null
      ? `#v=${encodeURIComponent(state.view)}&cat=${encodeURIComponent(cat)}&c=${encodeURIComponent(state.chatKey || cat)}`
      : `#v=${encodeURIComponent(state.view)}`;
  }
  if (state.view !== 'feed') {
    return `#v=${encodeURIComponent(state.view)}&cat=${encodeURIComponent(cat)}`;
  }
  if (state.chatKey !== null) {
    return `#cat=${encodeURIComponent(cat)}&c=${encodeURIComponent(state.chatKey || cat)}`;
  }
  if (state.path.length > 0) {
    return `#cat=${encodeURIComponent(cat)}&p=${encodeURIComponent(getComboKey(state.path, cat))}`;
  }
  return `#v=feed&cat=${encodeURIComponent(cat)}`;
}
