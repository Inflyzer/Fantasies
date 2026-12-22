import { useState, useEffect, useCallback } from 'react';
import { supabase } from './Db';
import { fetchFeedBranchStats, fetchCardsLikes } from './Stats';

export function useFeedStats(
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
                    const [liking, setLiking] = useState(false);
                      const [cardLikesMap, setCardLikesMap] = useState<Map<string, { count: number; liked: boolean }>>(new Map());
                        const [likingCardKey, setLikingCardKey] = useState<string | null>(null);

                          const loadStats = useCallback(async () => {
                              const stats = await fetchFeedBranchStats(comboKey, currentAuthor, hasPath);
                                  setMsgCount(stats.msgCount);
                                      setUnreadCount(stats.unreadCount);
                                          setLikesCount(stats.likesCount);
                                              setIsLiked(stats.isLiked);
                                                }, [comboKey, currentAuthor, hasPath]);

                                                  const loadCardsLikes = useCallback(async () => {
                                                      if (cardKeys.length === 0) return setCardLikesMap(new Map());
                                                          const map = await fetchCardsLikes(cardKeys, currentAuthor);
                                                              setCardLikesMap(map);
                                                                }, [cardKeys, currentAuthor]);

                                                                  useEffect(() => {
                                                                      if (!paused) {
                                                                            loadStats();
                                                                                  loadCardsLikes();
                                                                                      }
                                                                                        }, [loadStats, loadCardsLikes, paused]);

                                                                                          useEffect(() => {
                                                                                              const channel = supabase
                                                                                                    .channel(`feed_stats_${comboKey}`)
                                                                                                          .on('postgres_changes', { event: '*', schema: 'public', table: 'branch_messages', filter: `combo_key=eq.${comboKey}` }, () => {
                                                                                                                  if (!paused) loadStats();
                                                                                                                        })
                                                                                                                              .subscribe();
                                                                                                                                  return () => { supabase.removeChannel(channel); };
                                                                                                                                    }, [comboKey, paused, loadStats]);

                                                                                                                                      const toggleLike = async () => {
                                                                                                                                          if (!hasPath || liking) return;
                                                                                                                                              setLiking(true);
                                                                                                                                                  const next = !isLiked;
                                                                                                                                                      setIsLiked(next);
                                                                                                                                                          setLikesCount((c) => Math.max(0, c + (next ? 1 : -1)));
                                                                                                                                                              const { error } = next
                                                                                                                                                                    ? await supabase.from('branch_likes').upsert([{ combo_key: comboKey, author: currentAuthor }])
                                                                                                                                                                          : await supabase.from('branch_likes').delete().eq('combo_key', comboKey).eq('author', currentAuthor);
                                                                                                                                                                              if (error) { alert('Ошибка: ' + error.message); await loadStats(); }
                                                                                                                                                                                  setLiking(false);
                                                                                                                                                                                    };

                                                                                                                                                                                      const toggleCardLike = async (e: React.MouseEvent, targetKey: string) => {
                                                                                                                                                                                          e.stopPropagation();
                                                                                                                                                                                              if (likingCardKey === targetKey) return;
                                                                                                                                                                                                  setLikingCardKey(targetKey);
                                                                                                                                                                                                      const prev = cardLikesMap.get(targetKey) || { count: 0, liked: false };
                                                                                                                                                                                                          const nextLiked = !prev.liked;
                                                                                                                                                                                                              setCardLikesMap((m) => new Map(m).set(targetKey, { count: Math.max(0, prev.count + (nextLiked ? 1 : -1)), liked: nextLiked }));
                                                                                                                                                                                                                  const { error } = nextLiked
                                                                                                                                                                                                                        ? await supabase.from('branch_likes').upsert([{ combo_key: targetKey, author: currentAuthor }])
                                                                                                                                                                                                                              : await supabase.from('branch_likes').delete().eq('combo_key', targetKey).eq('author', currentAuthor);
                                                                                                                                                                                                                                  if (error) { alert('Ошибка: ' + error.message); await loadCardsLikes(); }
                                                                                                                                                                                                                                      setLikingCardKey(null);
                                                                                                                                                                                                                                        };

                                                                                                                                                                                                                                          return {
                                                                                                                                                                                                                                              msgCount, unreadCount, setUnreadCount, likesCount, isLiked, liking,
                                                                                                                                                                                                                                                  toggleLike, cardLikesMap, likingCardKey, toggleCardLike,
                                                                                                                                                                                                                                                    };
                                                                                                                                                                                                                                                    }

                                                                                                                                                                                                                                                    