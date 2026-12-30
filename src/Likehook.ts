import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { supabase } from './Client';
import { type CategoryId } from './Types';
import { readCache, writeCache } from './Cache';

export interface LikeStat {
  count: number;
  liked: boolean;
}

const EMPTY_STAT: LikeStat = { count: 0, liked: false };

export function useBranchLikes(
  category: CategoryId,
  keys: string[],
  currentAuthor: string,
  paused = false
) {
  const uniqueKeys = useMemo(
    () => Array.from(new Set(keys.filter(Boolean))).sort(),
    [keys]
  );
  const keysSig = uniqueKeys.join('|||');
  const authorNorm = currentAuthor.trim().toLowerCase();
  const cacheKey = `branch_likes_v1::${category}::${authorNorm}::${keysSig}`;

  const [likesMap, setLikesMap] = useState<Record<string, LikeStat>>(
    () => readCache<Record<string, LikeStat>>(cacheKey) || {}
  );
  const [togglingKey, setTogglingKey] = useState<string | null>(null);

  const likesMapRef = useRef(likesMap);
  likesMapRef.current = likesMap;
  const togglingKeyRef = useRef(togglingKey);
  togglingKeyRef.current = togglingKey;

  const loadLikes = useCallback(async () => {
    if (!keysSig || uniqueKeys.length === 0) {
      setLikesMap({});
      return;
    }

    const { data, error } = await supabase
      .from('branch_likes')
      .select('combo_key, author')
      .eq('category', category)
      .in('combo_key', uniqueKeys);

    if (error) return;

    const next: Record<string, LikeStat> = {};
    for (const k of uniqueKeys) {
      next[k] = { count: 0, liked: false };
    }

    for (const row of data || []) {
      const k = String(row.combo_key || '');
      if (!next[k]) continue;
      next[k].count += 1;
      if (authorNorm && String(row.author || '').trim().toLowerCase() === authorNorm) {
        next[k].liked = true;
      }
    }

    setLikesMap(next);
    writeCache(cacheKey, next);
  }, [category, keysSig, uniqueKeys, authorNorm, cacheKey]);

  useEffect(() => {
    const cached = readCache<Record<string, LikeStat>>(cacheKey);
    if (cached) {
      setLikesMap(cached);
    }
    if (!paused) {
      loadLikes();
    }
  }, [cacheKey, paused, loadLikes]);

  useEffect(() => {
    if (paused || !keysSig) return;

    const watchedSet = new Set(uniqueKeys);
    const channel = supabase
      .channel(`branch_likes_${category}_${uniqueKeys[0]?.slice(0, 24) || 'root'}_${uniqueKeys.length}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'branch_likes' },
        (payload) => {
          const row = (payload.new || payload.old) as any;
          if (!row) return;
          if (row.category && row.category !== category) return;
          if (row.combo_key && !watchedSet.has(String(row.combo_key))) return;
          loadLikes();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [category, keysSig, uniqueKeys, paused, loadLikes]);

  const toggleLike = useCallback(
    async (targetKey: string, e?: React.MouseEvent) => {
      e?.stopPropagation();
      if (!targetKey || !currentAuthor || togglingKeyRef.current === targetKey) return;

      togglingKeyRef.current = targetKey;
      setTogglingKey(targetKey);

      const cur = likesMapRef.current[targetKey] || EMPTY_STAT;
      const nextLiked = !cur.liked;
      const nextCount = Math.max(0, cur.count + (nextLiked ? 1 : -1));

      const optimistic: Record<string, LikeStat> = {
        ...likesMapRef.current,
        [targetKey]: { count: nextCount, liked: nextLiked },
      };
      setLikesMap(optimistic);
      writeCache(cacheKey, optimistic);

      const { error } = nextLiked
        ? await supabase
            .from('branch_likes')
            .upsert([{ category, combo_key: targetKey, author: currentAuthor }])
        : await supabase
            .from('branch_likes')
            .delete()
            .eq('category', category)
            .eq('combo_key', targetKey)
            .eq('author', currentAuthor);

      togglingKeyRef.current = null;
      setTogglingKey(null);

      if (error) {
        alert('Ошибка лайка: ' + error.message);
        await loadLikes();
      }
    },
    [category, currentAuthor, cacheKey, loadLikes]
  );

  return {
    likesMap,
    togglingKey,
    toggleLike,
  };
}
