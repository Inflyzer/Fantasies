import { useState, useEffect, useRef, useCallback } from 'react';
import { type CategoryId, type RouteView } from './Types';
import { parseRouteFromLocation } from './Routes';
import { useRouteSync } from './History';

export function useAppNavigation(displayName: string) {
  const [initialRoute] = useState(() => parseRouteFromLocation());

  const [category, setCategory] = useState<CategoryId>(initialRoute.category || 'fantasies');
  const [path, setPath] = useState<string[]>(initialRoute.path);
  const [sharedChatKey, setSharedChatKey] = useState<string | null>(initialRoute.chatKey);
  const [profileAuthor, setProfileAuthor] = useState<string | null>(initialRoute.profileAuthor);
  const [directPeer, setDirectPeer] = useState<string | null>(initialRoute.directPeer ?? null);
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

  const pendingReplaceRef = useRef(false);

  const activeProfileAuthor =
    view === 'profile' ? profileAuthor || displayName || null : null;

  const isHub = view === 'hub';

  const applyPopRoute = useCallback((next: ReturnType<typeof parseRouteFromLocation>) => {
    setExitConfirmOpen(false);
    setView(next.view);
    setCategory(next.category || 'fantasies');
    setPath(next.path);
    setSharedChatKey(next.chatKey);
    setProfileAuthor(next.view === 'profile' ? next.profileAuthor : null);
    setDirectPeer(next.view === 'direct' ? next.directPeer ?? null : null);
    setAlbumMode(next.albumMode ?? null);
    setAlbumIndex(next.albumIndex ?? 0);
    setAlbumFromGrid(next.albumFromGrid ?? false);
    setBranchPrefix([]);
  }, []);

  useRouteSync({
    initialRoute,
    view,
    category,
    path,
    sharedChatKey,
    activeProfileAuthor,
    directPeer,
    albumMode,
    albumIndex,
    albumFromGrid,
    isHub,
    pendingReplaceRef,
    setExitConfirmOpen,
    applyPopRoute,
  });

  useEffect(() => {
    const onOpenProfile = (e: Event) => {
      const author = (e as CustomEvent<string>).detail;
      if (!author) return;
      setExitConfirmOpen(false);
      setView('profile');
      setProfileAuthor(author);
      setDirectPeer(null);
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

  const resetToView = (nextView: RouteView, nextCategory?: CategoryId) => {
    setExitConfirmOpen(false);
    if (nextCategory) setCategory(nextCategory);

    if (nextView === 'profile') {
      const isAlreadyRootMyProfile =
        view === 'profile' &&
        albumMode === null &&
        (activeProfileAuthor || '').toLowerCase() === displayName.toLowerCase();

      if (isAlreadyRootMyProfile) return;
    }

    if (nextView === 'direct' && view === 'direct' && directPeer === null) return;
    if (nextView === 'chats' && view === 'chats' && sharedChatKey === null) return;
    if (nextView === 'bookmarks' && view === 'bookmarks') return;
    if (nextView === 'hub' && view === 'hub') return;

    setView(nextView);
    setPath([]);
    setSharedChatKey(null);
    setBranchPrefix([]);
    setDirectPeer(null);
    setProfileAuthor(nextView === 'profile' ? displayName : null);
    setAlbumMode(null);
    setAlbumIndex(0);
    setAlbumFromGrid(false);
  };

  const openCategory = (nextCat: CategoryId) => {
    resetToView('feed', nextCat);
  };

  const openDirectWith = (peerAuthor: string) => {
    if (!peerAuthor) return;
    setExitConfirmOpen(false);
    setView('direct');
    setDirectPeer(peerAuthor);
    setPath([]);
    setSharedChatKey(null);
    setBranchPrefix([]);
    setProfileAuthor(null);
    setAlbumMode(null);
    setAlbumIndex(0);
    setAlbumFromGrid(false);
  };

  const openRoomChat = (targetCat: CategoryId, comboKey: string) => {
    setExitConfirmOpen(false);
    setCategory(targetCat);
    setView('chats');
    setSharedChatKey(comboKey);
  };

  const closeRoomChat = () => {
    if (window.location.hash.includes('c=')) {
      window.history.back();
      return;
    }
    setSharedChatKey(null);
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

  return {
    view,
    category,
    setCategory,
    path,
    setPath: (nextPath: string[]) =>
      nextPath.length === 0 ? resetToView('feed') : setPath(nextPath),
    sharedChatKey,
    setSharedChatKey,
    openCategory,
    openDirectWith,
    openRoomChat,
    closeRoomChat,
    directPeer,
    setDirectPeer,
    openBookmarkBranch: (targetCat: CategoryId, words: string[]) => {
      setExitConfirmOpen(false);
      setCategory(targetCat);
      setView('feed');
      setSharedChatKey(null);
      setPath(words);
    },
    startBranchCreation: (targetCat: CategoryId, prefix: string[]) => {
      setExitConfirmOpen(false);
      setCategory(targetCat);
      setBranchPrefix(prefix);
      setView('create');
    },
    activeProfileAuthor,
    albumMode,
    albumIndex,
    albumFromGrid,
    updateAlbum,
    branchPrefix,
    exitConfirmOpen,
    handleStayInApp,
    resetToView,
  };
}
