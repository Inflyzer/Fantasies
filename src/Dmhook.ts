import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from './Client';
import { type ChatMessage } from './Types';
import { deleteChatFiles } from './Upload';
import {
  makeDirectRoomKey,
  markDirectRead,
  sendDirectMessage,
  purgeDirectRoomIfEmpty,
} from './Dmlist';
import { getLocalDraft, setLocalDraft } from './Drafts';
import { readCache, writeCache } from './Cache';
import { useChatAttachments } from './Attachhook';

const PAGE_SIZE = 50;

function extractStoragePathsFromMessage(msg: ChatMessage): string[] {
  const urls: string[] = [];
  if (Array.isArray(msg.attachments)) {
    for (const a of msg.attachments) if (a?.url) urls.push(a.url);
  }
  if (msg.file_url) urls.push(msg.file_url);

  const paths = new Set<string>();
  const marker = '/chat-files/';
  for (const url of urls) {
    const idx = url.indexOf(marker);
    if (idx !== -1) {
      const raw = url.slice(idx + marker.length).split('?')[0];
      if (raw) paths.add(decodeURIComponent(raw));
    }
  }
  return Array.from(paths);
}

function mapRowToMsg(row: any): ChatMessage {
  return {
    id: row.id,
    seq_id: row.seq_id,
    author: row.sender,
    text: row.text || '',
    created_at: row.created_at,
    file_url: row.file_url,
    file_name: row.file_name,
    file_type: row.file_type,
    attachments: row.attachments,
  };
}

