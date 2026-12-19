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

  // Следим за актуальным состоянием внутри обработчика системной кнопки "Назад"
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

  // Всегда держим в истории "барьер" выше начальной точки,
  // чтобы системная кнопка "Назад" ловилась нашим кодом и не выкидывала из приложения молча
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

  // Синхронизируем адресную строку при переходах внутри приложения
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
      // В главном меню или при листании фото в карусели не копим лишние шаги истории
      if (isMainMenu || albumMode === 'carousel') {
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

  // Перехватываем системную кнопку "Назад"
  useEffect(() => {
    const onPopState = () => {
      const cur = stateRef.current;

      // Исключение 1: В главном меню кнопка "Назад" всегда ведёт только к плашке выхода
      if (cur.isMainMenu) {
        const base = window.location.pathname + window.location.search;
        window.history.pushState({ __inApp: true }, '', base);
        setExitConfirmOpen(true);
        return;
      }

      // Исключение 2: В карусели фото кнопка "Назад" всегда ведёт в режим плитки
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
        window.history.pushState({ __inApp: true }, '', nextUrl);
        return;
      }

      // Исключение 3: В режиме плитки кнопка "Назад" всегда ведёт на страницу человека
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
        window.history.pushState({ __inApp: true }, '', nextUrl);
        return;
      }

      // Для всех остальных экранов возвращаемся туда, откуда пришли
      setExitConfirmOpen(false);
      isPopNavRef.current = true;
      const next = parseRouteFromLocation();

      // Если история дошла до корневого состояния без метки __inApp — возвращаем в главное меню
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
