import { useEffect, useRef } from 'react';
import { parseRouteFromLocation, buildRouteHash, type RouteView } from './Link';
import { getBaseUrl, resetHistoryToMain } from './NavHistory';
import { measureHeroCircle, measureStageRect, type ClosingFlight } from './Flight';

interface SyncParams {
  initialRoute: ReturnType<typeof parseRouteFromLocation>;
  view: RouteView;
  path: string[];
  sharedChatKey: string | null;
  activeProfileAuthor: string | null;
  albumMode: 'grid' | 'carousel' | null;
  albumIndex: number;
  albumFromGrid: boolean;
  closingFlight: ClosingFlight | null;
  isHub: boolean;
  pendingReplaceRef: React.MutableRefObject<boolean>;
  setExitConfirmOpen: (open: boolean) => void;
  setClosingFlight: (flight: ClosingFlight | null) => void;
  applyPopRoute: (next: ReturnType<typeof parseRouteFromLocation>) => void;
}

export function useRouteSync({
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
}: SyncParams) {
  const isPopNavRef = useRef(false);
  const skipNextUrlSyncRef = useRef(false);
  const bootDoneRef = useRef(false);

  const isHubRef = useRef(isHub);
  isHubRef.current = isHub;

  const albumStateRef = useRef({
    view,
    albumMode,
    albumIndex,
    albumFromGrid,
    closingFlight,
  });
  albumStateRef.current = {
    view,
    albumMode,
    albumIndex,
    albumFromGrid,
    closingFlight,
  };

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

    if (skipNextUrlSyncRef.current) {
      skipNextUrlSyncRef.current = false;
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
  }, [view, path, sharedChatKey, activeProfileAuthor, albumMode, albumIndex, albumFromGrid, pendingReplaceRef]);

  useEffect(() => {
    const onPopState = (e: PopStateEvent) => {
      const next = parseRouteFromLocation();
      const nextIsZeroHub = next.view === 'hub' && !window.location.hash;

      if (!e.state?.__inApp && isHubRef.current && nextIsZeroHub) {
        setExitConfirmOpen(true);
        return;
      }

      const cur = albumStateRef.current;

      if (cur.view === 'profile' && cur.albumMode === 'carousel' && !cur.closingFlight) {
        const fromRect = measureStageRect();
        const activeImg = document.querySelector(
          '.album-slide-pane.slot-cur img'
        ) as HTMLImageElement | null;
        const url = activeImg?.currentSrc || activeImg?.src || '';

        if (cur.albumFromGrid && next.albumMode === 'grid') {
          if (fromRect && url) {
            (window as any).__albumGridReturn = {
              url,
              from: fromRect,
              index: cur.albumIndex,
            };
          }
          isPopNavRef.current = true;
          applyPopRoute(next);
          return;
        }

        if (!cur.albumFromGrid && !next.albumMode) {
          const toRect = measureHeroCircle(cur.albumIndex);
          if (fromRect && toRect && url) {
            skipNextUrlSyncRef.current = true;
            setClosingFlight({ url, from: fromRect, to: toRect });

            window.setTimeout(() => {
              setClosingFlight(null);
              isPopNavRef.current = true;
              applyPopRoute(next);
            }, 240);
            return;
          }
        }
      }

      isPopNavRef.current = true;
      applyPopRoute(next);
    };

    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [setExitConfirmOpen, setClosingFlight, applyPopRoute]);
}