export function useDirectChatController(
  currentAuthor: string,
  peerAuthor: string,
  onRead?: () => void
) {
  const roomKey = makeDirectRoomKey(currentAuthor, peerAuthor);
  const msgCacheKey = `dm_msgs::${roomKey}`;

  const [messages, setMessages] = useState<ChatMessage[]>(() => readCache<ChatMessage[]>(msgCacheKey) || []);
  const [text, setTextState] = useState('');
  const [editingMsgId, setEditingMsgId] = useState<string | null>(null);
  const [loading, setLoading] = useState(() => readCache<ChatMessage[]>(msgCacheKey) === null);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [hasMoreOlder, setHasMoreOlder] = useState(false);
  const [firstUnreadId, setFirstUnreadId] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  const editingIdRef = useRef<string | null>(null);
  editingIdRef.current = editingMsgId;

  const messagesRef = useRef<ChatMessage[]>(messages);
  messagesRef.current = messages;
  const loadingOlderRef = useRef(false);
  const hasMoreOlderRef = useRef(false);
  hasMoreOlderRef.current = hasMoreOlder;

  const handleBeforeAttach = useCallback(() => {
    setEditingMsgId(null);
  }, []);

  const att = useChatAttachments(handleBeforeAttach);

  const setText = useCallback(
    (val: string) => {
      setTextState(val);
      if (!editingIdRef.current) {
        setLocalDraft(currentAuthor, 'direct', roomKey, val);
      }
    },
    [currentAuthor, roomKey]
  );

  useEffect(() => {
    const local = getLocalDraft(currentAuthor, 'direct', roomKey);
    setTextState(local?.text || '');
  }, [currentAuthor, roomKey]);

  const syncRead = useCallback(async () => {
    await markDirectRead(roomKey, currentAuthor);
    onRead?.();
  }, [roomKey, currentAuthor, onRead]);

  useEffect(() => {
    let active = true;
    setFirstUnreadId(null);
    setHasMoreOlder(false);

    const cached = readCache<ChatMessage[]>(msgCacheKey);
    if (cached) {
      setMessages(cached);
      setLoading(false);
    } else {
      setLoading(true);
    }

    (async () => {
      const [readRes, latestRes] = await Promise.all([
        supabase
          .from('direct_reads')
          .select('last_read_seq')
          .eq('room_key', roomKey)
          .eq('author', currentAuthor)
          .maybeSingle(),
        supabase
          .from('direct_messages')
          .select('id, seq_id, sender, text, created_at, file_url, file_name, file_type, attachments')
          .eq('room_key', roomKey)
          .order('seq_id', { ascending: false })
          .limit(PAGE_SIZE + 1),
      ]);

      if (!active) return;

      const lastReadSeq = Number(readRes.data?.last_read_seq || 0);
      const rawLatest = latestRes.data || [];
      let more = rawLatest.length > PAGE_SIZE;
      let pageRows = rawLatest.slice(0, PAGE_SIZE).reverse();

      const oldestLoadedSeq = pageRows.length > 0 ? Number(pageRows[0].seq_id || 0) : 0;
      const hasUnreadAbove =
        pageRows.length > 0 &&
        oldestLoadedSeq > lastReadSeq + 1 &&
        pageRows.some(
          (r: any) =>
            Number(r.seq_id || 0) > lastReadSeq &&
            String(r.sender || '').toLowerCase() !== currentAuthor.toLowerCase()
        );

      if (hasUnreadAbove) {
        const { data: unreadAll } = await supabase
          .from('direct_messages')
          .select('id, seq_id, sender, text, created_at, file_url, file_name, file_type, attachments')
          .eq('room_key', roomKey)
          .gt('seq_id', lastReadSeq)
          .order('seq_id', { ascending: true });

        if (!active) return;

        if (unreadAll && unreadAll.length > 0) {
          pageRows = unreadAll;
          const firstSeq = Number(unreadAll[0].seq_id || 0);
          if (firstSeq > 1) {
            const { data: beforeCheck } = await supabase
              .from('direct_messages')
              .select('id')
              .eq('room_key', roomKey)
              .lt('seq_id', firstSeq)
              .limit(1);
            if (!active) return;
            more = Boolean(beforeCheck && beforeCheck.length > 0);
          } else {
            more = false;
          }
        }
      }

      const mapped = pageRows.map(mapRowToMsg);
      const firstUnread = mapped.find(
        (m) =>
          Number(m.seq_id || 0) > lastReadSeq &&
          m.author.toLowerCase() !== currentAuthor.toLowerCase()
      );

      setMessages(mapped);
      setHasMoreOlder(more);
      setFirstUnreadId(firstUnread ? firstUnread.id : null);
      writeCache(msgCacheKey, mapped.slice(-PAGE_SIZE));
      setLoading(false);
      await syncRead();
    })();

    const channel = supabase
      .channel(`dm_${roomKey}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'direct_messages', filter: `room_key=eq.${roomKey}` },
        async (payload) => {
          if (payload.eventType === 'INSERT') {
            const newMsg = mapRowToMsg(payload.new);
            setMessages((prev) => {
              const next = prev.some((m) => m.id === newMsg.id) ? prev : [...prev, newMsg];
              writeCache(msgCacheKey, next.slice(-PAGE_SIZE));
              return next;
            });
            await syncRead();
          } else if (payload.eventType === 'UPDATE') {
            const upd = mapRowToMsg(payload.new);
            setMessages((prev) => {
              const next = prev.map((m) => (m.id === upd.id ? upd : m));
              writeCache(msgCacheKey, next.slice(-PAGE_SIZE));
              return next;
            });
          } else if (payload.eventType === 'DELETE') {
            const oldId = (payload.old as { id: string }).id;
            setMessages((prev) => {
              const next = prev.filter((m) => m.id !== oldId);
              writeCache(msgCacheKey, next.slice(-PAGE_SIZE));
              return next;
            });
          }
        }
      )
      .subscribe();

    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
  }, [roomKey, currentAuthor, msgCacheKey, syncRead]);

  const loadOlderMessages = useCallback(async () => {
    if (loadingOlderRef.current || !hasMoreOlderRef.current) return;
    const currentList = messagesRef.current;
    if (currentList.length === 0) return;

    const oldest = currentList[0];
    const oldestSeq = Number(oldest.seq_id || 0);

    loadingOlderRef.current = true;
    setLoadingOlder(true);

    let query = supabase
      .from('direct_messages')
      .select('id, seq_id, sender, text, created_at, file_url, file_name, file_type, attachments')
      .eq('room_key', roomKey);

    if (oldestSeq > 0) {
      query = query.lt('seq_id', oldestSeq).order('seq_id', { ascending: false });
    } else {
      query = query.lt('created_at', oldest.created_at).order('created_at', { ascending: false });
    }

    const { data } = await query.limit(PAGE_SIZE + 1);
    const rows = data || [];
    const more = rows.length > PAGE_SIZE;
    const olderMapped = rows.slice(0, PAGE_SIZE).reverse().map(mapRowToMsg);

    setHasMoreOlder(more);
    if (olderMapped.length > 0) {
      setMessages((prev) => {
        const existing = new Set(prev.map((m) => m.id));
        const unique = olderMapped.filter((m) => !existing.has(m.id));
        return unique.length > 0 ? [...unique, ...prev] : prev;
      });
    }

    loadingOlderRef.current = false;
    setLoadingOlder(false);
  }, [roomKey]);

  const startEditingMsg = (m: ChatMessage) => {
    setEditingMsgId(m.id);
    setTextState(m.text);
  };

  const cancelEditingMsg = () => {
    setEditingMsgId(null);
    const saved = getLocalDraft(currentAuthor, 'direct', roomKey);
    setTextState(saved?.text || '');
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = text.trim();
    const { savedItems, readyAttachments } = att.takePendingSnapshot();

    if ((!clean && readyAttachments.length === 0) || sending || att.isAnyUploading) {
      if (savedItems.length > 0) att.restorePendingSnapshot(savedItems);
      return;
    }
    setSending(true);

    if (editingMsgId) {
      const targetId = editingMsgId;
      setEditingMsgId(null);
      const savedDraft = getLocalDraft(currentAuthor, 'direct', roomKey);
      setTextState(savedDraft?.text || '');
      const { error } = await supabase
        .from('direct_messages')
        .update({ text: clean })
        .eq('id', targetId);
      setSending(false);
      if (error) alert('Не удалось изменить: ' + error.message);
      else {
        setMessages((prev) => {
          const next = prev.map((m) => (m.id === targetId ? { ...m, text: clean } : m));
          writeCache(msgCacheKey, next.slice(-PAGE_SIZE));
          return next;
        });
      }
      return;
    }

    setTextState('');
    setLocalDraft(currentAuthor, 'direct', roomKey, '');
    setFirstUnreadId(null);

    const { data, error } = await sendDirectMessage(
      currentAuthor,
      peerAuthor,
      clean,
      readyAttachments
    );
    setSending(false);
    if (error) {
      alert('Не удалось отправить: ' + error.message);
      setTextState(clean);
      setLocalDraft(currentAuthor, 'direct', roomKey, clean);
      att.restorePendingSnapshot(savedItems);
    } else if (data) {
      att.revokePreviewUrls(savedItems);
      setMessages((prev) => {
        const next = prev.some((m) => m.id === data.id) ? prev : [...prev, data];
        writeCache(msgCacheKey, next.slice(-PAGE_SIZE));
        return next;
      });
      onRead?.();
    }
  };

  const handleDeleteMsg = async (id: string) => {
    if (!confirm('Удалить это сообщение?')) return;
    if (editingMsgId === id) {
      cancelEditingMsg();
    }

    const targetMsg = messages.find((m) => m.id === id);
    const pathsToDelete = targetMsg ? extractStoragePathsFromMessage(targetMsg) : [];

    const { error } = await supabase.from('direct_messages').delete().eq('id', id);
    if (!error) {
      setMessages((prev) => {
        const next = prev.filter((m) => m.id !== id);
        writeCache(msgCacheKey, next.slice(-PAGE_SIZE));
        return next;
      });
      if (pathsToDelete.length > 0) await deleteChatFiles(pathsToDelete);
      await purgeDirectRoomIfEmpty(roomKey);
    } else {
      alert('Ошибка удаления: ' + error.message);
    }
  };

  return {
    messages,
    text,
    setText,
    pendingFiles: att.pendingFiles,
    editingMsgId,
    startEditingMsg,
    cancelEditingMsg,
    loading,
    loadingOlder,
    hasMoreOlder,
    firstUnreadId,
    loadOlderMessages,
    sending,
    syncRead,
    removePendingFile: att.removePendingFile,
    clearAllPending: att.clearAllPending,
    handleFilesSelect: att.handleFilesSelect,
    handleSend,
    handleDeleteMsg,
  };
}
