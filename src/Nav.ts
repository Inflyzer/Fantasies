import { useState, useEffect, useRef, useCallback } from 'react';
import { parseRouteFromLocation, type RouteView } from './Link';
import { type ClosingFlight } from './Flight';
import { useRouteSync } from './Route';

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
  const [closingFlight, setClosingFlight] = useState<ClosingFlight | null>(null);

  const pendingReplaceRef = useRef(false);

  const activeProfileAuthor =
    view === 'profile' ? profileAuthor || displayName || null : null;

  const isHub = view === 'hub';

  const applyPopRoute = useCallback((next: ReturnType<typeof parseRouteFromLocation>) => {
    setExitConfirmOpen(false);
    setView(next.view);
    setPath(next.path);
    setSharedChatKey(next.chatKey);
    if (next.view === 'profile') {
      if (next.profileAuthor) setProfileAuthor(next.profileAuthor);
    } else {
      setProfileAuthor(null);
    }
    setAlbumMode(next.albumMode ?? null);
    setAlbumIndex(next.albumIndex ?? 0);
    setAlbumFromGrid(next.albumFromGrid ?? false);
    setBranchPrefix([]);
  }, []);

  useRouteSync({
    initialRoute,
    view,
    path,
    sharedChatKey,
    activeProfileAuthor,
    albumMode,
    albumIndex,
    albumFromGrid,
    closingFlight,
    isHub,
    pendingReplaceRef,
    setExitConfirmOpen,
    setClosingFlight,
    applyPopRoute,
  });

  useEffect(() => {
    const onOpenProfile = (e: Event) => {
      const author = (e as CustomEvent<string>).detail;
      if (!author) return;
      setExitConfirmOpen(false);
      setClosingFlight(null);
      setView('profile');
      setProfileAuthor(author);
      setAlbumMode(null);
      setAlbumIndex(0);
      setAlbumFromGrid(false);
    };

    window.addEventListener('app:open-profile', onOpenProfile);
    return () => window.removeEventListener('app:open-profile', onOpenProfile);
  }, []);

  const handleStayInApp = () => {
    if (!window.history.state?.__inApp) {
      window.history.pushState({ __inApp: true }, '', window.location.href);
    }
    setExitConfirmOpen(false);
  };

  const goHub = () => {
    setExitConfirmOpen(false);
    setClosingFlight(null);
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
    setClosingFlight(null);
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

    setClosingFlight(null);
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
      setClosingFlight(null);
      setView('feed');
      setSharedChatKey(null);
      setPath(words);
    },
    startBranchCreation: (prefix: string[]) => {
      setExitConfirmOpen(false);
      setClosingFlight(null);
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
    closingFlight,
    clearClosingFlight: () => setClosingFlight(null),
    branchPrefix,
    setBranchPrefix,
    exitConfirmOpen,
    handleStayInApp,
    resetToView,
  };
}
