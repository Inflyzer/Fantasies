import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { supabase } from './Db';
import { unpackFloors } from './Tree';
import { cleanupOrphanChats } from './Clean';
import { parseRouteFromLocation, syncRouteToUrl, type RouteView } from './Link';
import { resolveDisplayWords } from './Stats';
import { type Fantasy } from './Edit';

export function useAppSession() {
  const [initialRoute] = useState(() => parseRouteFromLocation());

  const [user, setUser] = useState<any>(null);
  const [authReady, setAuthReady] = useState(false);
  const [fantasies, setFantasies] = useState<Fantasy[]>([]);
  const [loadingFantasies, setLoadingFantasies] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [path, setPath] = useState<string[]>(initialRoute.path);
  const [sharedChatKey, setSharedChatKey] = useState<string | null>(initialRoute.chatKey);
  const [branchPrefix, setBranchPrefix] = useState<string[]>([]);
  const [view, setView] = useState<RouteView>(initialRoute.view);
  const [totalUnread, setTotalUnread] = useState(0);
  const [exitConfirmOpen, setExitConfirmOpen] = useState(false);

  const isPopNavRef = useRef(false);
  const guardInstalledRef = useRef(false);
  const exitingRef = useRef(false);
  const exitOpenRef = useRef(false);
  exitOpenRef.current = exitConfirmOpen;

  const displayPath = useMemo(
    () => (fantasies.length > 0 ? resolveDisplayWords(path, fantasies) : path),
    [path, fantasies]
  );

  // Ставим #guard -> #home при первом касании экрана (разные хэши заставляют Chrome на Android сработать)
  useEffect(() => {
    const installGuard = () => {
      if (guardInstalledRef.current) return;
      guardInstalledRef.current = true;

      const base = window.location.pathname + window.location.search;
      const currentHash = window.location.hash || '#home';
      window.history.replaceState({ __exitGuard: true }, '', `${base}#guard`);
      window.history.pushState({ __appRoute: true }, '', `${base}${currentHash === '#guard' ? '#home' : currentHash}`);
    };

    window.addEventListener('pointerdown', installGuard, { once: true, passive: true });
    window.addEventListener('keydown', installGuard, { once: true });

    return () => {
      window.removeEventListener('pointerdown', installGuard);
      window.removeEventListener('keydown', installGuard);
    };
  }, []);

  useEffect(() => {
    if (exitingRef.current) return;
    const push = !isPopNavRef.current;
    isPopNavRef.current = false;

    if (push && !guardInstalledRef.current) {
      guardInstalledRef.current = true;
      const base = window.location.pathname + window.location.search;
      window.history.replaceState({ __exitGuard: true }, '', `${base}#guard`);
    }

    syncRouteToUrl({ view, path: displayPath, chatKey: sharedChatKey }, push);
  }, [view, displayPath, sharedChatKey]);

  useEffect(() => {
    const handlePopOrHash = () => {
      if (exitingRef.current) return;

      // Если браузер откатился на #guard — перехватываем выход и возвращаем #home
      if (window.location.hash === '#guard') {
        const base = window.location.pathname + window.location.search;
        window.history.pushState({ __appRoute: true }, '', `${base}#home`);

        if (exitOpenRef.current) {
          setExitConfirmOpen(false);
        } else {
          setExitConfirmOpen(true);
        }
        return;
      }

      if (exitOpenRef.current) {
        setExitConfirmOpen(false);
      }

      isPopNavRef.current = true;
      const next = parseRouteFromLocation();
      setView(next.view);
      setPath(next.path);
      setSharedChatKey(next.chatKey);
      setBranchPrefix([]);
    };

    window.addEventListener('popstate', handlePopOrHash);
    window.addEventListener('hashchange', handlePopOrHash);
    return () => {
      window.removeEventListener('popstate', handlePopOrHash);
      window.removeEventListener('hashchange', handlePopOrHash);
    };
  }, []);

  const confirmExitApp = () => {
    exitingRef.current = true;
    setExitConfirmOpen(false);
    // Уходим на 2 шага назад (мимо #home и #guard) прямо туда, откуда пришли (ВК / мессенджер)
    window.history.go(-2);
  };

  const loadFantasies = useCallback(async (runChatCleanup = false) => {
    setLoadingFantasies(true);
    setLoadError('');
    try {
      const { data, error } = await supabase
        .from('chains')
        .select('id, author, steps')
        .order('created_at', { ascending: false });

      if (error) setLoadError(error.message);
      else if (data) {
        const parsed = data.map((row: any) => ({
          id: row.id,
          author: row.author || '',
          steps: unpackFloors(row.steps),
        }));
        setFantasies(parsed);
        if (runChatCleanup) await cleanupOrphanChats(parsed);
      }
    } catch (err: any) {
      setLoadError(err?.message || 'Ошибка сети при загрузке');
    } finally {
      setLoadingFantasies(false);
    }
  }, []);

  useEffect(() => {
    supabase.auth
      .getSession()
      .then(({ data }) => {
        setUser(data.session?.user ?? null);
        setAuthReady(true);
      })
      .catch(() => setAuthReady(true));

    const { data } = supabase.auth.onAuthStateChange((_e, s) => {
      setUser((prev: any) => (prev?.id === s?.user?.id ? prev : s?.user ?? null));
    });
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!authReady || !user) return;
    loadFantasies();
  }, [authReady, user, loadFantasies]);

  const currentAuthor = user?.email?.split('@')[0] || '';
  const displayName = user?.user_metadata?.display_name || currentAuthor;

  const refreshTotalUnread = useCallback(async () => {
    if (!displayName) return setTotalUnread(0);

    const { data: subs } = await supabase
      .from('chat_subs')
      .select('combo_key, last_read_at')
      .eq('author', displayName)
      .neq('combo_key', '__GLOBAL__');

    if (!subs || subs.length === 0) return setTotalUnread(0);

    const readMap = new Map<string, number>();
    const keys: string[] = [];
    for (const s of subs as any[]) {
      const k = String(s.combo_key);
      keys.push(k);
      readMap.set(k, s.last_read_at ? new Date(s.last_read_at).getTime() : 0);
    }

    const { data: msgs } = await supabase
      .from('branch_messages')
      .select('combo_key, author, created_at')
      .in('combo_key', keys)
      .neq('author', displayName);

    let count = 0;
    for (const m of msgs || []) {
      const lastRead = readMap.get(String(m.combo_key)) ?? 0;
      if (new Date(m.created_at).getTime() > lastRead) count += 1;
    }
    setTotalUnread(count);
  }, [displayName]);

  useEffect(() => {
    if (!displayName) return;
    refreshTotalUnread();

    const channel = supabase
      .channel(`unread_global_${displayName}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'branch_messages' }, refreshTotalUnread)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'chat_subs', filter: `author=eq.${displayName}` },
        refreshTotalUnread
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [displayName, refreshTotalUnread]);

  const myFantasies = useMemo(
    () => fantasies.filter((item) => item.author === currentAuthor),
    [fantasies, currentAuthor]
  );

  const goTo = (nextView: RouteView, reload = false) => {
    setView(nextView);
    setPath([]);
    setSharedChatKey(null);
    setBranchPrefix([]);
    refreshTotalUnread();
    if (reload) loadFantasies(true);
  };

  const handleOpenBookmarkPath = (words: string[]) => {
    setView('feed');
    setSharedChatKey(null);
    setBranchPrefix([]);
    setPath(words);
  };

  const handleFantasyDeleted = async (id: string) => {
    const nextList = fantasies.filter((item) => item.id !== id);
    setFantasies(nextList);
    await cleanupOrphanChats(nextList);
  };

  const handleContinueBranch = () => {
    setBranchPrefix([...displayPath]);
    setView('create');
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    setFantasies([]);
    setLoadError('');
    goTo('feed');
  };

  const handleDeleteAccount = async () => {
    if (!confirm('Точно удалить аккаунт и все свои фантазии навсегда?')) return;
    const remaining = fantasies.filter((item) => item.author !== currentAuthor);
    await cleanupOrphanChats(remaining);

    const { error } = await supabase.rpc('delete_user');
    if (error) alert('Ошибка удаления: ' + error.message);
    else await handleSignOut();
  };

  return {
    user, authReady, fantasies, loadingFantasies, loadError,
    displayPath, sharedChatKey, setSharedChatKey, setPath,
    branchPrefix, view, totalUnread, currentAuthor, displayName,
    myFantasies, loadFantasies, refreshTotalUnread,
    goTo, handleOpenBookmarkPath, handleFantasyDeleted,
    handleContinueBranch, handleSignOut, handleDeleteAccount,
    exitConfirmOpen, setExitConfirmOpen, confirmExitApp,
  };
}
