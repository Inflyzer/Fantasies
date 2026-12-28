import { useState, useEffect, useCallback } from 'react';
import { supabase } from './Client';
import { type CategoryId } from './Types';
import {
  fetchFeedBranchStats,
  fetchCardsLikes,
  fetchCardsViews,
  recordBranchView,
} from './Stats';

export function useFeedStats(
  category: CategoryId,
  comboKey: string,
  cardKeys: string[],
  currentAuthor: string,
  hasPath: boolean,
  paused: boolean
) {
  const [msgCount, setMsgCount] = useState(0);
  const [unreadCount, setUnreadCount] = useState(0);
  const [likesCount, setLikesCount] = useState(0);
  const [isLiked, setIsLiked] = useState(false);
  const [viewsCount, setViewsCount] = useState(0);
  const [liking, setLiking] = useState(false);
  const [cardLikesMap, setCardLikesMap] = useState<Map<string, { count: number; liked: boolean }>>(new Map());
  const [cardViewsMap, setCardViewsMap] = useState<Map<string, number>>(new Map());
  const [likingCardKey, setLikingCardKey] = useState<string | null>(null);

  const loadStats = useCallback(async () => {
    const stats = await fetchFeedBranchStats(category, comboKey, currentAuthor, hasPath);
    setMsgCount(stats.msgCount);
    setUnreadCount(stats.unreadCount);
    setLikesCount(stats.likesCount);
    setIsLiked(stats.isLiked);
    setViewsCount(stats.viewsCount);
  }, [category, comboKey, currentAuthor, hasPath]);

  const loadCardsMeta = useCallback(async () => {
    if (cardKeys.length === 0) {
      setCardLikesMap(new Map());
      setCardViewsMap(new Map());
      return;
    }
    const [likesMap, viewsMap] = await Promise.all([
      fetchCardsLikes(category, cardKeys, currentAuthor),
      fetchCardsViews(category, cardKeys, currentAuthor),
    ]);
    setCardLikesMap(likesMap);
    setCardViewsMap(viewsMap);
  }, [category, cardKeys, currentAuthor]);

  useEffect(() => {
    if (!paused) {
      if (hasPath && currentAuthor) {
        recordBranchView(category, comboKey, currentAuthor);
      }
      loadStats();
      loadCardsMeta();
    }
  }, [category, comboKey, currentAuthor, hasPath, paused, loadStats, loadCardsMeta]);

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
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [category, comboKey, paused, loadStats]);

  const toggleLike = async () => {
    if (!hasPath || liking) return;
    setLiking(true);
    const next = !isLiked;
    setIsLiked(next);
    setLikesCount((c) => Math.max(0, c + (next ? 1 : -1)));
    const { error } = next
      ? await supabase.from('branch_likes').upsert([{ category, combo_key: comboKey, author: currentAuthor }])
      : await supabase
          .from('branch_likes')
          .delete()
          .eq('category', category)
          .eq('combo_key', comboKey)
          .eq('author', currentAuthor);
    if (error) {
      alert('Ошибка: ' + error.message);
      await loadStats();
    }
    setLiking(false);
  };

  const toggleCardLike = async (e: React.MouseEvent, targetKey: string) => {
    e.stopPropagation();
    if (likingCardKey === targetKey) return;
    setLikingCardKey(targetKey);
    const prev = cardLikesMap.get(targetKey) || { count: 0, liked: false };
    const nextLiked = !prev.liked;
    setCardLikesMap((m) =>
      new Map(m).set(targetKey, { count: Math.max(0, prev.count + (nextLiked ? 1 : -1)), liked: nextLiked })
    );
    const { error } = nextLiked
      ? await supabase.from('branch_likes').upsert([{ category, combo_key: targetKey, author: currentAuthor }])
      : await supabase
          .from('branch_likes')
          .delete()
          .eq('category', category)
          .eq('combo_key', targetKey)
          .eq('author', currentAuthor);
    if (error) {
      alert('Ошибка: ' + error.message);
      await loadCardsMeta();
    }
    setLikingCardKey(null);
  };

  return {
    msgCount,
    unreadCount,
    setUnreadCount,
    likesCount,
    isLiked,
    viewsCount,
    liking,
    toggleLike,
    cardLikesMap,
    cardViewsMap,
    likingCardKey,
    toggleCardLike,
  };
}
