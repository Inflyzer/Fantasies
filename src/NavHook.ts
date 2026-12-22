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
  const pendingReplaceRef = useRef(false);
  const bootDoneRef = useRef(false);

  const activeProfileAuthor =
    view === 'profile' ? profileAuthor || displayName || null : null;

  const isHub = view === 'hub';

  const isHubRef = useRef(isHub);
  isHubRef.current = isHub;

  // Ставим нижнюю страховку: если открыли корень — страхуем выход; если обновили страницу внутри — подкладываем Главное меню под низ
  useEffect(() => {
    if (bootDoneRef.current) return;
    bootDoneRef.current = true;
    const isZeroHub = initialRoute.view === 'hub' && !window.location.hash;

    if (isZeroHub) {
      if (!window.history.state?.__inApp) {
        resetHistoryToMain();
      }
    } else if (!window.history.state?.__inApp) {
      const currentFullUrl = window.location.href;
      resetHistoryToMain();
      window.history.pushState({ __inApp: true }, '', currentFullUrl);
    }
  }, [initialRoute]);

  // Переход на страницу любого пользователя (например, по клику на аватарку в чате)
  useEffect(() => {
    const onOpenProfile = (e: Event) => {
      const author = (e as CustomEvent<string>).detail;
      if (!author) return;
      setExitConfirmOpen(false);
      setView('profile');
      setProfileAuthor(author);
      setAlbumMode(null);
      setAlbumIndex(0);
      setAlbumFromGrid(false);
    };

    window.addEventListener('app:open-profile', onOpenProfile);
    return () => window.removeEventListener('app:open-profile', onOpenProfile);
  }, []);

  // Синхронизация текущего экрана с адресной строкой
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
      const prevAlbum = new URLSearchParams(window.location.hash.replace(/^#/, '')).get('album');
      const isCarouselSlide =
        view === 'profile' && albumMode === 'carousel' && prevAlbum === 'carousel';

      if (isCarouselSlide || pendingReplaceRef.current) {
        pendingReplaceRef.current = false;
        window.history.replaceState({ __inApp: true }, '', nextUrl);
      } else {
        window.history.pushState({ __inApp: true }, '', nextUrl);
      }
    }
  }, [view, path, sharedChatKey, activeProfileAuthor, albumMode, albumIndex, albumFromGrid]);

  // Обработка системной кнопки «Назад»
  useEffect(() => {
    const onPopState = (e: PopStateEvent) => {
      const next = parseRouteFromLocation();
      const nextIsZeroHub = next.view === 'hub' && !window.location.hash;

      if (!e.state?.__inApp && isHubRef.current && nextIsZeroHub) {
        setExitConfirmOpen(true);
        return;
      }

      setExitConfirmOpen(false);
      isPopNavRef.current = true;

      setView(next.view);
      setPath(next.path);
      setSharedChatKey(next.chatKey);
      setProfileAuthor((prev) =>
        next.view === 'profile' ? next.profileAuthor || prev : next.profileAuthor
      );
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

  const goHub = () => {
    setExitConfirmOpen(false);
    setView('hub');
    setPath([]);
    setSharedChatKey(null);
    setProfileAuthor(null);
    setAlbumMode(null);
    setAlbumIndex(0);
    setAlbumFromGrid(false);
    setBranchPrefix([]);
  };

  const goCategoryRoot = () => {
    setExitConfirmOpen(false);
    setView('feed');
    setPath([]);
    setSharedChatKey(null);
    setProfileAuthor(null);
    setAlbumMode(null);
    setAlbumIndex(0);
    setAlbumFromGrid(false);
    setBranchPrefix([]);
  };

  const updateAlbum = (mode: 'grid' | 'carousel' | null, idx: number, fromGrid: boolean) => {
    setExitConfirmOpen(false);

    if (mode === 'grid' && albumMode === 'carousel') {
      if (albumFromGrid) {
        window.history.back();
        return;
      }
      pendingReplaceRef.current = true;
    }

    setAlbumMode(mode);
    setAlbumIndex(idx);
    setAlbumFromGrid(fromGrid);
  };

  const resetToView = (nextView: RouteView) => {
    if (nextView === 'hub') return goHub();
    if (nextView === 'feed') return goCategoryRoot();

    setExitConfirmOpen(false);

    if (nextView === 'profile') {
      const isAlreadyMyPage =
        view === 'profile' &&
        (activeProfileAuthor || '').toLowerCase() === displayName.toLowerCase();

      if (isAlreadyMyPage) {
        if (albumMode !== null) {
          window.history.back();
        }
        return;
      }
    }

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
    setPath: (nextPath: string[]) => (nextPath.length === 0 ? goCategoryRoot() : setPath(nextPath)),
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
