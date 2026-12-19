import { useState, useEffect, useRef } from 'react';
import { parseRouteFromLocation, buildRouteHash, type RouteView } from './Link';
import { getBaseUrl, resetHistoryToMain } from './NavHistory';

export function useAppNavigation(displayName: string) {
  const [initialRoute] = useState(() => parseRouteFromLocation());

  const [path, setPath] = useState<string[]>(initialRoute.path);
  const [sharedChatKey, setSharedChatKey] = useState<string | null>(initialRoute.chatKey);
  const [profileAuthor, setProfileAuthor] = useState<string | null>(initialRoute.profileAuthor);
  const [albumMode, setAlbumMode] = useState<'grid' | 'carousel' | null>(
    initialRoute.albumMode ?? null
  );
  const [albumIndex, setAlbumIndex] = useState<number>(initialRoute.albumIndex ?? 0);
  const [albumFromGrid, setAlbumFromGrid] = useState<boolean>(
    initialRoute.albumFromGrid ?? false
  );
  const [branchPrefix, setBranchPrefix] = useState<string[]>([]);
  const [view, setView] = useState<RouteView>(initialRoute.view);
  const [exitConfirmOpen, setExitConfirmOpen] = useState(false);

  const isPopNavRef = useRef(false);

  const activeProfileAuthor =
    view === 'profile' ? profileAuthor || displayName || null : null;

  // Храним актуальное состояние для жёстких правил в обработчике системной кнопки "Назад"
  const stateRef = useRef({ view, albumMode, activeProfileAuthor });
  stateRef.current = { view, albumMode, activeProfileAuthor };

  // При старте по прямой ссылке на ветку/чат подкладываем главное меню в историю
  useEffect(() => {
    const base = getBaseUrl();
    const curUrl = base + window.location.hash;

    if (initialRoute.view === 'feed' && initialRoute.chatKey !== null) {
      const menuUrl = `${base}${buildRouteHash({
        view: 'feed',
        path: initialRoute.path,
        chatKey: null,
        profileAuthor: null,
      })}`;
      window.history.replaceState(null, '', base);
      window.history.pushState({ __inApp: true }, '', base);
      window.history.pushState({ __inApp: true }, '', menuUrl);
      window.history.pushState({ __inApp: true }, '', curUrl);
    } else if (initialRoute.view === 'feed' && initialRoute.path.length > 0) {
      window.history.replaceState(null, '', base);
      window.history.pushState({ __inApp: true }, '', base);
      window.history.pushState({ __inApp: true }, '', curUrl);
    } else if (initialRoute.view === 'profile') {
      window.history.replaceState(null, '', base);
      window.history.pushState({ __inApp: true }, '', curUrl);
    }
  }, [initialRoute]);

  useEffect(() => {
    const armEntry = () => {
      if (!window.history.state?.__inApp) {
        window.history.pushState({ __inApp: true }, '', window.location.href);
      }
    };
    window.addEventListener('pointerdown', armEntry, { passive: true });
    return () => window.removeEventListener('pointerdown', armEntry);
  }, []);

  useEffect(() => {
    if (isPopNavRef.current) {
      isPopNavRef.current = false;
      return;
    }

    const nextHash = buildRouteHash({
      view,
      path,
      chatKey: sharedChatKey,
      profileAuthor: activeProfileAuthor,
      albumMode,
      albumIndex,
      albumFromGrid,
    });
    const base = getBaseUrl();
    const nextUrl = `${base}${nextHash}`;
    const curUrl = base + window.location.hash;

    if (curUrl !== nextUrl || !window.history.state?.__inApp) {
      // Для профиля и альбома не плодим историю — просто обновляем URL (replaceState)
      if (view === 'profile') {
        window.history.replaceState({ __inApp: true }, '', nextUrl);
      } else {
        window.history.pushState({ __inApp: true }, '', nextUrl);
      }
    }
  }, [view, path, sharedChatKey, activeProfileAuthor, albumMode, albumIndex, albumFromGrid]);

  const goMainMenu = () => {
    setExitConfirmOpen(false);
    resetHistoryToMain();
    isPopNavRef.current = true;
    setView('feed');
    setPath([]);
    setSharedChatKey(null);
    setProfileAuthor(null);
    setAlbumMode(null);
    setAlbumIndex(0);
    setAlbumFromGrid(false);
    setBranchPrefix([]);
  };

  useEffect(() => {
    const onPopState = (e: PopStateEvent) => {
      const cur = stateRef.current;

      // Жёсткое правило 1: Карусель -> жёсткий код на плитку (как кнопка "Мои фото")
      if (cur.view === 'profile' && cur.albumMode === 'carousel') {
        window.history.pushState({ __inApp: true }, '', window.location.href);
        setAlbumMode('grid');
        setAlbumIndex(0);
        setAlbumFromGrid(false);
        return;
      }

      // Жёсткое правило 2: Плитка -> жёсткий код на страницу человека
      if (cur.view === 'profile' && cur.albumMode === 'grid') {
        window.history.pushState({ __inApp: true }, '', window.location.href);
        setAlbumMode(null);
        setAlbumIndex(0);
        setAlbumFromGrid(false);
        return;
      }

      // Жёсткое правило 3: Страница человека -> жёсткий код в главное меню
      if (cur.view === 'profile') {
        goMainMenu();
        return;
      }

      // Если дошли до самого низа истории в главном меню -> плашка выхода
      if (!e.state?.__inApp) {
        setExitConfirmOpen(true);
        return;
      }

      // Обычный стек для всех остальных экранов (ветки, чаты, закладки, мои фантазии)
      setExitConfirmOpen(false);
      isPopNavRef.current = true;
      const next = parseRouteFromLocation();

      setView(next.view);
      setPath(next.path);
      setSharedChatKey(next.chatKey);
      setProfileAuthor(next.profileAuthor);
      setAlbumMode(next.albumMode ?? null);
      setAlbumIndex(next.albumIndex ?? 0);
      setAlbumFromGrid(next.albumFromGrid ?? false);
      setBranchPrefix([]);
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

  const updateAlbum = (mode: 'grid' | 'carousel' | null, idx: number, fromGrid: boolean) => {
    setExitConfirmOpen(false);
    setAlbumMode(mode);
    setAlbumIndex(idx);
    setAlbumFromGrid(fromGrid);
  };

  const resetToView = (nextView: RouteView) => {
    if (nextView === 'feed') {
      goMainMenu();
      return;
    }

    setExitConfirmOpen(false);
    if (nextView === 'profile') {
      const base = getBaseUrl();
      window.history.replaceState(null, '', base);
      window.history.pushState({ __inApp: true }, '', base);

      setView('profile');
      setPath([]);
      setSharedChatKey(null);
      setBranchPrefix([]);
      setProfileAuthor(displayName);
      setAlbumMode(null);
      setAlbumIndex(0);
      setAlbumFromGrid(false);
      return;
    }

    setView(nextView);
    setPath([]);
    setSharedChatKey(null);
    setBranchPrefix([]);
    setProfileAuthor(null);
    setAlbumMode(null);
    setAlbumIndex(0);
    setAlbumFromGrid(false);
  };

  return {
    view,
    setView,
    path,
    setPath: (nextPath: string[]) => (nextPath.length === 0 ? goMainMenu() : setPath(nextPath)),
    sharedChatKey,
    setSharedChatKey,
    openBookmarkBranch: (words: string[]) => {
      setExitConfirmOpen(false);
      setView('feed');
      setSharedChatKey(null);
      setPath(words);
    },
    startBranchCreation: (prefix: string[]) => {
      setExitConfirmOpen(false);
      setBranchPrefix(prefix);
      setView('create');
    },
    activeProfileAuthor,
    setProfileAuthor,
    albumMode,
    setAlbumMode: (mode: 'grid' | 'carousel' | null) => updateAlbum(mode, albumIndex, albumFromGrid),
    albumIndex,
    setAlbumIndex: (idx: number) => updateAlbum(albumMode, idx, albumFromGrid),
    albumFromGrid,
    setAlbumFromGrid: (fromGrid: boolean) => updateAlbum(albumMode, albumIndex, fromGrid),
    updateAlbum,
    branchPrefix,
    setBranchPrefix,
    exitConfirmOpen,
    handleStayInApp,
    resetToView,
  };
}
