import { useState, useEffect, useMemo, useCallback } from 'react';
import { type CategoryId, type Fantasy, type RouteView } from './Types';
import { supabase } from './Client';
import { isValidCategory } from './Catalog';
import { unpackFloors } from './Tree';
import { cleanupOrphanChats } from './Clean';
import { deleteChatFiles } from './Upload';
import { resolveDisplayWords } from './Stats';
import { useAppNavigation } from './Nav';
import { useUnreadCounters } from './Unreadhook';
import { readCache, writeCache, removeCacheByPrefix } from './Cache';
import { VALID_PROFILE_THEMES, parseProfileNick } from './Nicks';
import { parseThemeId } from './Profiledata';
import { putCachedIdentity } from './Identity';

const CHAINS_CACHE_KEY = 'chains_all';

function extractNickFromRow(row: any): string | null {
  const direct = parseProfileNick(row?.nick);
  if (direct) return direct;
  const nicks = row?.nicks;
  if (nicks && typeof nicks === 'object' && !Array.isArray(nicks)) {
    const theme = parseThemeId(row?.profile_theme) || 'malachite';
    const fromTheme = parseProfileNick(nicks[theme]) || parseProfileNick(nicks.malachite);
    if (fromTheme) return fromTheme;
    for (const key of VALID_PROFILE_THEMES) {
      const candidate = parseProfileNick(nicks[key]);
      if (candidate) return candidate;
    }
  }
  return null;
}

export function useAppSession() {
  const [user, setUser] = useState<any>(null);
  const [authReady, setAuthReady] = useState(false);
  const [fantasies, setFantasies] = useState<Fantasy[]>(() => readCache<Fantasy[]>(CHAINS_CACHE_KEY) || []);
  const [loadingFantasies, setLoadingFantasies] = useState(() => readCache<Fantasy[]>(CHAINS_CACHE_KEY) === null);
  const [loadError, setLoadError] = useState('');
  const [myAvatarUrl, setMyAvatarUrl] = useState<string | null>(null);

  const displayName = user?.id || '';

  const nav = useAppNavigation(displayName);
  const unread = useUnreadCounters(displayName);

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
      .select('url, nick, nicks, profile_theme')
      .eq('author', displayName)
      .maybeSingle()
      .then(async ({ data }) => {
        if (!data) {
          const nowIso = new Date().toISOString();
          await supabase.from('user_avatars').upsert([
            {
              author: displayName,
              url: '',
              nick: null,
              profile_theme: 'malachite',
              last_seen_at: nowIso,
              updated_at: nowIso,
            },
          ]);
          setMyAvatarUrl(null);
          writeCache(avatarCacheKey, null);
          putCachedIdentity({
            author: displayName,
            avatarUrl: null,
            nick: null,
            ownerTheme: 'malachite',
          });
          return;
        }
        const url = data.url || null;
        setMyAvatarUrl(url);
        writeCache(avatarCacheKey, url);
        putCachedIdentity({
          author: displayName,
          avatarUrl: url,
          nick: extractNickFromRow(data),
          ownerTheme: parseThemeId(data.profile_theme) || 'malachite',
        });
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
    ...unread,
    displayName,
    myFantasies,
    loadFantasies,
    goTo,
    handleOpenBookmarkPath,
    handleFantasyDeleted,
    handleCreateNew,
    handleSignOut,
    handleDeleteAccount,
    ...nav,
  };
}
