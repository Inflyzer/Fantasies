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

  // Флаг того, что пользователь зашёл по прямой ссылке
  const isDirectLinkRef = useRef(
    initialRoute.view === 'profile' ||
      initialRoute.chatKey !== null ||
      initialRoute.path.length > 0
  );

  const isPopNavRef = useRef(false);

  const activeProfileAuthor =
    view === 'profile' ? profileAuthor || displayName || null : null;

  const stateRef = useRef({ view, albumMode, activeProfileAuthor, path, sharedChatKey });
  stateRef.current = { view, albumMode, activeProfileAuthor, path, sharedChatKey };

  // При входе по прямой ссылке держим 1 барьер в истории без накопления лишних ступенек
  useEffect(() => {
    if (isDirectLinkRef.current) {
      const base = getBaseUrl();
      const curUrl = base + window.location.hash;
      window.history.replaceState(null, '', base);
      window.history.pushState({ __inApp: true }, '', curUrl);
    }
  }, []);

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
      if (view === 'profile' || isDirectLinkRef.current) {
        window.history.replaceState({ __inApp: true }, '', nextUrl);
      } else {
        window.history.pushState({ __inApp: true }, '', nextUrl);
      }
    }
  }, [view, path, sharedChatKey, activeProfileAuthor, albumMode, albumIndex, albumFromGrid]);

  const goMainMenu = () => {
    isDirectLinkRef.current = false;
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

      // 1. Карусель -> жёсткий код на плитку
      if (cur.view === 'profile' && cur.albumMode === 'carousel') {
        window.history.pushState({ __inApp: true }, '', window.location.href);
        setAlbumMode('grid');
        setAlbumIndex(0);
        setAlbumFromGrid(false);
        return;
      }

      // 2. Плитка -> жёсткий код на страницу человека
      if (cur.view === 'profile' && cur.albumMode === 'grid') {
        window.history.pushState({ __inApp: true }, '', window.location.href);
        setAlbumMode(null);
        setAlbumIndex(0);
        setAlbumFromGrid(false);
        return;
      }

      // 3. Страница человека -> жёсткий код в главное меню
      if (cur.view === 'profile') {
        goMainMenu();
        return;
      }

      // 4. Вход по прямой ссылке:
      if (isDirectLinkRef.current) {
        // Прямая ссылка на чат -> жёсткий код в меню этой фантазии
        if (cur.view === 'feed' && cur.sharedChatKey !== null) {
          window.history.pushState({ __inApp: true }, '', window.location.href);
          setSharedChatKey(null);
          return;
        }
        // Прямая ссылка на меню фантазии -> жёсткий код в главное меню
        if (cur.view === 'feed' && cur.path.length > 0) {
          goMainMenu();
          return;
        }
      }

      // 5. Корень главного меню -> плашка выхода
      if (!e.state?.__inApp) {
        setExitConfirmOpen(true);
        return;
      }

      // 6. Обычный стек для остальных переходов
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
    isDirectLinkRef.current = false;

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
    setPath: (nextPath: string[]) => {
      if (nextPath.length === 0) {
        goMainMenu();
        return;
      }
      // Если пошли дальше по ветке после прямой ссылки — включаем обычный стек шагов
      if (isDirectLinkRef.current && nextPath.length > path.length) {
        isDirectLinkRef.current = false;
      }
      setPath(nextPath);
    },
    sharedChatKey,
    setSharedChatKey,
    openBookmarkBranch: (words: string[]) => {
      isDirectLinkRef.current = false;
      setExitConfirmOpen(false);
      setView('feed');
      setSharedChatKey(null);
      setPath(words);
    },
    startBranchCreation: (prefix: string[]) => {
      isDirectLinkRef.current = false;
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
