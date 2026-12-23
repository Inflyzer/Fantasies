import { useState, useRef, useEffect, useCallback } from 'react';
import { getComboKey } from './Tree';

const SEP = '|||';

export type RouteView = 'hub' | 'feed' | 'create' | 'manage' | 'chats' | 'bookmarks' | 'profile';

export interface AppRouteState {
  view: RouteView;
  path: string[];
  chatKey: string | null;
  profileAuthor: string | null;
  albumMode?: 'grid' | 'carousel' | null;
  albumIndex?: number;
  albumFromGrid?: boolean;
}

export function buildMenuShareUrl(path: string[]): string {
  const base = window.location.origin + window.location.pathname;
  if (path.length === 0) return `${base}#v=feed`;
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

export function buildAlbumShareUrl(author: string, mode: 'grid' | 'carousel', idx = 0): string {
  const base = window.location.origin + window.location.pathname;
  const params = new URLSearchParams();
  params.set('u', author);
  params.set('album', mode);
  if (mode === 'carousel' && idx > 0) params.set('idx', String(idx));
  return `${base}#${params.toString()}`;
}

export function parseRouteFromLocation(): AppRouteState {
  const rawHash = window.location.hash.replace(/^#/, '');
  if (!rawHash) {
    return { view: 'hub', path: [], chatKey: null, profileAuthor: null };
  }

  const params = new URLSearchParams(rawHash || window.location.search);

  const userParam = params.get('u');
  if (userParam && userParam.trim()) {
    const albumParam = params.get('album');
    const albumMode =
      albumParam === 'carousel' ? 'carousel' : albumParam === 'grid' ? 'grid' : null;
    const albumIndex = Math.max(0, parseInt(params.get('idx') || '0', 10) || 0);
    const albumFromGrid = params.get('from') === 'grid';

    return {
      view: 'profile',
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
      path: [],
      chatKey: viewParam === 'chats' && chatParam !== null ? chatParam : null,
      profileAuthor: null,
    };
  }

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

  return { view: 'hub', path: [], chatKey: null, profileAuthor: null };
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
      return `#v=chats&c=${encodeURIComponent(state.chatKey || '__GLOBAL__')}`;
    }
    return '#v=chats';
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
  return '#v=feed';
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
