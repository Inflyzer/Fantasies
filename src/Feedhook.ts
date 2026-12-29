import { useState, useEffect, useCallback } from 'react';
import { supabase } from './Client';
import { type CategoryId } from './Types';
import { countUnreadForAuthor } from './Stats';

export function useFeedStats(
  category: CategoryId,
  comboKey: string,
  currentAuthor: string,
  hasPath: boolean,
  paused: boolean
) {
  const [msgCount, setMsgCount] = useState(0);
  const [unreadCount, setUnreadCount] = useState(0);
  const [readyCount, setReadyCount] = useState(0);
  const [isReady, setIsReady] = useState(false);
  const [togglingReady, setTogglingReady] = useState(false);

  const loadStats = useCallback(async () => {
    const [totalRes, unread, readyRes] = await Promise.all([
      supabase
        .from('branch_messages')
        .select('id', { count: 'exact', head: true })
        .eq('category', category)
        .eq('combo_key', comboKey),
      currentAuthor ? countUnreadForAuthor(currentAuthor, category, comboKey) : Promise.resolve(0),
      hasPath
        ? supabase
            .from('branch_ready')
            .select('author')
            .eq('category', category)
            .eq('combo_key', comboKey)
        : Promise.resolve({ data: null }),
    ]);

    setMsgCount(totalRes.count || 0);
    setUnreadCount(unread);

    const readyRows = readyRes.data || [];
    setReadyCount(readyRows.length);
    const normMe = currentAuthor ? currentAuthor.trim().toLowerCase() : '';
    setIsReady(
      Boolean(
        normMe &&
          readyRows.some((r: any) => String(r.author || '').trim().toLowerCase() === normMe)
      )
    );
  }, [category, comboKey, currentAuthor, hasPath]);

  useEffect(() => {
    if (!paused) {
      loadStats();
    }
  }, [paused, loadStats]);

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

  const toggleReady = async () => {
    if (!hasPath || !currentAuthor || togglingReady) return;
    setTogglingReady(true);

    const nextReady = !isReady;
    setIsReady(nextReady);
    setReadyCount((c) => Math.max(0, c + (nextReady ? 1 : -1)));

    const { error } = nextReady
      ? await supabase
          .from('branch_ready')
          .upsert([{ category, combo_key: comboKey, author: currentAuthor }])
      : await supabase
          .from('branch_ready')
          .delete()
          .eq('category', category)
          .eq('combo_key', comboKey)
          .eq('author', currentAuthor);

    if (error) {
      alert('Ошибка: ' + error.message);
      await loadStats();
    }

    setTogglingReady(false);
  };

  return {
    msgCount,
    unreadCount,
    setUnreadCount,
    readyCount,
    isReady,
    togglingReady,
    toggleReady,
  };
}
