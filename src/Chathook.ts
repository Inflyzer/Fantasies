import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from './Client';
import { type CategoryId, type ChatMessage } from './Types';
import { deleteChatFiles } from './Upload';
import { getLocalDraft, setLocalDraft } from './Drafts';
import { readCache, writeCache } from './Cache';
import { useChatAttachments } from './Attachhook';
import {
  extractStoragePathsFromMessage,
  fetchBranchChatMeta,
  fetchInitialBranchMessages,
  fetchOlderBranchMessages,
} from './Chatmeta';

const PAGE_SIZE = 50;

export function useChatController(
  category: CategoryId,
  path: string[],
  comboKey: string,
  currentAuthor: string,
  onRead?: () => void
) {
  const draftKey = `${category}::${comboKey}`;
  const msgCacheKey = `branch_msgs::${category}::${comboKey}`;

  const [messages, setMessages] = useState<ChatMessage[]>(() => readCache<ChatMessage[]>(msgCacheKey) || []);
  const [text, setTextState] = useState('');
  const [editingMsgId, setEditingMsgId] = useState<string | null>(null);
  const [loading, setLoading] = useState(() => readCache<ChatMessage[]>(msgCacheKey) === null);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [hasMoreOlder, setHasMoreOlder] = useState(false);
  const [firstUnreadId, setFirstUnreadId] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  const [isSubscribed, setIsSubscribed] = useState(false);
  const [subLoading, setSubLoading] = useState(true);

  const isSubscribedRef = useRef(false);
  isSubscribedRef.current = isSubscribed;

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
        setLocalDraft(currentAuthor, 'branch', draftKey, val);
      }
    },
    [currentAuthor, draftKey]
  );

  useEffect(() => {
    const local = getLocalDraft(currentAuthor, 'branch', draftKey);
    setTextState(local?.text || '');
  }, [currentAuthor, draftKey]);

  const syncRead = useCallback(
    async (force = false) => {
      if (!force && !isSubscribedRef.current) return;
      await supabase.rpc('mark_chat_read', {
        p_category: category,
        p_combo_key: comboKey,
        p_author: currentAuthor,
      });
      onRead?.();
    },
    [category, comboKey, currentAuthor, onRead]
  );

  useEffect(() => {
    let active = true;
    setSubLoading(true);
    fetchBranchChatMeta(category, comboKey, currentAuthor).then((meta) => {
      if (!active) return;
      isSubscribedRef.current = meta.isSubscribed;
      setIsSubscribed(meta.isSubscribed);
      setSubLoading(false);
    });
    return () => {
      active = false;
    };
  }, [category, comboKey, currentAuthor]);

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

    fetchInitialBranchMessages(category, comboKey, currentAuthor).then(async (res) => {
      if (!active) return;
      setMessages(res.messages);
      setHasMoreOlder(res.hasMoreOlder);
      setFirstUnreadId(res.firstUnreadId);
      writeCache(msgCacheKey, res.messages.slice(-PAGE_SIZE));
      setLoading(false);
      await syncRead(false);
    });

    const channel = supabase
      .channel(`chat_${category}_${comboKey}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'branch_messages', filter: `combo_key=eq.${comboKey}` },
        async (payload) => {
          const rowCategory = (payload.new as any)?.category || (payload.old as any)?.category;
          if (rowCategory && rowCategory !== category) return;

          if (payload.eventType === 'INSERT') {
            const newMsg = payload.new as ChatMessage;
            setMessages((prev) => {
              const next = prev.some((m) => m.id === newMsg.id) ? prev : [...prev, newMsg];
              writeCache(msgCacheKey, next.slice(-PAGE_SIZE));
              return next;
            });
            await syncRead(false);
          } else if (payload.eventType === 'UPDATE') {
            const upd = payload.new as ChatMessage;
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
            onRead?.();
          }
        }
      )
      .subscribe();

    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
  }, [category, comboKey, currentAuthor, msgCacheKey, syncRead, onRead]);

  const loadOlderMessages = useCallback(async () => {
    if (loadingOlderRef.current || !hasMoreOlderRef.current) return;
    const currentList = messagesRef.current;
    if (currentList.length === 0) return;

    loadingOlderRef.current = true;
    setLoadingOlder(true);

    const res = await fetchOlderBranchMessages(category, comboKey, currentList[0]);
    setHasMoreOlder(res.hasMoreOlder);
    if (res.olderMapped.length > 0) {
      setMessages((prev) => {
        const existing = new Set(prev.map((m) => m.id));
        const unique = res.olderMapped.filter((m) => !existing.has(m.id));
        return unique.length > 0 ? [...unique, ...prev] : prev;
      });
    }

    loadingOlderRef.current = false;
    setLoadingOlder(false);
  }, [category, comboKey]);

  const startEditingMsg = (m: ChatMessage) => {
    setEditingMsgId(m.id);
    setTextState(m.text);
  };

  const cancelEditingMsg = () => {
    setEditingMsgId(null);
    const saved = getLocalDraft(currentAuthor, 'branch', draftKey);
    setTextState(saved?.text || '');
  };

  const handleToggleSub = async () => {
    if (subLoading) return;
    if (isSubscribed && !confirm('Вы уверены, что хотите отписаться?')) return;
    setSubLoading(true);
    const next = !isSubscribed;
    const res = next
      ? await supabase.from('chat_subs').upsert([{ category, combo_key: comboKey, author: currentAuthor }])
      : await supabase.from('chat_subs').delete().eq('category', category).eq('combo_key', comboKey).eq('author', currentAuthor);

    if (res.error) {
      setSubLoading(false);
      alert('Ошибка: ' + res.error.message);
      return;
    }

    isSubscribedRef.current = next;
    setIsSubscribed(next);
    if (next) {
      await syncRead(true);
    } else {
      onRead?.();
    }
    setSubLoading(false);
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
      const savedDraft = getLocalDraft(currentAuthor, 'branch', draftKey);
      setTextState(savedDraft?.text || '');
      const { error } = await supabase.from('branch_messages').update({ text: clean }).eq('id', targetId);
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
    setLocalDraft(currentAuthor, 'branch', draftKey, '');
    setFirstUnreadId(null);

    const first = readyAttachments[0] || null;
    const { data, error } = await supabase
      .from('branch_messages')
      .insert([{
        category,
        combo_key: comboKey,
        author: currentAuthor,
        text: clean,
        file_url: first?.url || null,
        file_name: first?.name || null,
        file_type: first?.type || null,
        attachments: readyAttachments.map((a) => ({ url: a.url, name: a.name, type: a.type })),
      }])
      .select('id, seq_id, author, text, created_at, file_url, file_name, file_type, attachments')
      .single();

    setSending(false);
    if (error) {
      alert('Не удалось отправить: ' + error.message);
      setTextState(clean);
      setLocalDraft(currentAuthor, 'branch', draftKey, clean);
      att.restorePendingSnapshot(savedItems);
    } else if (data) {
      att.revokePreviewUrls(savedItems);
      setMessages((prev) => {
        const next = prev.some((m) => m.id === data.id) ? prev : [...prev, data];
        writeCache(msgCacheKey, next.slice(-PAGE_SIZE));
        return next;
      });
      if (isSubscribedRef.current) {
        await syncRead(true);
      }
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
    const { error } = await supabase.from('branch_messages').delete().eq('id', id);
    if (!error) {
      setMessages((prev) => {
        const next = prev.filter((m) => m.id !== id);
        writeCache(msgCacheKey, next.slice(-PAGE_SIZE));
        return next;
      });
      if (pathsToDelete.length > 0) await deleteChatFiles(pathsToDelete);
      onRead?.();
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
    isSubscribed,
    subLoading,
    syncRead: () => syncRead(false),
    removePendingFile: att.removePendingFile,
    clearAllPending: att.clearAllPending,
    handleFilesSelect: att.handleFilesSelect,
    handleToggleSub,
    handleSend,
    handleDeleteMsg,
  };
}
