import { useState, useEffect, useRef } from 'react';
import { parseRouteFromLocation, buildRouteHash, type RouteView } from './Link';
import {
  getBaseUrl,
  resetHistoryToMain,
  pushProfileLadder,
  initDirectLinkHistory,
} from './NavHistory';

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

  const isDirectLinkRef = useRef(
    initialRoute.view === 'profile' ||
      initialRoute.chatKey !== null ||
      initialRoute.path.length > 0
  );

  const isPopNavRef = useRef(false);
  const skipSyncRef = useRef(false);

  const activeProfileAuthor =
    view === 'profile' ? profileAuthor || displayName || null : null;

  useEffect(() => {
    if (isDirectLinkRef.current && initDirectLinkHistory(initialRoute, displayName)) {
      skipSyncRef.current = true;
    }
  }, [initialRoute, displayName]);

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
    if (skipSyncRef.current) {
      skipSyncRef.current = false;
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

      if (isCarouselSlide) {
        window.history.replaceState({ __inApp: true }, '', nextUrl);
      } else {
        window.history.pushState({ __inApp: true }, '', nextUrl);
      }
    }
  }, [view, path, sharedChatKey, activeProfileAuthor, albumMode, albumIndex, albumFromGrid]);

  useEffect(() => {
    const onPopState = (e: PopStateEvent) => {
      if (!e.state?.__inApp) {
        setExitConfirmOpen(true);
        return;
      }

      setExitConfirmOpen(false);
      isPopNavRef.current = true;
      const next = parseRouteFromLocation();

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

  const goMainMenu = () => {
    isDirectLinkRef.current = false;
    setExitConfirmOpen(false);
    resetHistoryToMain();
    skipSyncRef.current = true;
    setView('feed');
    setPath([]);
    setSharedChatKey(null);
    setProfileAuthor(null);
    setAlbumMode(null);
    setAlbumIndex(0);
    setAlbumFromGrid(false);
    setBranchPrefix([]);
  };

  const setProfileLadder = (
    author: string,
    mode: 'grid' | 'carousel' | null,
    idx = 0,
    fromGrid = false
  ) => {
    setExitConfirmOpen(false);
    pushProfileLadder(author, mode, idx, fromGrid);
    skipSyncRef.current = true;
    setView('profile');
    setPath([]);
    setSharedChatKey(null);
    setBranchPrefix([]);
    setProfileAuthor(author);
    setAlbumMode(mode);
    setAlbumIndex(idx);
    setAlbumFromGrid(fromGrid);
  };

  const updateAlbum = (mode: 'grid' | 'carousel' | null, idx: number, fromGrid: boolean) => {
    const author = activeProfileAuthor || displayName;
    if (mode === 'carousel' && albumMode === 'carousel') {
      setAlbumIndex(idx);
      setAlbumFromGrid(fromGrid);
      return;
    }
    setProfileLadder(author, mode, idx, fromGrid);
  };

  const resetToView = (nextView: RouteView) => {
    isDirectLinkRef.current = false;
    if (nextView === 'feed') return goMainMenu();
    if (nextView === 'profile') return setProfileLadder(displayName, null, 0, false);

    setExitConfirmOpen(false);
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
      if (nextPath.length === 0) return goMainMenu();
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
