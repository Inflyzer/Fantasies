import { useState, useRef, useEffect, useCallback } from 'react';
import { getComboKey } from './Tree';

const SEP = '|||';

export type CategoryId = 'startups' | 'travel' | 'stories' | 'fantasies';

export const CATEGORIES_META: Record<
  CategoryId,
  {
    id: CategoryId;
    icon: string;
    title: string;
    shortTitle: string;
    createLabel: string;
    themeClass: string;
  }
> = {
  startups: {
    id: 'startups',
    icon: '🏙️',
    title: 'Идеи для стартапов',
    shortTitle: 'Стартапы',
    createLabel: '+ Создать идею',
    themeClass: 'ptheme-startups',
  },
  travel: {
    id: 'travel',
    icon: '🌅',
    title: 'Путешествия и мероприятия',
    shortTitle: 'Путешествия',
    createLabel: '+ Создать маршрут',
    themeClass: 'ptheme-travel',
  },
  stories: {
    id: 'stories',
    icon: '📜',
    title: 'Сюжеты для книг, фильмов и игр',
    shortTitle: 'Сюжеты',
    createLabel: '+ Создать сюжет',
    themeClass: 'ptheme-stories',
  },
  fantasies: {
    id: 'fantasies',
    icon: '🔥',
    title: 'Сексуальные фантазии',
    shortTitle: 'Фантазии',
    createLabel: '+ Создать фантазию',
    themeClass: 'ptheme-fantasies',
  },
};

export const CATEGORY_LIST: CategoryId[] = ['startups', 'travel', 'stories', 'fantasies'];

export function isValidCategory(val: string | null | undefined): val is CategoryId {
  return val === 'startups' || val === 'travel' || val === 'stories' || val === 'fantasies';
}

export type RouteView = 'hub' | 'feed' | 'create' | 'manage' | 'chats' | 'bookmarks' | 'profile';

export interface AppRouteState {
  view: RouteView;
  category: CategoryId;
  path: string[];
  chatKey: string | null;
  profileAuthor: string | null;
  albumMode?: 'grid' | 'carousel' | null;
  albumIndex?: number;
  albumFromGrid?: boolean;
}

export function buildMenuShareUrl(category: CategoryId, path: string[]): string {
  return buildFullUrl({ view: 'feed', category, path, chatKey: null, profileAuthor: null });
}

export function buildChatShareUrl(category: CategoryId, path: string[]): string {
  return buildFullUrl({ view: 'feed', category, path, chatKey: getComboKey(path), profileAuthor: null });
}

export function buildProfileShareUrl(author: string): string {
  return buildFullUrl({ view: 'profile', category: 'fantasies', path: [], chatKey: null, profileAuthor: author });
}

export function buildAlbumShareUrl(author: string, mode: 'grid' | 'carousel', idx = 0): string {
  return buildFullUrl({
    view: 'profile',
    category: 'fantasies',
    path: [],
    chatKey: null,
    profileAuthor: author,
    albumMode: mode,
    albumIndex: idx,
  });
}

function buildFullUrl(state: AppRouteState): string {
  return `${window.location.origin}${window.location.pathname}${buildRouteHash(state)}`;
}

export function parseRouteFromLocation(): AppRouteState {
  const rawHash = window.location.hash.replace(/^#/, '');
  if (!rawHash) {
    return { view: 'hub', category: 'fantasies', path: [], chatKey: null, profileAuthor: null };
  }

  const params = new URLSearchParams(rawHash);
  const rawCat = params.get('cat');
  const category: CategoryId = isValidCategory(rawCat) ? rawCat : 'fantasies';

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

  if (viewParam && ['feed', 'create', 'manage', 'chats', 'bookmarks', 'profile'].includes(viewParam)) {
    return {
      view: viewParam,
      category,
      path: [],
      chatKey: viewParam === 'chats' && chatParam !== null ? chatParam : null,
      profileAuthor: null,
    };
  }

  if (chatParam !== null) {
    if (chatParam === '__GLOBAL__' || chatParam === '') {
      return { view: 'feed', category, path: [], chatKey: '__GLOBAL__', profileAuthor: null };
    }
    const chatPath = chatParam.split(SEP).filter(Boolean);
    return { view: 'feed', category, path: chatPath, chatKey: chatParam, profileAuthor: null };
  }

  const menuParam = params.get('p');
  if (menuParam !== null && menuParam !== '__GLOBAL__') {
    const menuPath = menuParam.split(SEP).filter(Boolean);
    return { view: 'feed', category, path: menuPath, chatKey: null, profileAuthor: null };
  }

  return { view: 'hub', category, path: [], chatKey: null, profileAuthor: null };
}

export function buildRouteHash(state: AppRouteState): string {
  if (state.view === 'hub') {
    return '';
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
  if (state.view === 'chats') {
    if (state.chatKey !== null) {
      return `#v=chats&cat=${state.category}&c=${encodeURIComponent(state.chatKey || '__GLOBAL__')}`;
    }
    return '#v=chats';
  }
  if (state.view === 'create') {
    return `#v=create&cat=${state.category}`;
  }
  if (state.view !== 'feed') {
    return `#v=${encodeURIComponent(state.view)}`;
  }
  if (state.chatKey !== null) {
    return `#cat=${state.category}&c=${encodeURIComponent(state.chatKey || '__GLOBAL__')}`;
  }
  if (state.path.length > 0) {
    return `#cat=${state.category}&p=${encodeURIComponent(getComboKey(state.path))}`;
  }
  return `#v=feed&cat=${state.category}`;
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

export function useShareCopy() {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  const triggerShare = useCallback((url: string, title: string, id = 'default') => {
    shareLink(url, title, () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
      setCopiedId(id);
      timerRef.current = window.setTimeout(() => {
        setCopiedId((prev) => (prev === id ? null : prev));
      }, 2000);
    });
  }, []);

  return {
    copiedId,
    isCopied: (id = 'default') => copiedId === id,
    triggerShare,
  };
}
