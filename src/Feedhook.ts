import { useState, useEffect, useCallback } from 'react';
import { supabase } from './Client';
import { type CategoryId } from './Types';
import { countUnreadForAuthor } from './Stats';
import { readCache, writeCache } from './Cache';

interface CachedFeedStats {
  subCount: number;
  isSubscribed: boolean;
  unreadCount: number;
  readyCount: number;
  isReady: boolean;
}

export function useFeedStats(
  category: CategoryId,
  comboKey: string,
  currentAuthor: string,
  hasPath: boolean,
  paused: boolean
) {
  const cacheKey = `feed_stats_v2::${category}::${comboKey}::${currentAuthor.trim().toLowerCase()}`;
  const initial = readCache<CachedFeedStats>(cacheKey);

  const [subCount, setSubCount] = useState(initial?.subCount ?? 0);
  const [isSubscribed, setIsSubscribed] = useState(initial?.isSubscribed ?? false);
  const [unreadCount, setUnreadCount] = useState(initial?.unreadCount ?? 0);
  const [readyCount, setReadyCount] = useState(initial?.readyCount ?? 0);
  const [isReady, setIsReady] = useState(initial?.isReady ?? false);
  const [readyToggling, setReadyToggling] = useState(false);

  const loadStats = useCallback(async () => {
    if (!hasPath || comboKey === '__GLOBAL__') {
      setSubCount(0);
      setIsSubscribed(false);
      setUnreadCount(0);
      setReadyCount(0);
      setIsReady(false);
      return;
    }

    const [subsRes, unread, readyRes] = await Promise.all([
      supabase
        .from('chat_subs')
        .select('author')
        .eq('category', category)
        .eq('combo_key', comboKey),
      currentAuthor ? countUnreadForAuthor(currentAuthor, category, comboKey) : Promise.resolve(0),
      supabase
        .from('branch_ready')
        .select('author')
        .eq('category', category)
        .eq('combo_key', comboKey),
    ]);

    const subsList = subsRes.data || [];
    const nextSubCount = subsList.length;
    const nextIsSubscribed = Boolean(
      currentAuthor &&
        subsList.some((r: any) => String(r.author || '').toLowerCase() === currentAuthor.toLowerCase())
    );
    const nextUnread = nextIsSubscribed ? unread : 0;

    const readyList = readyRes.data || [];
    const nextReadyCount = readyList.length;
    const nextIsReady = Boolean(
      currentAuthor &&
        readyList.some((r: any) => String(r.author || '').toLowerCase() === currentAuthor.toLowerCase())
    );

    setSubCount(nextSubCount);
    setIsSubscribed(nextIsSubscribed);
    setUnreadCount(nextUnread);
    setReadyCount(nextReadyCount);
    setIsReady(nextIsReady);

    writeCache(cacheKey, {
      subCount: nextSubCount,
      isSubscribed: nextIsSubscribed,
      unreadCount: nextUnread,
      readyCount: nextReadyCount,
      isReady: nextIsReady,
    });
  }, [category, comboKey, currentAuthor, hasPath, cacheKey]);

  useEffect(() => {
    const cached = readCache<CachedFeedStats>(cacheKey);
    if (cached) {
      setSubCount(cached.subCount);
      setIsSubscribed(cached.isSubscribed);
      setUnreadCount(cached.unreadCount);
      setReadyCount(cached.readyCount);
      setIsReady(cached.isReady);
    }
    if (!paused) {
      loadStats();
    }
  }, [category, comboKey, currentAuthor, hasPath, paused, cacheKey, loadStats]);

  useEffect(() => {
    const channel = supabase
      .channel(`feed_stats_${category}_${comboKey}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'branch_messages', filter: `combo_key=eq.${comboKey}` },
        (payload) => {
          const rowCategory = (payload.new as any)?.category || (payload.old as any)?.category;
          if (rowCategory && rowCategory !== category) return;
          if (!paused) loadStats();
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'chat_subs', filter: `combo_key=eq.${comboKey}` },
        (payload) => {
          const rowCategory = (payload.new as any)?.category || (payload.old as any)?.category;
          if (rowCategory && rowCategory !== category) return;
          if (!paused) loadStats();
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'branch_ready', filter: `combo_key=eq.${comboKey}` },
        (payload) => {
          const rowCategory = (payload.new as any)?.category || (payload.old as any)?.category;
          if (rowCategory && rowCategory !== category) return;
          if (!paused) loadStats();
        }
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [category, comboKey, paused, loadStats]);

  const toggleReady = async (): Promise<boolean> => {
    if (!hasPath || !currentAuthor || readyToggling) return false;
    setReadyToggling(true);
    const next = !isReady;
    const nextCount = Math.max(0, readyCount + (next ? 1 : -1));
    setIsReady(next);
    setReadyCount(nextCount);
    writeCache(cacheKey, {
      subCount,
      isSubscribed,
      unreadCount,
      readyCount: nextCount,
      isReady: next,
    });

    const { error } = next
      ? await supabase.from('branch_ready').upsert([{ category, combo_key: comboKey, author: currentAuthor }])
      : await supabase
          .from('branch_ready')
          .delete()
          .eq('category', category)
          .eq('combo_key', comboKey)
          .eq('author', currentAuthor);

    setReadyToggling(false);
    if (error) {
      alert('Ошибка: ' + error.message);
      await loadStats();
      return false;
    }
    return true;
  };

  return {
    subCount,
    isSubscribed,
    unreadCount,
    setUnreadCount,
    readyCount,
    isReady,
    readyToggling,
    toggleReady,
  };
}
