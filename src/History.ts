import { useEffect, useRef } from 'react';
import { type CategoryId, type RouteView } from './Types';
import { parseRouteFromLocation, buildRouteHash } from './Routes';

interface SyncParams {
  initialRoute: ReturnType<typeof parseRouteFromLocation>;
  view: RouteView;
  category: CategoryId;
  path: string[];
  sharedChatKey: string | null;
  activeProfileAuthor: string | null;
  directPeer: string | null;
  albumMode: 'grid' | 'carousel' | null;
  albumIndex: number;
  albumFromGrid: boolean;
  isHub: boolean;
  pendingReplaceRef: React.MutableRefObject<boolean>;
  setExitConfirmOpen: (open: boolean) => void;
  applyPopRoute: (next: ReturnType<typeof parseRouteFromLocation>) => void;
}

function getBaseUrl(): string {
  return window.location.pathname + window.location.search;
}

function resetHistoryToMain() {
  const base = getBaseUrl();
  window.history.replaceState(null, '', base);
  window.history.pushState({ __inApp: true }, '', base);
}

export function useHistoryGuard(
  active: boolean,
  flagKey: string,
  onBack: () => boolean | Promise<boolean>
) {
  const activeRef = useRef(active);
  activeRef.current = active;

  const onBackRef = useRef(onBack);
  onBackRef.current = onBack;

  useEffect(() => {
    if (!active) return;

    if (!window.history.state?.[flagKey]) {
      window.history.pushState({ __inApp: true, [flagKey]: true }, '', window.location.href);
    }

    const handlePop = async (e: PopStateEvent) => {
      if (!activeRef.current) return;
      e.stopImmediatePropagation();
      const allowClose = await onBackRef.current();
      if (!allowClose) {
        window.history.pushState({ __inApp: true, [flagKey]: true }, '', window.location.href);
      }
    };

    window.addEventListener('popstate', handlePop, true);
    return () => window.removeEventListener('popstate', handlePop, true);
  }, [active, flagKey]);
}

export function useRouteSync({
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
}: SyncParams) {
  const isPopNavRef = useRef(false);
  const bootDoneRef = useRef(false);

  const isHubRef = useRef(isHub);
  isHubRef.current = isHub;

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

  useEffect(() => {
    if (isPopNavRef.current) {
      isPopNavRef.current = false;
      return;
    }

    const nextHash = buildRouteHash({
      view,
      category,
      path,
      chatKey: sharedChatKey,
      profileAuthor: activeProfileAuthor,
      directPeer,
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
  }, [
    view,
    category,
    path,
    sharedChatKey,
    activeProfileAuthor,
    directPeer,
    albumMode,
    albumIndex,
    albumFromGrid,
    pendingReplaceRef,
  ]);

  useEffect(() => {
    const onPopState = (e: PopStateEvent) => {
      const next = parseRouteFromLocation();
      const nextIsZeroHub = next.view === 'hub' && !window.location.hash;

      if (!e.state?.__inApp && isHubRef.current && nextIsZeroHub) {
        setExitConfirmOpen(true);
        return;
      }

      isPopNavRef.current = true;
      applyPopRoute(next);
    };

    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [setExitConfirmOpen, applyPopRoute]);
}
