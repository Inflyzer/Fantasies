import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { supabase } from './Client';
import { type CategoryId } from './Types';
import { countUnreadForAuthor } from './Stats';
import { readCache, writeCache } from './Cache';

export interface CardSocialStat {
  subCount: number;
  isSubscribed: boolean;
  unreadCount: number;
  readyCount: number;
  isReady: boolean;
  shareCount: number;
  isShared: boolean;
}

const EMPTY_CARD_STAT: CardSocialStat = {
  subCount: 0,
  isSubscribed: false,
  unreadCount: 0,
  readyCount: 0,
  isReady: false,
  shareCount: 0,
  isShared: false,
};

export function useCardSocialStats(
  category: CategoryId,
  cardKeys: string[],
  currentAuthor: string,
  paused = false
) {
  const uniqueKeys = useMemo(
    () => Array.from(new Set(cardKeys.filter(Boolean))).sort(),
    [cardKeys]
  );
  const keysSig = uniqueKeys.join('|||');
  const authorNorm = currentAuthor.trim().toLowerCase();
  const cacheKey = `card_social_v1::${category}::${authorNorm}::${keysSig}`;

  const [statsMap, setStatsMap] = useState<Record<string, CardSocialStat>>(
    () => readCache<Record<string, CardSocialStat>>(cacheKey) || {}
  );
  const [sharingKey, setSharingKey] = useState<string | null>(null);

  const statsMapRef = useRef(statsMap);
  statsMapRef.current = statsMap;
  const sharingKeyRef = useRef(sharingKey);
  sharingKeyRef.current = sharingKey;

  const loadStats = useCallback(async () => {
    if (!keysSig || uniqueKeys.length === 0) {
      setStatsMap({});
      return;
    }

    const [subsRes, readyRes, sharesRes, mySubsRes] = await Promise.all([
      supabase
        .from('chat_subs')
        .select('combo_key, author')
        .eq('category', category)
        .in('combo_key', uniqueKeys),
      supabase
        .from('branch_ready')
        .select('combo_key, author')
        .eq('category', category)
        .in('combo_key', uniqueKeys),
      supabase
        .from('branch_shares')
        .select('combo_key, author')
        .eq('category', category)
        .in('combo_key', uniqueKeys),
      currentAuthor
        ? supabase
            .from('chat_subs')
            .select('combo_key, last_read_seq')
            .eq('category', category)
            .eq('author', currentAuthor)
            .in('combo_key', uniqueKeys)
        : Promise.resolve({ data: [] as any[] }),
    ]);

    const next: Record<string, CardSocialStat> = {};
    for (const k of uniqueKeys) {
      next[k] = { ...EMPTY_CARD_STAT };
    }

    for (const row of subsRes.data || []) {
      const k = String(row.combo_key || '');
      if (!next[k]) continue;
      next[k].subCount += 1;
      if (authorNorm && String(row.author || '').trim().toLowerCase() === authorNorm) {
        next[k].isSubscribed = true;
      }
    }

    for (const row of readyRes.data || []) {
      const k = String(row.combo_key || '');
      if (!next[k]) continue;
      next[k].readyCount += 1;
      if (authorNorm && String(row.author || '').trim().toLowerCase() === authorNorm) {
        next[k].isReady = true;
      }
    }

    for (const row of sharesRes.data || []) {
      const k = String(row.combo_key || '');
      if (!next[k]) continue;
      next[k].shareCount += 1;
      if (authorNorm && String(row.author || '').trim().toLowerCase() === authorNorm) {
        next[k].isShared = true;
      }
    }

    const mySubs = (mySubsRes.data || []) as any[];
    if (currentAuthor && mySubs.length > 0) {
      const subKeys = Array.from(new Set(mySubs.map((s) => String(s.combo_key))));
      const minSeq = mySubs.reduce(
        (min, s) => Math.min(min, Number(s.last_read_seq || 0)),
        Infinity
      );

      const { data: unreadMsgs } = await supabase
        .from('branch_messages')
        .select('combo_key, seq_id')
        .eq('category', category)
        .in('combo_key', subKeys)
        .neq('author', currentAuthor)
        .gt('seq_id', Number.isFinite(minSeq) ? minSeq : 0);

      const readSeqMap = new Map<string, number>();
      for (const s of mySubs) {
        readSeqMap.set(String(s.combo_key), Number(s.last_read_seq || 0));
      }

      for (const m of unreadMsgs || []) {
        const k = String(m.combo_key || '');
        const lastRead = readSeqMap.get(k);
        if (lastRead !== undefined && next[k] && Number(m.seq_id || 0) > lastRead) {
          next[k].unreadCount += 1;
        }
      }
    }

    setStatsMap(next);
    writeCache(cacheKey, next);
  }, [category, keysSig, uniqueKeys, currentAuthor, authorNorm, cacheKey]);

  useEffect(() => {
    const cached = readCache<Record<string, CardSocialStat>>(cacheKey);
    if (cached) {
      setStatsMap(cached);
    }
    if (!paused) {
      loadStats();
    }
  }, [cacheKey, paused, loadStats]);

  useEffect(() => {
    if (paused || !keysSig) return;

    const watchedSet = new Set(uniqueKeys);
    const channelId = `card_social_${category}_${uniqueKeys[0]?.slice(0, 20) || 'root'}_${uniqueKeys.length}`;

    const onTableChange = (payload: any) => {
      const row = (payload.new || payload.old) as any;
      if (!row) return;
      if (row.category && row.category !== category) return;
      if (row.combo_key && !watchedSet.has(String(row.combo_key))) return;
      loadStats();
    };

    const channel = supabase
      .channel(channelId)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'chat_subs' }, onTableChange)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'branch_ready' }, onTableChange)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'branch_shares' }, onTableChange)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'branch_messages' }, onTableChange)
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [category, keysSig, uniqueKeys, paused, loadStats]);

  const recordShare = useCallback(
    async (targetKey: string) => {
      if (!targetKey || !currentAuthor || sharingKeyRef.current === targetKey) return;
      const cur = statsMapRef.current[targetKey] || EMPTY_CARD_STAT;
      if (cur.isShared) return;

      sharingKeyRef.current = targetKey;
      setSharingKey(targetKey);

      const optimistic: Record<string, CardSocialStat> = {
        ...statsMapRef.current,
        [targetKey]: {
          ...cur,
          shareCount: cur.shareCount + 1,
          isShared: true,
        },
      };
      setStatsMap(optimistic);
      writeCache(cacheKey, optimistic);

      const { error } = await supabase
        .from('branch_shares')
        .upsert([{ category, combo_key: targetKey, author: currentAuthor }]);

      sharingKeyRef.current = null;
      setSharingKey(null);

      if (error) {
        await loadStats();
      }
    },
    [category, currentAuthor, cacheKey, loadStats]
  );

  const toggleReadyForKey = useCallback(
    async (targetKey: string): Promise<boolean> => {
      if (!targetKey || !currentAuthor) return false;
      const cur = statsMapRef.current[targetKey] || EMPTY_CARD_STAT;
      const nextReady = !cur.isReady;
      const nextCount = Math.max(0, cur.readyCount + (nextReady ? 1 : -1));

      const optimistic: Record<string, CardSocialStat> = {
        ...statsMapRef.current,
        [targetKey]: {
          ...cur,
          readyCount: nextCount,
          isReady: nextReady,
        },
      };
      setStatsMap(optimistic);
      writeCache(cacheKey, optimistic);

      const { error } = nextReady
        ? await supabase
            .from('branch_ready')
            .upsert([{ category, combo_key: targetKey, author: currentAuthor }])
        : await supabase
            .from('branch_ready')
            .delete()
            .eq('category', category)
            .eq('combo_key', targetKey)
            .eq('author', currentAuthor);

      if (error) {
        alert('Ошибка: ' + error.message);
        await loadStats();
        return false;
      }
      return true;
    },
    [category, currentAuthor, cacheKey, loadStats]
  );

  const clearCardUnread = useCallback(
    (targetKey: string) => {
      if (!targetKey) return;
      setStatsMap((prev) => {
        const cur = prev[targetKey];
        if (!cur || cur.unreadCount === 0) return prev;
        const next = {
          ...prev,
          [targetKey]: { ...cur, unreadCount: 0 },
        };
        writeCache(cacheKey, next);
        return next;
      });
    },
    [cacheKey]
  );

  const refreshSingleCardStat = useCallback(
    async (targetKey: string) => {
      if (!targetKey) return;
      const [subsRes, unread, readyRes, sharesRes] = await Promise.all([
        supabase
          .from('chat_subs')
          .select('author')
          .eq('category', category)
          .eq('combo_key', targetKey),
        currentAuthor
          ? countUnreadForAuthor(currentAuthor, category, targetKey)
          : Promise.resolve(0),
        supabase
          .from('branch_ready')
          .select('author')
          .eq('category', category)
          .eq('combo_key', targetKey),
        supabase
          .from('branch_shares')
          .select('author')
          .eq('category', category)
          .eq('combo_key', targetKey),
      ]);

      const subsList = subsRes.data || [];
      const readyList = readyRes.data || [];
      const sharesList = sharesRes.data || [];

      const isSub = Boolean(
        authorNorm &&
          subsList.some((r: any) => String(r.author || '').trim().toLowerCase() === authorNorm)
      );

      const updated: CardSocialStat = {
        subCount: subsList.length,
        isSubscribed: isSub,
        unreadCount: isSub ? unread : 0,
        readyCount: readyList.length,
        isReady: Boolean(
          authorNorm &&
            readyList.some((r: any) => String(r.author || '').trim().toLowerCase() === authorNorm)
        ),
        shareCount: sharesList.length,
        isShared: Boolean(
          authorNorm &&
            sharesList.some((r: any) => String(r.author || '').trim().toLowerCase() === authorNorm)
        ),
      };

      setStatsMap((prev) => {
        const next = { ...prev, [targetKey]: updated };
        writeCache(cacheKey, next);
        return next;
      });
    },
    [category, currentAuthor, authorNorm, cacheKey]
  );

  return {
    statsMap,
    recordShare,
    toggleReadyForKey,
    clearCardUnread,
    refreshSingleCardStat,
  };
}
