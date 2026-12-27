import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from './Client';
import { type CategoryId, type ChatMessage, type PendingFileItem, type UploadedAttachment } from './Types';
import { startChatFileUpload, deleteChatFiles } from './Upload';
import { getLocalDraft, setLocalDraft } from './Drafts';
import { readCache, writeCache } from './Cache';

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
  const [pendingFiles, setPendingFiles] = useState<PendingFileItem[]>([]);
  const [editingMsgId, setEditingMsgId] = useState<string | null>(null);
  const [loading, setLoading] = useState(() => readCache<ChatMessage[]>(msgCacheKey) === null);
  const [sending, setSending] = useState(false);

  const [isSubscribed, setIsSubscribed] = useState(false);
  const [subLoading, setSubLoading] = useState(true);
  const [localLikes, setLocalLikes] = useState(0);
  const [localLiked, setLocalLiked] = useState(false);
  const [localLiking, setLocalLiking] = useState(false);

  const abortsRef = useRef<Map<string, () => void>>(new Map());
  const pendingRef = useRef<PendingFileItem[]>([]);
  pendingRef.current = pendingFiles;

  const editingIdRef = useRef<string | null>(null);
  editingIdRef.current = editingMsgId;

  const isGlobal = path.length === 0;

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

  const syncRead = useCallback(async () => {
    await supabase.rpc('mark_chat_read', {
      p_category: category,
      p_combo_key: comboKey,
      p_author: currentAuthor,
    });
    onRead?.();
  }, [category, comboKey, currentAuthor, onRead]);

  useEffect(() => {
    if (isGlobal) {
      setIsSubscribed(false);
      setLocalLikes(0);
      setLocalLiked(false);
      setSubLoading(false);
      return;
    }

    let active = true;
    setSubLoading(true);
    Promise.all([
      supabase
        .from('chat_subs')
        .select('combo_key')
        .eq('category', category)
        .eq('combo_key', comboKey)
        .eq('author', currentAuthor)
        .maybeSingle(),
      supabase
        .from('branch_likes')
        .select('author')
        .eq('category', category)
        .eq('combo_key', comboKey),
    ]).then(([subRes, likesRes]) => {
      if (!active) return;
      setIsSubscribed(Boolean(subRes.data));
      const list = likesRes.data || [];
      setLocalLikes(list.length);
      setLocalLiked(list.some((l: any) => l.author === currentAuthor));
      setSubLoading(false);
    });
    return () => {
      active = false;
    };
  }, [category, comboKey, currentAuthor, isGlobal]);

  useEffect(() => {
    let active = true;
    const cached = readCache<ChatMessage[]>(msgCacheKey);
    if (cached) {
      setMessages(cached);
      setLoading(false);
    } else {
      setLoading(true);
    }

    supabase
      .from('branch_messages')
      .select('id, author, text, created_at, file_url, file_name, file_type, attachments')
      .eq('category', category)
      .eq('combo_key', comboKey)
      .order('created_at', { ascending: true })
      .then(async ({ data }) => {
        if (!active) return;
        if (data) {
          setMessages(data);
          writeCache(msgCacheKey, data.slice(-150));
        }
        setLoading(false);
        await syncRead();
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
              writeCache(msgCacheKey, next.slice(-150));
              return next;
            });
            await syncRead();
          } else if (payload.eventType === 'UPDATE') {
            const upd = payload.new as ChatMessage;
            setMessages((prev) => {
              const next = prev.map((m) => (m.id === upd.id ? upd : m));
              writeCache(msgCacheKey, next.slice(-150));
              return next;
            });
          } else if (payload.eventType === 'DELETE') {
            const oldId = (payload.old as { id: string }).id;
            setMessages((prev) => {
              const next = prev.filter((m) => m.id !== oldId);
              writeCache(msgCacheKey, next.slice(-150));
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
  }, [category, comboKey, msgCacheKey, syncRead, onRead]);

  const removePendingFile = async (id: string) => {
    const target = pendingRef.current.find((f) => f.id === id);
    abortsRef.current.get(id)?.();
    abortsRef.current.delete(id);
    if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl);
    setPendingFiles((prev) => prev.filter((f) => f.id !== id));
    if (target?.uploaded?.storagePath) await deleteChatFiles([target.uploaded.storagePath]);
  };

  const clearAllPending = async () => {
    const items = [...pendingRef.current];
    abortsRef.current.forEach((abort) => abort());
    abortsRef.current.clear();
    items.forEach((f) => {
      if (f.previewUrl) URL.revokeObjectURL(f.previewUrl);
    });
    setPendingFiles([]);
    const paths = items.map((f) => f.uploaded?.storagePath || '').filter(Boolean);
    if (paths.length > 0) await deleteChatFiles(paths);
  };

  const handleFilesSelect = (files: File[]) => {
    setEditingMsgId(null);
    for (const file of files) {
      const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const previewUrl = URL.createObjectURL(file);
      const newItem: PendingFileItem = {
        id,
        name: file.name,
        type: file.type,
        previewUrl,
        progress: 0,
        uploading: true,
        uploaded: null,
      };
      setPendingFiles((prev) => [...prev, newItem]);

      const { promise, abort } = startChatFileUpload(file, (pct) => {
        setPendingFiles((prev) => prev.map((it) => (it.id === id ? { ...it, progress: pct } : it)));
      });
      abortsRef.current.set(id, abort);

      promise.then(({ attachment, error }) => {
        abortsRef.current.delete(id);
        if (error) {
          if (error !== 'ABORTED') alert(`Ошибка загрузки «${file.name}»: ${error}`);
          URL.revokeObjectURL(previewUrl);
          setPendingFiles((prev) => prev.filter((it) => it.id !== id));
        } else if (attachment) {
          setPendingFiles((prev) =>
            prev.map((it) => (it.id === id ? { ...it, uploading: false, progress: 100, uploaded: attachment } : it))
          );
        }
      });
    }
  };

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
    if (subLoading || isGlobal) return;
    if (isSubscribed && !confirm('Вы уверены, что хотите отписаться?')) return;
    setSubLoading(true);
    const next = !isSubscribed;
    const res = next
      ? await supabase.from('chat_subs').upsert([{ category, combo_key: comboKey, author: currentAuthor }])
      : await supabase.from('chat_subs').delete().eq('category', category).eq('combo_key', comboKey).eq('author', currentAuthor);
    if (next) await syncRead();
    setSubLoading(false);
    if (res.error) alert('Ошибка: ' + res.error.message);
    else {
      setIsSubscribed(next);
      onRead?.();
    }
  };

  const handleLocalLike = async () => {
    if (isGlobal || localLiking) return;
    setLocalLiking(true);
    const next = !localLiked;
    setLocalLiked(next);
    setLocalLikes((c) => Math.max(0, c + (next ? 1 : -1)));
    if (next) await supabase.from('branch_likes').upsert([{ category, combo_key: comboKey, author: currentAuthor }]);
    else await supabase.from('branch_likes').delete().eq('category', category).eq('combo_key', comboKey).eq('author', currentAuthor);
    setLocalLiking(false);
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = text.trim();
    const isAnyUploading = pendingFiles.some((f) => f.uploading);
    const readyAttachments = pendingFiles.map((f) => f.uploaded).filter(Boolean) as UploadedAttachment[];

    if ((!clean && readyAttachments.length === 0) || sending || isAnyUploading) return;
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
          writeCache(msgCacheKey, next.slice(-150));
          return next;
        });
      }
      return;
    }

    const savedItems = [...pendingFiles];
    setTextState('');
    setLocalDraft(currentAuthor, 'branch', draftKey, '');
    setPendingFiles([]);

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
      setPendingFiles(savedItems);
    } else if (data) {
      savedItems.forEach((f) => {
        if (f.previewUrl) URL.revokeObjectURL(f.previewUrl);
      });
      setMessages((prev) => {
        const next = prev.some((m) => m.id === data.id) ? prev : [...prev, data];
        writeCache(msgCacheKey, next.slice(-150));
        return next;
      });
      if (!isGlobal) {
        await supabase.from('chat_subs').upsert([{ category, combo_key: comboKey, author: currentAuthor }]);
        await syncRead();
        if (!isSubscribed) setIsSubscribed(true);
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
        writeCache(msgCacheKey, next.slice(-150));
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
    pendingFiles,
    editingMsgId,
    startEditingMsg,
    cancelEditingMsg,
    loading,
    sending,
    isSubscribed,
    subLoading,
    localLikes,
    localLiked,
    localLiking,
    syncRead,
    removePendingFile,
    clearAllPending,
    handleFilesSelect,
    handleToggleSub,
    handleLocalLike,
    handleSend,
    handleDeleteMsg,
  };
}
