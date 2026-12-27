import { useState, useEffect, useCallback } from 'react';
import { supabase } from './Client';
import { type CategoryId } from './Types';

export function useBranchBookmarks(
  category: CategoryId,
  comboKey: string,
  cardKeys: string[],
  currentAuthor: string,
  hasPath: boolean,
  paused: boolean
) {
  const [bookmarkedSet, setBookmarkedSet] = useState<Set<string>>(new Set());
  const [bookmarkingKey, setBookmarkingKey] = useState<string | null>(null);

  const loadBookmarks = useCallback(async () => {
    if (paused) return;
    const keysToCheck = hasPath ? [comboKey, ...cardKeys] : cardKeys;
    if (keysToCheck.length === 0) {
      setBookmarkedSet(new Set());
      return;
    }
    const { data } = await supabase
      .from('branch_bookmarks')
      .select('combo_key')
      .eq('category', category)
      .eq('author', currentAuthor)
      .in('combo_key', keysToCheck);

    setBookmarkedSet(new Set((data || []).map((r: any) => String(r.combo_key))));
  }, [category, comboKey, cardKeys, currentAuthor, hasPath, paused]);

  useEffect(() => {
    loadBookmarks();
  }, [loadBookmarks]);

  const toggleBookmark = async (targetKey: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (targetKey === '__GLOBAL__' || bookmarkingKey === targetKey) return;
    setBookmarkingKey(targetKey);

    const nextBookmarked = !bookmarkedSet.has(targetKey);
    setBookmarkedSet((prev) => {
      const next = new Set(prev);
      if (nextBookmarked) next.add(targetKey);
      else next.delete(targetKey);
      return next;
    });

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

    if (error) {
      alert('Ошибка закладки: ' + error.message);
      await loadBookmarks();
    }
    setBookmarkingKey(null);
  };

  return {
    bookmarkedSet,
    bookmarkingKey,
    toggleBookmark,
  };
}
