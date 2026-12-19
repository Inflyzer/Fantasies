import { useState, useEffect, useRef } from 'react';
import { parseRouteFromLocation, buildRouteHash, type RouteView } from './Link';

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

  const isMainMenu =
    view === 'feed' && path.length === 0 && sharedChatKey === null;

  const stateRef = useRef({
    view,
    path,
    sharedChatKey,
    activeProfileAuthor,
    albumMode,
    isMainMenu,
  });
  stateRef.current = {
    view,
    path,
    sharedChatKey,
    activeProfileAuthor,
    albumMode,
    isMainMenu,
  };

  useEffect(() => {
    const ensureGuard = () => {
      if (!window.history.state?.__inApp) {
        const curUrl =
          window.location.pathname + window.location.search + window.location.hash;
        window.history.pushState({ __inApp: true }, '', curUrl);
      }
    };

    ensureGuard();
    window.addEventListener('pointerdown', ensureGuard, { passive: true });
    return () => window.removeEventListener('pointerdown', ensureGuard);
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
    const base = window.location.pathname + window.location.search;
    const nextUrl = `${base}${nextHash}`;
    const curUrl = window.location.pathname + window.location.search + window.location.hash;

    if (curUrl !== nextUrl || !window.history.state?.__inApp) {
      const prevAlbum = new URLSearchParams(window.location.hash.replace(/^#/, '')).get('album');
      const isSlidingInCarousel =
        view === 'profile' && albumMode === 'carousel' && prevAlbum === 'carousel';

      if (isMainMenu || isSlidingInCarousel) {
        window.history.replaceState({ __inApp: true }, '', nextUrl);
      } else {
        window.history.pushState({ __inApp: true }, '', nextUrl);
      }
    }
  }, [
    view,
    path,
    sharedChatKey,
    activeProfileAuthor,
    albumMode,
    albumIndex,
    albumFromGrid,
    isMainMenu,
  ]);

  useEffect(() => {
    const onPopState = () => {
      const cur = stateRef.current;

      // 1. Главное меню -> всегда показываем плашку выхода
      if (cur.isMainMenu) {
        const base = window.location.pathname + window.location.search;
        window.history.pushState({ __inApp: true }, '', base);
        setExitConfirmOpen(true);
        return;
      }

      // 2. Карусель фото -> всегда переходим в режим плитки
      if (cur.view === 'profile' && cur.albumMode === 'carousel') {
        isPopNavRef.current = true;
        setAlbumMode('grid');
        setAlbumIndex(0);
        setAlbumFromGrid(false);

        const nextHash = buildRouteHash({
          view: 'profile',
          path: [],
          chatKey: null,
          profileAuthor: cur.activeProfileAuthor,
          albumMode: 'grid',
          albumIndex: 0,
          albumFromGrid: false,
        });
        const nextUrl = window.location.pathname + window.location.search + nextHash;
        window.history.replaceState({ __inApp: true }, '', nextUrl);
        return;
      }

      // 3. Плитка фото -> всегда возвращаемся на страницу человека
      if (cur.view === 'profile' && cur.albumMode === 'grid') {
        isPopNavRef.current = true;
        setAlbumMode(null);
        setAlbumIndex(0);
        setAlbumFromGrid(false);

        const nextHash = buildRouteHash({
          view: 'profile',
          path: [],
          chatKey: null,
          profileAuthor: cur.activeProfileAuthor,
          albumMode: null,
        });
        const nextUrl = window.location.pathname + window.location.search + nextHash;
        window.history.replaceState({ __inApp: true }, '', nextUrl);
        return;
      }

      // 4. Остальные переходы -> идём туда, откуда пришли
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

      if (!window.history.state?.__inApp) {
        const targetUrl =
          window.location.pathname +
          window.location.search +
          buildRouteHash(next);
        window.history.pushState({ __inApp: true }, '', targetUrl);
      }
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

  const resetToView = (nextView: RouteView) => {
    setView(nextView);
    setPath([]);
    setSharedChatKey(null);
    setBranchPrefix([]);
    setProfileAuthor(nextView === 'profile' ? displayName : null);
    setAlbumMode(null);
    setAlbumIndex(0);
    setAlbumFromGrid(false);
  };

  return {
    view,
    setView,
    path,
    setPath,
    sharedChatKey,
    setSharedChatKey,
    activeProfileAuthor,
    setProfileAuthor,
    albumMode,
    setAlbumMode,
    albumIndex,
    setAlbumIndex,
    albumFromGrid,
    setAlbumFromGrid,
    branchPrefix,
    setBranchPrefix,
    exitConfirmOpen,
    handleStayInApp,
    resetToView,
  };
}
