import { useEffect, useState, useCallback } from 'react';
import { supabase } from './Client';
import { countUnreadForAuthor } from './Stats';
import { countDirectUnread } from './Dmlist';

export function useUnreadCounters(displayName: string) {
  const [totalUnread, setTotalUnread] = useState(0);
  const [directUnread, setDirectUnread] = useState(0);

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

  return {
    totalUnread,
    directUnread,
    refreshTotalUnread,
    refreshDirectUnread,
  };
}
