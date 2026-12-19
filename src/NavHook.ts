import { useState, useEffect, useRef } from 'react';
import { buildRouteHash, type RouteView } from './Link';
import {
  buildInitialStack,
  makeFeedEntry,
  makeProfileEntry,
  popNavStack,
  type NavEntry,
} from './NavRules';

export function useAppNavigation(displayName: string) {
  const [stack, setStack] = useState<NavEntry[]>(() => buildInitialStack());
  const [exitConfirmOpen, setExitConfirmOpen] = useState(false);

  const stackRef = useRef(stack);
  stackRef.current = stack;

  const displayNameRef = useRef(displayName);
  displayNameRef.current = displayName;

  const current = stack[stack.length - 1];
  const {
    view,
    path,
    chatKey: sharedChatKey,
    profileAuthor,
    albumMode,
    albumIndex,
    albumFromGrid,
    branchPrefix,
  } = current;

  const activeProfileAuthor =
    view === 'profile' ? profileAuthor || displayName || null : null;

  // Ставим барьер в истории ТОЛЬКО при реальном касании экрана (жесте пользователя),
  // иначе мобильный Chrome игнорирует автоматический pushState и закрывает вкладку
  useEffect(() => {
    const armOnUserGesture = () => {
      if (!window.history.state?.__inAppGuard) {
        const curUrl =
          window.location.pathname + window.location.search + window.location.hash;
        window.history.pushState({ __inAppGuard: true }, '', curUrl);
      }
    };

    window.addEventListener('pointerdown', armOnUserGesture, { passive: true });
    window.addEventListener('touchstart', armOnUserGesture, { passive: true });
    window.addEventListener('keydown', armOnUserGesture);

    return () => {
      window.removeEventListener('pointerdown', armOnUserGesture);
      window.removeEventListener('touchstart', armOnUserGesture);
      window.removeEventListener('keydown', armOnUserGesture);
    };
  }, []);

  useEffect(() => {
    const nextHash = buildRouteHash({
      view,
      path,
      chatKey: sharedChatKey,
      profileAuthor: activeProfileAuthor,
      albumMode,
      albumIndex,
      albumFromGrid,
    });
    const base = window.location.pathname + window.location.search;
    const nextUrl = `${base}${nextHash}`;
    const curUrl = window.location.pathname + window.location.search + window.location.hash;

    if (curUrl !== nextUrl) {
      window.history.replaceState(window.history.state, '', nextUrl);
    }
  }, [view, path, sharedChatKey, activeProfileAuthor, albumMode, albumIndex, albumFromGrid]);

  useEffect(() => {
    const onPopState = () => {
      const cur = stackRef.current[stackRef.current.length - 1];

      // В главном меню показываем плашку выхода и не трогаем историю,
      // чтобы второе нажатие "Назад" выпустило из приложения
      if (cur.view === 'feed' && cur.path.length === 0 && cur.chatKey === null) {
        setExitConfirmOpen(true);
        return;
      }

      setExitConfirmOpen(false);
      setStack((prev) => popNavStack(prev, displayNameRef.current));
    };

    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const handleStayInApp = () => {
    const curUrl =
      window.location.pathname + window.location.search + window.location.hash;
    if (!window.history.state?.__inAppGuard) {
      window.history.pushState({ __inAppGuard: true }, '', curUrl);
    }
    setExitConfirmOpen(false);
  };

  const setPath = (nextPath: string[]) => {
    setExitConfirmOpen(false);
    setStack((prev) => {
      if (nextPath.length === 0) return [makeFeedEntry()];

      const cur = prev[prev.length - 1];
      const below = prev[prev.length - 2];

      if (
        cur.view === 'feed' &&
        cur.chatKey === null &&
        nextPath.length === cur.path.length - 1 &&
        nextPath.every((w, i) => w === cur.path[i])
      ) {
        if (
          below &&
          below.view === 'feed' &&
          below.chatKey === null &&
          below.path.length === nextPath.length &&
          below.path.every((w, i) => w === nextPath[i])
        ) {
          return prev.slice(0, -1);
        }
        return [...prev.slice(0, -1), { ...cur, path: nextPath }];
      }

      return [...prev, makeFeedEntry(nextPath, null)];
    });
  };

  const setSharedChatKey = (key: string | null) => {
    setExitConfirmOpen(false);
    setStack((prev) => {
      const cur = prev[prev.length - 1];
      if (key === null) {
        if (cur.view === 'feed' && cur.chatKey !== null) {
          const below = prev[prev.length - 2];
          if (below && below.view === 'chats') return prev.slice(0, -1);
          return [...prev.slice(0, -1), { ...cur, chatKey: null }];
        }
        return prev;
      }

      const chatWords = key === '__GLOBAL__' ? [] : key.split('|||').filter(Boolean);
      const targetPath = cur.view === 'feed' && cur.chatKey === null ? cur.path : chatWords;
      return [...prev, makeFeedEntry(targetPath, key)];
    });
  };

  const openBookmarkBranch = (words: string[]) => {
    setExitConfirmOpen(false);
    setStack((prev) => [...prev, makeFeedEntry(words, null)]);
  };

  const startBranchCreation = (prefix: string[]) => {
    setExitConfirmOpen(false);
    setStack((prev) => [
      ...prev,
      { ...makeFeedEntry(), view: 'create', branchPrefix: prefix },
    ]);
  };

  const updateAlbum = (mode: 'grid' | 'carousel' | null, idx: number, fromGrid: boolean) => {
    setExitConfirmOpen(false);
    setStack((prev) => {
      const cur = prev[prev.length - 1];
      if (cur.view !== 'profile') return prev;
      return [
        ...prev.slice(0, -1),
        { ...cur, albumMode: mode, albumIndex: idx, albumFromGrid: fromGrid },
      ];
    });
  };

  const resetToView = (nextView: RouteView) => {
    setExitConfirmOpen(false);
    const me = displayNameRef.current;

    setStack((prev) => {
      const cur = prev[prev.length - 1];

      if (nextView === 'feed') return [makeFeedEntry()];

      if (nextView === 'profile') {
        if (cur.view === 'profile' && (cur.profileAuthor || me) === me && cur.albumMode === null) {
          return prev;
        }
        if (cur.view === 'profile' && (cur.profileAuthor || me) === me) {
          return [
            ...prev.slice(0, -1),
            { ...cur, albumMode: null, albumIndex: 0, albumFromGrid: false },
          ];
        }
        return [...prev, makeProfileEntry(me || null)];
      }

      return [...prev, { ...makeFeedEntry(), view: nextView }];
    });
  };

  return {
    view,
    setView: resetToView,
    path,
    setPath,
    sharedChatKey,
    setSharedChatKey,
    openBookmarkBranch,
    startBranchCreation,
    activeProfileAuthor,
    setProfileAuthor: (author: string | null) =>
      setStack((prev) => [...prev.slice(0, -1), { ...prev[prev.length - 1], profileAuthor: author }]),
    albumMode,
    setAlbumMode: (mode: 'grid' | 'carousel' | null) => updateAlbum(mode, albumIndex, albumFromGrid),
    albumIndex,
    setAlbumIndex: (idx: number) => updateAlbum(albumMode, idx, albumFromGrid),
    albumFromGrid,
    setAlbumFromGrid: (fromGrid: boolean) => updateAlbum(albumMode, albumIndex, fromGrid),
    updateAlbum,
    branchPrefix,
    setBranchPrefix: (prefix: string[]) =>
      setStack((prev) => [...prev.slice(0, -1), { ...prev[prev.length - 1], branchPrefix: prefix }]),
    exitConfirmOpen,
    handleStayInApp,
    resetToView,
  };
}
