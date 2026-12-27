import { useState, useEffect, useMemo, useCallback } from 'react';
import { type CategoryId, type Fantasy, type RouteView } from './Types';
import { supabase } from './Client';
import { isValidCategory } from './Catalog';
import { unpackFloors } from './Tree';
import { cleanupOrphanChats } from './Clean';
import { deleteChatFiles } from './Upload';
import { resolveDisplayWords, countUnreadForAuthor } from './Stats';
import { countDirectUnread } from './Dmlist';
import { useAppNavigation } from './Nav';
import { readCache, writeCache, removeCacheByPrefix } from './Cache';

const CHAINS_CACHE_KEY = 'chains_all';

export function useAppSession() {
  const [user, setUser] = useState<any>(null);
  const [authReady, setAuthReady] = useState(false);
  const [fantasies, setFantasies] = useState<Fantasy[]>(() => readCache<Fantasy[]>(CHAINS_CACHE_KEY) || []);
  const [loadingFantasies, setLoadingFantasies] = useState(() => readCache<Fantasy[]>(CHAINS_CACHE_KEY) === null);
  const [loadError, setLoadError] = useState('');
  const [myAvatarUrl, setMyAvatarUrl] = useState<string | null>(null);
  const [totalUnread, setTotalUnread] = useState(0);
  const [directUnread, setDirectUnread] = useState(0);

  const displayName =
    user?.user_metadata?.display_name || user?.email?.split('@')[0] || '';

  const nav = useAppNavigation(displayName);

  const categoryFantasies = useMemo(
    () => fantasies.filter((item) => item.category === nav.category),
    [fantasies, nav.category]
  );

  const displayPath = useMemo(
    () =>
      categoryFantasies.length > 0
        ? resolveDisplayWords(nav.path, categoryFantasies)
        : nav.path,
    [nav.path, categoryFantasies]
  );

  const loadFantasies = useCallback(async (runChatCleanup = false) => {
    if (readCache<Fantasy[]>(CHAINS_CACHE_KEY) === null) {
      setLoadingFantasies(true);
    }
    setLoadError('');
    try {
      const { data, error } = await supabase
        .from('chains')
        .select('id, author, steps, category')
        .order('created_at', { ascending: false });

      if (error) setLoadError(error.message);
      else if (data) {
        const parsed: Fantasy[] = data.map((row: any) => ({
          id: row.id,
          author: row.author || '',
          category: isValidCategory(row.category) ? row.category : 'fantasies',
          steps: unpackFloors(row.steps),
        }));
        setFantasies(parsed);
        writeCache(CHAINS_CACHE_KEY, parsed);
        if (runChatCleanup) await cleanupOrphanChats(parsed);
      }
    } catch (err: any) {
      if (readCache<Fantasy[]>(CHAINS_CACHE_KEY) === null) {
        setLoadError(err?.message || 'Ошибка сети при загрузке');
      }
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
    const avatarCacheKey = `my_avatar::${displayName.trim().toLowerCase()}`;
    const cachedAvatar = readCache<string | null>(avatarCacheKey);
    if (cachedAvatar !== null) setMyAvatarUrl(cachedAvatar);

    supabase
      .from('user_avatars')
      .select('url')
      .eq('author', displayName)
      .maybeSingle()
      .then(({ data }) => {
        const url = data?.url || null;
        setMyAvatarUrl(url);
        writeCache(avatarCacheKey, url);
      });
  }, [displayName]);

  useEffect(() => {
    if (!displayName) return;

    let lastSent = 0;
    const ping = async (force = false) => {
      if (document.visibilityState === 'hidden') return;
      const now = Date.now();
      if (!force && now - lastSent < 120000) return;
      lastSent = now;
      await supabase.rpc('touch_last_seen', { p_author: displayName });
    };

    ping(true);
    const timer = window.setInterval(() => ping(false), 150000);
    const onVis = () => {
      if (document.visibilityState === 'visible') ping(false);
    };
    document.addEventListener('visibilitychange', onVis);

    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [displayName]);

  const refreshTotalUnread = useCallback(async () => {
    if (!displayName) {
      setTotalUnread(0);
      return;
    }
    const count = await countUnreadForAuthor(displayName);
    setTotalUnread(count);
  }, [displayName]);

  const refreshDirectUnread = useCallback(async () => {
    if (!displayName) {
      setDirectUnread(0);
      return;
    }
    const count = await countDirectUnread(displayName);
    setDirectUnread(count);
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

  useEffect(() => {
    if (!displayName) return;
    refreshDirectUnread();

    const channel = supabase
      .channel(`unread_direct_${displayName}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'direct_messages' }, refreshDirectUnread)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'direct_reads' }, refreshDirectUnread)
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [displayName, refreshDirectUnread]);

  const myFantasies = useMemo(
    () => fantasies.filter((item) => item.author.toLowerCase() === displayName.toLowerCase()),
    [fantasies, displayName]
  );

  const goTo = (nextView: RouteView, reload = false, nextCat?: CategoryId) => {
    nav.resetToView(nextView, nextCat);
    if (reload) loadFantasies(true);
  };

  const handleOpenBookmarkPath = (targetCat: CategoryId, words: string[]) => {
    nav.openBookmarkBranch(targetCat, words);
  };

  const handleFantasyDeleted = async (id: string) => {
    const nextList = fantasies.filter((item) => item.id !== id);
    setFantasies(nextList);
    writeCache(CHAINS_CACHE_KEY, nextList);
    await cleanupOrphanChats(nextList);
  };

  const handleCreateNew = (prefix: string[] = []) => {
    nav.startBranchCreation(nav.category, prefix);
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    removeCacheByPrefix('');
    setFantasies([]);
    setMyAvatarUrl(null);
    setLoadError('');
    nav.resetToView('hub');
  };

  const handleDeleteAccount = async () => {
    if (!confirm('Точно удалить аккаунт, все фотографии и свои записи навсегда?')) return;
    const remaining = fantasies.filter((item) => item.author.toLowerCase() !== displayName.toLowerCase());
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
    user,
    authReady,
    fantasies,
    categoryFantasies,
    loadingFantasies,
    loadError,
    displayPath,
    myAvatarUrl,
    setMyAvatarUrl: (url: string | null) => {
      setMyAvatarUrl(url);
      if (displayName) {
        writeCache(`my_avatar::${displayName.trim().toLowerCase()}`, url);
      }
    },
    totalUnread,
    directUnread,
    displayName,
    myFantasies,
    loadFantasies,
    refreshTotalUnread,
    refreshDirectUnread,
    goTo,
    handleOpenBookmarkPath,
    handleFantasyDeleted,
    handleCreateNew,
    handleSignOut,
    handleDeleteAccount,
    ...nav,
  };
}
