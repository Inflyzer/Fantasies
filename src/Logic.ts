import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from './Db';
import { type CategoryId } from './Link';
import {
  markChatRead,
  fetchChatMeta,
  toggleChatSub,
  toggleChatLike,
  sendChatMessage,
  startChatFileUpload,
  deleteChatFiles,
  type UploadedAttachment,
} from './Send';
import { type ChatMessage, type QuoteItem } from './ChatTypes';

export interface PendingFileItem {
  id: string;
  name: string;
  type: string;
  previewUrl: string;
  progress: number;
  uploading: boolean;
  uploaded: UploadedAttachment | null;
}

export function useChatController(
  category: CategoryId,
  path: string[],
  comboKey: string,
  currentAuthor: string,
  onRead?: () => void
) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [text, setText] = useState('');
  const [pendingFiles, setPendingFiles] = useState<PendingFileItem[]>([]);
  const [editingMsgId, setEditingMsgId] = useState<string | null>(null);
  const [replyQuotes, setReplyQuotes] = useState<QuoteItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  const [isSubscribed, setIsSubscribed] = useState(false);
  const [subLoading, setSubLoading] = useState(true);
  const [localLikes, setLocalLikes] = useState(0);
  const [localLiked, setLocalLiked] = useState(false);
  const [localLiking, setLocalLiking] = useState(false);

  const abortsRef = useRef<Map<string, () => void>>(new Map());
  const pendingRef = useRef<PendingFileItem[]>([]);
  pendingRef.current = pendingFiles;
  const isGlobal = path.length === 0;

  const syncRead = useCallback(async () => {
    await markChatRead(category, comboKey, currentAuthor);
    onRead?.();
  }, [category, comboKey, currentAuthor, onRead]);

  useEffect(() => {
    if (isGlobal) {
      setIsSubscribed(false);
      setSubLoading(false);
      return;
    }
    setSubLoading(true);
    fetchChatMeta(category, comboKey, currentAuthor, true).then((meta) => {
      setIsSubscribed(meta.isSubscribed);
      setLocalLikes(meta.likesCount);
      setLocalLiked(meta.isLiked);
      setSubLoading(false);
    });
  }, [category, comboKey, currentAuthor, isGlobal]);

  useEffect(() => {
    setLoading(true);
    supabase
      .from('branch_messages')
      .select('id, author, text, created_at, file_url, file_name, file_type, attachments, quotes, forwarded_from')
      .eq('category', category)
      .eq('combo_key', comboKey)
      .order('created_at', { ascending: true })
      .then(async ({ data }) => {
        if (data) setMessages(data);
        setLoading(false);
        await syncRead();
      });

    const channel = supabase
      .channel(`chat_${category}_${comboKey}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'branch_messages', filter: `combo_key=eq.${comboKey}` },
        async (payload) => {
          const rowCat = (payload.new as any)?.category || (payload.old as any)?.category;
          if (rowCat && rowCat !== category) return;
          if (payload.eventType === 'INSERT') {
            const m = payload.new as ChatMessage;
            setMessages((p) => (p.some((x) => x.id === m.id) ? p : [...p, m]));
            await syncRead();
          } else if (payload.eventType === 'UPDATE') {
            const u = payload.new as ChatMessage;
            setMessages((p) => p.map((x) => (x.id === u.id ? u : x)));
          } else if (payload.eventType === 'DELETE') {
            setMessages((p) => p.filter((x) => x.id !== (payload.old as any).id));
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [category, comboKey, syncRead]);

  const removePendingFile = async (id: string) => {
    const target = pendingRef.current.find((f) => f.id === id);
    abortsRef.current.get(id)?.();
    abortsRef.current.delete(id);
    if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl);
    setPendingFiles((p) => p.filter((f) => f.id !== id));
    if (target?.uploaded?.storagePath) await deleteChatFiles([target.uploaded.storagePath]);
  };

  const clearAllPending = async () => {
    const items = [...pendingRef.current];
    abortsRef.current.forEach((a) => a());
    abortsRef.current.clear();
    items.forEach((f) => f.previewUrl && URL.revokeObjectURL(f.previewUrl));
    setPendingFiles([]);
    const paths = items.map((f) => f.uploaded?.storagePath || '').filter(Boolean);
    if (paths.length > 0) await deleteChatFiles(paths);
  };

  const handleFilesSelect = (files: File[]) => {
    setEditingMsgId(null);
    for (const file of files) {
      const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const previewUrl = URL.createObjectURL(file);
      setPendingFiles((p) => [...p, { id, name: file.name, type: file.type, previewUrl, progress: 0, uploading: true, uploaded: null }]);
      const { promise, abort } = startChatFileUpload(file, (pct) => {
        setPendingFiles((p) => p.map((it) => (it.id === id ? { ...it, progress: pct } : it)));
      });
      abortsRef.current.set(id, abort);
      promise.then(({ attachment, error }) => {
        abortsRef.current.delete(id);
        if (error) {
          URL.revokeObjectURL(previewUrl);
          setPendingFiles((p) => p.filter((it) => it.id !== id));
        } else if (attachment) {
          setPendingFiles((p) => p.map((it) => (it.id === id ? { ...it, uploading: false, progress: 100, uploaded: attachment } : it)));
        }
      });
    }
  };

  const handleToggleSub = async () => {
    if (subLoading || isGlobal) return;
    setSubLoading(true);
    const next = !isSubscribed;
    const { error } = await toggleChatSub(category, comboKey, currentAuthor, next);
    setSubLoading(false);
    if (!error) {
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
    await toggleChatLike(category, comboKey, currentAuthor, next);
    setLocalLiking(false);
  };

  const handleSend = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const clean = text.trim();
    const ready = pendingFiles.map((f) => f.uploaded).filter(Boolean) as UploadedAttachment[];
    if ((!clean && ready.length === 0) || sending || pendingFiles.some((f) => f.uploading)) return;
    setSending(true);

    if (editingMsgId) {
      const id = editingMsgId;
      setEditingMsgId(null);
      setText('');
      const { error } = await supabase.from('branch_messages').update({ text: clean }).eq('id', id);
      setSending(false);
      if (!error) setMessages((p) => p.map((m) => (m.id === id ? { ...m, text: clean } : m)));
      return;
    }

    const quotesToSend = [...replyQuotes];
    setText('');
    setPendingFiles([]);
    setReplyQuotes([]);
    const { data } = await sendChatMessage(category, comboKey, currentAuthor, clean, ready, quotesToSend);
    setSending(false);
    if (data) {
      setMessages((p) => (p.some((m) => m.id === data.id) ? p : [...p, data]));
      if (!isSubscribed && !isGlobal) setIsSubscribed(true);
      onRead?.();
    }
  };

  const deleteMessagesByIds = async (ids: string[]) => {
    if (ids.length === 0) return;
    await supabase.from('branch_messages').delete().in('id', ids);
    setMessages((p) => p.filter((m) => !ids.includes(m.id)));
  };

  return {
    messages,
    text,
    setText,
    pendingFiles,
    editingMsgId,
    setEditingMsgId,
    replyQuotes,
    setReplyQuotes,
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
    deleteMessagesByIds,
  };
}
