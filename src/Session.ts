import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from './Db';
import { ChainRecord } from './Tree';
import { cleanupOrphanChats } from './Clean';

export interface ActiveChat {
  path: string[];
  displayPath: string[];
}

export type AppView = 'hub' | 'feed' | 'create' | 'manage' | 'chats' | 'bookmarks' | 'profile';

export function useAppSession() {
  const [session, setSession] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [chains, setChains] = useState<ChainRecord[]>([]);
  const [myAvatar, setMyAvatar] = useState<string | null>(null);
  const [totalUnread, setTotalUnread] = useState(0);

  const [view, setView] = useState<AppView>('hub');
  const [selectedPath, setSelectedPath] = useState<string[]>([]);
  const [editingChain, setEditingChain] = useState<ChainRecord | null>(null);
  const [activeChat, setActiveChat] = useState<ActiveChat | null>(null);
  const [viewingUserId, setViewingUserId] = useState<string | null>(null);
  const [viewingUserNick, setViewingUserNick] = useState<string | null>(null);

  const cleanupDoneRef = useRef(false);
  const userId = session?.user?.id;

  const fetchChains = useCallback(async () => {
    const { data, error } = await supabase
      .from('chains')
      .select('id, user_id, floors')
      .order('created_at', { ascending: false });

    if (!error && data) {
      setChains(data);
      if (!cleanupDoneRef.current) {
        cleanupDoneRef.current = true;
        cleanupOrphanChats(data);
      }
    }
  }, []);

  const fetchMyAvatar = useCallback(async (uid: string) => {
    const { data } = await supabase
      .from('user_avatars')
      .select('url')
      .eq('user_id', uid)
      .maybeSingle();
    setMyAvatar(data?.url || null);
  }, []);

  const refreshTotalUnread = useCallback(async () => {
    if (!userId) {
      setTotalUnread(0);
      return;
    }
    const { data: subs } = await supabase
      .from('chat_subs')
      .select('combo_key, last_read_seq')
      .eq('user_id', userId);

    if (!subs || subs.length === 0) {
      setTotalUnread(0);
      return;
    }

    const keys = subs.map((s: any) => s.combo_key);
    const { data: msgs } = await supabase
      .from('branch_messages')
      .select('combo_key, seq_id')
      .in('combo_key', keys);

    const subMap = new Map<string, number>();
    subs.forEach((s: any) => subMap.set(s.combo_key, Number(s.last_read_seq || 0)));

    let count = 0;
    (msgs || []).forEach((m: any) => {
      const readSeq = subMap.get(m.combo_key);
      if (readSeq !== undefined && Number(m.seq_id || 0) > readSeq) count += 1;
    });

    setTotalUnread(count);
  }, [userId]);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (session) {
      fetchChains();
      fetchMyAvatar(session.user.id);
    } else {
      setMyAvatar(null);
      setTotalUnread(0);
    }
  }, [session, fetchChains, fetchMyAvatar]);

  useEffect(() => {
    if (!userId) return;
    refreshTotalUnread();

    const channel = supabase
      .channel(`global-unread-${userId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'branch_messages' },
        () => refreshTotalUnread()
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'chat_subs', filter: `user_id=eq.${userId}` },
        () => refreshTotalUnread()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId, refreshTotalUnread]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setView('hub');
    setSelectedPath([]);
    setEditingChain(null);
    setActiveChat(null);
    setViewingUserId(null);
    setViewingUserNick(null);
  };

  const handleDeleteAccount = async () => {
    if (!session) return;
    const uid = session.user.id;

    try {
      const { data: files } = await supabase.storage.from('avatars').list(uid);
      if (files && files.length > 0) {
        const pathsToRemove = files.map((f: any) => `${uid}/${f.name}`);
        await supabase.storage.from('avatars').remove(pathsToRemove);
      }
    } catch (e) {
      console.warn('Не удалось очистить файлы пользователя:', e);
    }

    const { error } = await supabase.rpc('delete_user');
    if (error) {
      alert('Ошибка удаления аккаунта: ' + error.message);
      return;
    }

    await handleLogout();
  };

  return {
    session,
    loading,
    chains,
    fetchChains,
    myAvatar,
    setMyAvatar,
    totalUnread,
    refreshTotalUnread,
    view,
    setView,
    selectedPath,
    setSelectedPath,
    editingChain,
    setEditingChain,
    activeChat,
    setActiveChat,
    viewingUserId,
    setViewingUserId,
    viewingUserNick,
    setViewingUserNick,
    handleLogout,
    handleDeleteAccount
  };
}
