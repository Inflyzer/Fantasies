import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { supabase } from './Db';
import { unpackFloors } from './Tree';
import { cleanupOrphanChats } from './Clean';
import { deleteChatFiles } from './Send';
import { parseRouteFromLocation, buildRouteHash, type RouteView } from './Link';
import { resolveDisplayWords } from './Stats';
import { type Fantasy } from './Edit';

export function useAppSession() {
  const [initialRoute] = useState(() => parseRouteFromLocation());

  const [user, setUser] = useState<any>(null);
  const [authReady, setAuthReady] = useState(false);
  const [fantasies, setFantasies] = useState<Fantasy[]>([]);
  const [loadingFantasies, setLoadingFantasies] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [myAvatarUrl, setMyAvatarUrl] = useState<string | null>(null);

  const [path, setPath] = useState<string[]>(initialRoute.path);
  const [sharedChatKey, setSharedChatKey] = useState<string | null>(initialRoute.chatKey);
  const [profileAuthor, setProfileAuthor] = useState<string | null>(initialRoute.profileAuthor);
  const [branchPrefix, setBranchPrefix] = useState<string[]>([]);
  const [view, setView] = useState<RouteView>(initialRoute.view);
  const [totalUnread, setTotalUnread] = useState(0);
  const [exitConfirmOpen, setExitConfirmOpen] = useState(false);

  const isPopNavRef = useRef(false);

  const displayPath = useMemo(
    () => (fantasies.length > 0 ? resolveDisplayWords(path, fantasies) : path),
    [path, fantasies]
  );

  const currentAuthor = user?.email?.split('@')[0] || '';
  const displayName = user?.user_metadata?.display_name || currentAuthor;

  const activeProfileAuthor = useMemo(() => {
    if (view !== 'profile') return null;
    return profileAuthor || displayName || null;
  }, [view, profileAuthor, displayName]);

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

    const nextHash = buildRouteHash({
      view,
      path,
      chatKey: sharedChatKey,
      profileAuthor: activeProfileAuthor,
    });
    const base = window.location.pathname + window.location.search;
    const nextUrl = `${base}${nextHash}`;
    const curUrl = window.location.pathname + window.location.search + window.location.hash;

    if (curUrl !== nextUrl || !window.history.state?.__inApp) {
      window.history.pushState({ __inApp: true }, '', nextUrl);
    }
  }, [view, path, sharedChatKey, activeProfileAuthor]);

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
      setProfileAuthor(next.profileAuthor);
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

  useEffect(() => {
    if (!displayName) {
      setMyAvatarUrl(null);
      return;
    }
    supabase
      .from('user_avatars')
      .select('url')
      .eq('author', displayName)
      .maybeSingle()
      .then(({ data }) => {
        setMyAvatarUrl(data?.url || null);
      });
  }, [displayName]);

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
    setProfileAuthor(nextView === 'profile' ? displayName : null);
    refreshTotalUnread();
    if (reload) loadFantasies(true);
  };

  const handleOpenBookmarkPath = (words: string[]) => {
    setView('feed');
    setSharedChatKey(null);
    setProfileAuthor(null);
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
    setMyAvatarUrl(null);
    setLoadError('');
    goTo('feed');
  };

  const handleDeleteAccount = async () => {
    if (!confirm('Точно удалить аккаунт, все фотографии и свои фантазии навсегда?')) return;
    const remaining = fantasies.filter((item) => item.author !== currentAuthor);
    await cleanupOrphanChats(remaining);

    const { data: myPhotos } = await supabase
      .from('user_photos')
      .select('storage_path')
      .eq('author', displayName);

    const photoPaths = (myPhotos || []).map((p: any) => p.storage_path).filter(Boolean);
    if (photoPaths.length > 0) {
      await deleteChatFiles(photoPaths);
    }
    await supabase.from('user_photos').delete().eq('author', displayName);
    await supabase.from('user_avatars').delete().eq('author', displayName);

    const { error } = await supabase.rpc('delete_user');
    if (error) alert('Ошибка удаления: ' + error.message);
    else await handleSignOut();
  };

  return {
    user, authReady, fantasies, loadingFantasies, loadError,
    displayPath, sharedChatKey, setSharedChatKey, setPath,
    activeProfileAuthor, myAvatarUrl, setMyAvatarUrl,
    branchPrefix, view, totalUnread, currentAuthor, displayName,
    myFantasies, loadFantasies, refreshTotalUnread,
    goTo, handleOpenBookmarkPath, handleFantasyDeleted,
    handleContinueBranch, handleSignOut, handleDeleteAccount,
    exitConfirmOpen, handleStayInApp,
  };
}
