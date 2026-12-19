import { useState, useEffect, useRef } from 'react';
import { parseRouteFromLocation, buildRouteHash, type RouteView } from './Link';
import { getBaseUrl } from './NavHistory';

interface ScreenState {
  view: RouteView;
  path: string[];
  chatKey: string | null;
  profileAuthor: string | null;
  albumMode: 'grid' | 'carousel' | null;
  albumIndex: number;
  albumFromGrid: boolean;
  branchPrefix: string[];
}

export function useAppNavigation(displayName: string) {
  const [initialRoute] = useState(() => parseRouteFromLocation());

  const [historyStack, setHistoryStack] = useState<ScreenState[]>(() => [
    {
      view: initialRoute.view,
      path: initialRoute.path,
      chatKey: initialRoute.chatKey,
      profileAuthor: initialRoute.profileAuthor,
      albumMode: initialRoute.albumMode ?? null,
      albumIndex: initialRoute.albumIndex ?? 0,
      albumFromGrid: initialRoute.albumFromGrid ?? false,
      branchPrefix: [],
    },
  ]);
  const [exitConfirmOpen, setExitConfirmOpen] = useState(false);

  const isDirectLinkRef = useRef(
    initialRoute.view === 'profile' ||
      initialRoute.chatKey !== null ||
      initialRoute.path.length > 0
  );

  const stackRef = useRef(historyStack);
  stackRef.current = historyStack;

  const cur = historyStack[historyStack.length - 1];
  const activeProfileAuthor =
    cur.view === 'profile' ? cur.profileAuthor || displayName || null : null;

  // 1. Ставим барьер в истории ТОЛЬКО при реальном касании экрана пальцем,
  // а НЕ внутри onPopState — тогда Chrome никогда не считает это ловушкой!
  useEffect(() => {
    const armGuard = () => {
      if (!window.history.state?.__inApp) {
        const curUrl = getBaseUrl() + window.location.hash;
        window.history.pushState({ __inApp: true }, '', curUrl);
      }
    };
    window.addEventListener('pointerdown', armGuard, { passive: true });
    window.addEventListener('touchstart', armGuard, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', armGuard);
      window.removeEventListener('touchstart', armGuard);
    };
  }, []);

  // 2. Когда экран меняется по клику (смена URL), делаем pushState с НОВЫМ адресом
  useEffect(() => {
    const nextHash = buildRouteHash({
      view: cur.view,
      path: cur.path,
      chatKey: cur.chatKey,
      profileAuthor: activeProfileAuthor,
      albumMode: cur.albumMode,
      albumIndex: cur.albumIndex,
      albumFromGrid: cur.albumFromGrid,
    });
    const nextUrl = `${getBaseUrl()}${nextHash}`;
    const curUrl = getBaseUrl() + window.location.hash;

    if (curUrl !== nextUrl) {
      // Если адрес изменился — добавляем честную ступеньку с новым URL
      window.history.pushState({ __inApp: true }, '', nextUrl);
    }
  }, [cur, activeProfileAuthor]);

  const goMainMenu = () => {
    isDirectLinkRef.current = false;
    setExitConfirmOpen(false);
    setHistoryStack([
      {
        view: 'feed',
        path: [],
        chatKey: null,
        profileAuthor: null,
        albumMode: null,
        albumIndex: 0,
        albumFromGrid: false,
        branchPrefix: [],
      },
    ]);
  };

  // 3. Обработка кнопки "Назад": НИКАКИХ pushState внутри onPopState!
  useEffect(() => {
    const onPopState = () => {
      const st = stackRef.current;
      const top = st[st.length - 1];

      // 1. Главное меню -> открываем плашку выхода
      if (top.view === 'feed' && top.path.length === 0 && top.chatKey === null) {
        setExitConfirmOpen(true);
        return;
      }

      setExitConfirmOpen(false);

      // 2. Карусель -> жёсткий код на плитку
      if (top.view === 'profile' && top.albumMode === 'carousel') {
        setHistoryStack((prev) => [
          ...prev.slice(0, -1),
          { ...top, albumMode: 'grid', albumIndex: 0, albumFromGrid: false },
        ]);
        return;
      }

      // 3. Плитка -> жёсткий код на страницу
      if (top.view === 'profile' && top.albumMode === 'grid') {
        setHistoryStack((prev) => [
          ...prev.slice(0, -1),
          { ...top, albumMode: null, albumIndex: 0, albumFromGrid: false },
        ]);
        return;
      }

      // 4. Страница человека -> жёсткий код на главное меню
      if (top.view === 'profile') {
        goMainMenu();
        return;
      }

      // 5. Прямая ссылка на чат -> жёсткий код на меню фантазии
      if (isDirectLinkRef.current && top.view === 'feed' && top.chatKey !== null) {
        setHistoryStack((prev) => [...prev.slice(0, -1), { ...top, chatKey: null }]);
        return;
      }

      // 6. Прямая ссылка на меню фантазии -> жёсткий код на главное меню
      if (isDirectLinkRef.current && top.view === 'feed' && top.path.length > 0) {
        goMainMenu();
        return;
      }

      // 7. Всё остальное -> шаг назад по внутреннему стеку
      if (st.length > 1) {
        setHistoryStack((prev) => prev.slice(0, -1));
      } else {
        goMainMenu();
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

  const pushScreen = (next: Partial<ScreenState>) => {
    setExitConfirmOpen(false);
    setHistoryStack((prev) => [...prev, { ...prev[prev.length - 1], ...next }]);
  };

  const replaceTop = (next: Partial<ScreenState>) => {
    setExitConfirmOpen(false);
    setHistoryStack((prev) => [...prev.slice(0, -1), { ...prev[prev.length - 1], ...next }]);
  };

  return {
    view: cur.view,
    setView: (v: RouteView) => (v === 'feed' ? goMainMenu() : pushScreen({ view: v, path: [], chatKey: null })),
    path: cur.path,
    setPath: (nextPath: string[]) => {
      if (nextPath.length === 0) return goMainMenu();
      if (isDirectLinkRef.current && nextPath.length > cur.path.length) {
        isDirectLinkRef.current = false;
      }
      if (
        cur.view === 'feed' &&
        cur.chatKey === null &&
        nextPath.length === cur.path.length - 1 &&
        historyStack.length > 1
      ) {
        setHistoryStack((prev) => prev.slice(0, -1));
        return;
      }
      pushScreen({ view: 'feed', path: nextPath, chatKey: null });
    },
    sharedChatKey: cur.chatKey,
    setSharedChatKey: (key: string | null) => {
      if (key === null) {
        if (isDirectLinkRef.current) {
          replaceTop({ chatKey: null });
        } else if (historyStack.length > 1) {
          setHistoryStack((prev) => prev.slice(0, -1));
        } else {
          replaceTop({ chatKey: null });
        }
        return;
      }
      pushScreen({ chatKey: key });
    },
    openBookmarkBranch: (words: string[]) => {
      isDirectLinkRef.current = false;
      pushScreen({ view: 'feed', path: words, chatKey: null });
    },
    startBranchCreation: (prefix: string[]) => {
      isDirectLinkRef.current = false;
      pushScreen({ view: 'create', path: [], chatKey: null, branchPrefix: prefix });
    },
    activeProfileAuthor,
    setProfileAuthor: (author: string | null) => replaceTop({ profileAuthor: author }),
    albumMode: cur.albumMode,
    setAlbumMode: (mode: 'grid' | 'carousel' | null) => replaceTop({ albumMode: mode }),
    albumIndex: cur.albumIndex,
    setAlbumIndex: (idx: number) => replaceTop({ albumIndex: idx }),
    albumFromGrid: cur.albumFromGrid,
    setAlbumFromGrid: (fromGrid: boolean) => replaceTop({ albumFromGrid: fromGrid }),
    updateAlbum: (mode: 'grid' | 'carousel' | null, idx: number, fromGrid: boolean) =>
      replaceTop({ albumMode: mode, albumIndex: idx, albumFromGrid: fromGrid }),
    branchPrefix: cur.branchPrefix,
    setBranchPrefix: (prefix: string[]) => replaceTop({ branchPrefix: prefix }),
    exitConfirmOpen,
    handleStayInApp,
    resetToView: (nextView: RouteView) => {
      isDirectLinkRef.current = false;
      if (nextView === 'feed') return goMainMenu();
      if (nextView === 'profile') {
        setHistoryStack([
          {
            view: 'profile',
            path: [],
            chatKey: null,
            profileAuthor: displayName,
            albumMode: null,
            albumIndex: 0,
            albumFromGrid: false,
            branchPrefix: [],
          },
        ]);
        return;
      }
      pushScreen({ view: nextView, path: [], chatKey: null, branchPrefix: [] });
    },
  };
}
