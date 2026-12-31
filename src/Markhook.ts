import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { supabase } from './Client';
import { type CategoryId } from './Types';
import { readCache, writeCache } from './Cache';

export interface BookmarkStat {
  count: number;
  bookmarked: boolean;
}

const EMPTY_STAT: BookmarkStat = { count: 0, bookmarked: false };

export function useBranchBookmarks(
  category: CategoryId,
  comboKey: string,
  cardKeys: string[],
  currentAuthor: string,
  _hasPath: boolean,
  paused: boolean
) {
  const uniqueKeys = useMemo(
    () => Array.from(new Set([comboKey, ...cardKeys].filter(Boolean))).sort(),
    [comboKey, cardKeys]
  );
  const keysSig = uniqueKeys.join('|||');
  const authorNorm = currentAuthor.trim().toLowerCase();
  const cacheKey = `branch_bookmarks_v2::${category}::${authorNorm}::${keysSig}`;

  const [bookmarksMap, setBookmarksMap] = useState<Record<string, BookmarkStat>>(
    () => readCache<Record<string, BookmarkStat>>(cacheKey) || {}
  );
  const [bookmarkingKey, setBookmarkingKey] = useState<string | null>(null);

  const bookmarksMapRef = useRef(bookmarksMap);
  bookmarksMapRef.current = bookmarksMap;
  const bookmarkingKeyRef = useRef(bookmarkingKey);
  bookmarkingKeyRef.current = bookmarkingKey;

  const loadBookmarks = useCallback(async () => {
    if (!keysSig || uniqueKeys.length === 0) {
      setBookmarksMap({});
      return;
    }

    const { data, error } = await supabase
      .from('branch_bookmarks')
      .select('combo_key, author')
      .eq('category', category)
      .in('combo_key', uniqueKeys);

    if (error) return;

    const next: Record<string, BookmarkStat> = {};
    for (const k of uniqueKeys) {
      next[k] = { count: 0, bookmarked: false };
    }

    for (const row of data || []) {
      const k = String(row.combo_key || '');
      if (!next[k]) continue;
      next[k].count += 1;
      if (authorNorm && String(row.author || '').trim().toLowerCase() === authorNorm) {
        next[k].bookmarked = true;
      }
    }

    setBookmarksMap(next);
    writeCache(cacheKey, next);
  }, [category, keysSig, uniqueKeys, authorNorm, cacheKey]);

  useEffect(() => {
    const cached = readCache<Record<string, BookmarkStat>>(cacheKey);
    if (cached) {
      setBookmarksMap(cached);
    }
    if (!paused) {
      loadBookmarks();
    }
  }, [cacheKey, paused, loadBookmarks]);

  useEffect(() => {
    if (paused || !keysSig) return;

    const watchedSet = new Set(uniqueKeys);
    const channel = supabase
      .channel(`branch_bookmarks_${category}_${uniqueKeys[0]?.slice(0, 24) || 'root'}_${uniqueKeys.length}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'branch_bookmarks' },
        (payload) => {
          const row = (payload.new || payload.old) as any;
          if (!row) return;
          if (row.category && row.category !== category) return;
          if (row.combo_key && !watchedSet.has(String(row.combo_key))) return;
          loadBookmarks();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [category, keysSig, uniqueKeys, paused, loadBookmarks]);

  const toggleBookmark = useCallback(
    async (targetKey: string, e?: React.MouseEvent) => {
      e?.stopPropagation();
      if (!targetKey || !currentAuthor || bookmarkingKeyRef.current === targetKey) return;

      bookmarkingKeyRef.current = targetKey;
      setBookmarkingKey(targetKey);

      const cur = bookmarksMapRef.current[targetKey] || EMPTY_STAT;
      const nextBookmarked = !cur.bookmarked;
      const nextCount = Math.max(0, cur.count + (nextBookmarked ? 1 : -1));

      const optimistic: Record<string, BookmarkStat> = {
        ...bookmarksMapRef.current,
        [targetKey]: { count: nextCount, bookmarked: nextBookmarked },
      };
      setBookmarksMap(optimistic);
      writeCache(cacheKey, optimistic);

      const { error } = nextBookmarked
        ? await supabase
            .from('branch_bookmarks')
            .upsert([{ category, combo_key: targetKey, author: currentAuthor }])
        : await supabase
            .from('branch_bookmarks')
            .delete()
            .eq('category', category)
            .eq('combo_key', targetKey)
            .eq('author', currentAuthor);

      bookmarkingKeyRef.current = null;
      setBookmarkingKey(null);

      if (error) {
        alert('Ошибка закладки: ' + error.message);
        await loadBookmarks();
      }
    },
    [category, currentAuthor, cacheKey, loadBookmarks]
  );

  return {
    bookmarksMap,
    bookmarkingKey,
    toggleBookmark,
  };
}
