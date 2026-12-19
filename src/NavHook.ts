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

  // Стандартный алгоритм: при касании экрана держим ровно 1 ступеньку __inApp над корнем
  useEffect(() => {
    const armEntry = () => {
      if (!window.history.state?.__inApp) {
        window.history.pushState({ __inApp: true }, '', window.location.href);
      }
    };

    window.addEventListener('pointerdown', armEntry, { passive: true });
    return () => window.removeEventListener('pointerdown', armEntry);
  }, []);

  // Обновляем адрес в строке через replaceState — история браузера вообще не раздувается!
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

  // Перехват системной кнопки "Назад"
  useEffect(() => {
    const onPopState = () => {
      const cur = stackRef.current[stackRef.current.length - 1];
      const isMainMenu =
        cur.view === 'feed' && cur.path.length === 0 && cur.chatKey === null;

      // 1. В главном меню -> открываем плашку выхода (и НЕ толкаем историю вперёд!)
      if (isMainMenu) {
        setExitConfirmOpen(true);
        return;
      }

      // 2. На любом другом экране -> возвращаем барьер __inApp на место и откатываем наш стек на 1 шаг
      const curUrl =
        window.location.pathname + window.location.search + window.location.hash;
      window.history.pushState({ __inApp: true }, '', curUrl);

      setExitConfirmOpen(false);
      setStack((prev) => popNavStack(prev, displayNameRef.current));
    };

    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const handleStayInApp = () => {
    if (!window.history.state?.__inApp) {
      window.history.pushState({ __inApp: true }, '', window.location.href);
    }
    setExitConfirmOpen(false);
  };

  const setPath = (nextPath: string[]) => {
    setExitConfirmOpen(false);
    setStack((prev) => {
      // В главном меню — полный сброс стека!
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

  // При переключении режимов альбома жёстко строим цепочку: [..., Страница, Плитка, (Карусель)]
  const updateAlbum = (mode: 'grid' | 'carousel' | null, idx: number, fromGrid: boolean) => {
    setExitConfirmOpen(false);
    setStack((prev) => {
      const cur = prev[prev.length - 1];
      if (cur.view !== 'profile') return prev;

      // Отрезаем все старые шаги альбома, оставляя только саму страницу человека
      const withoutAlbum = prev.filter(
        (e) => !(e.view === 'profile' && e.profileAuthor === cur.profileAuthor && e.albumMode !== null)
      );
      const pageEntry = makeProfileEntry(cur.profileAuthor, null);
      const baseStack =
        withoutAlbum.length > 0 &&
        withoutAlbum[withoutAlbum.length - 1].view === 'profile' &&
        withoutAlbum[withoutAlbum.length - 1].profileAuthor === cur.profileAuthor
          ? [...withoutAlbum.slice(0, -1), pageEntry]
          : [...withoutAlbum, pageEntry];

      if (mode === null) {
        return baseStack;
      }
      if (mode === 'grid') {
        return [...baseStack, makeProfileEntry(cur.profileAuthor, 'grid', 0, false)];
      }
      // Карусель: под ней ВСЕГДА лежит плитка, а под плиткой — страница человека
      return [
        ...baseStack,
        makeProfileEntry(cur.profileAuthor, 'grid', 0, false),
        makeProfileEntry(cur.profileAuthor, 'carousel', idx, fromGrid),
      ];
    });
  };

  const resetToView = (nextView: RouteView) => {
    setExitConfirmOpen(false);
    const me = displayNameRef.current;

    setStack((prev) => {
      const cur = prev[prev.length - 1];

      // Главное меню -> полный сброс истории!
      if (nextView === 'feed') {
        return [makeFeedEntry()];
      }

      // Моя страница -> сохраняем точку входа, обрезаем хвосты альбома
      if (nextView === 'profile') {
        if (cur.view === 'profile' && (cur.profileAuthor || me) === me) {
          const withoutAlbum = prev.filter(
            (e) => !(e.view === 'profile' && (e.profileAuthor || me) === me && e.albumMode !== null)
          );
          return withoutAlbum.length > 0 ? withoutAlbum : [makeFeedEntry(), makeProfileEntry(me || null)];
        }
        return [...prev, makeProfileEntry(me || null)];
      }

      // Мои чаты / Мои закладки / Мои фантазии -> под ними всегда [Главное меню, Моя страница]
      if (nextView === 'chats' || nextView === 'bookmarks' || nextView === 'manage') {
        return [
          makeFeedEntry(),
          makeProfileEntry(me || null),
          { ...makeFeedEntry(), view: nextView },
        ];
      }

      // Создать фантазию -> оставляем предыдущий экран, чтобы "Назад" вернул туда, откуда пришёл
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
