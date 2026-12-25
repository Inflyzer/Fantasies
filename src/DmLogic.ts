import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from './Db';
import { getRoomKey, markDirectRead, sendDirectMessage } from './DmSend';
import { startChatFileUpload, deleteChatFiles, type UploadedAttachment } from './Send';
import { type PendingFileItem } from './Logic';
import { type ChatMessage, type QuoteItem } from './ChatTypes';

export function useDirectController(currentAuthor: string, peerAuthor: string, onRead?: () => void) {
  const roomKey = getRoomKey(currentAuthor, peerAuthor);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [text, setText] = useState('');
  const [pendingFiles, setPendingFiles] = useState<PendingFileItem[]>([]);
  const [editingMsgId, setEditingMsgId] = useState<string | null>(null);
  const [replyQuotes, setReplyQuotes] = useState<QuoteItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  const abortsRef = useRef<Map<string, () => void>>(new Map());
  const pendingRef = useRef<PendingFileItem[]>([]);
  pendingRef.current = pendingFiles;

  const syncRead = useCallback(async () => {
    await markDirectRead(roomKey, currentAuthor);
    onRead?.();
  }, [roomKey, currentAuthor, onRead]);

  useEffect(() => {
    let active = true;
    setLoading(true);

    supabase
      .from('direct_messages')
      .select('id, sender, text, created_at, file_url, file_name, file_type, attachments, quotes, forwarded_from')
      .eq('room_key', roomKey)
      .order('created_at', { ascending: true })
      .then(async ({ data, error }) => {
        if (!active) return;
        if (error) {
          console.error('direct_messages load error:', error.message);
        }
        if (data) {
          setMessages(data.map((r: any) => ({ ...r, author: r.sender })));
        }
        setLoading(false);
        await syncRead();
      });

    const channel = supabase
      .channel(`dm_${roomKey}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'direct_messages', filter: `room_key=eq.${roomKey}` },
        async (payload) => {
          if (payload.eventType === 'INSERT') {
            const r = payload.new as any;
            const m: ChatMessage = { ...r, author: r.sender };
            setMessages((p) => (p.some((x) => x.id === m.id) ? p : [...p, m]));
            await syncRead();
          } else if (payload.eventType === 'UPDATE') {
            const r = payload.new as any;
            setMessages((p) => p.map((x) => (x.id === r.id ? { ...r, author: r.sender } : x)));
          } else if (payload.eventType === 'DELETE') {
            setMessages((p) => p.filter((x) => x.id !== (payload.old as any).id));
          }
        }
      )
      .subscribe();

    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
  }, [roomKey, syncRead]);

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
      setPendingFiles((p) => [
        ...p,
        { id, name: file.name, type: file.type, previewUrl, progress: 0, uploading: true, uploaded: null },
      ]);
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
          setPendingFiles((p) =>
            p.map((it) => (it.id === id ? { ...it, uploading: false, progress: 100, uploaded: attachment } : it))
          );
        }
      });
    }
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
      const { error } = await supabase.from('direct_messages').update({ text: clean }).eq('id', id);
      setSending(false);
      if (!error) setMessages((p) => p.map((m) => (m.id === id ? { ...m, text: clean } : m)));
      return;
    }

    const quotesToSend = [...replyQuotes];
    setText('');
    setPendingFiles([]);
    setReplyQuotes([]);
    const { data, error } = await sendDirectMessage(currentAuthor, peerAuthor, clean, ready, quotesToSend);
    setSending(false);
    if (error) {
      alert('Ошибка отправки: ' + error.message);
    } else if (data) {
      setMessages((p) => (p.some((m) => m.id === data.id) ? p : [...p, data]));
      onRead?.();
    }
  };

  const deleteMessagesByIds = async (ids: string[]) => {
    if (ids.length === 0) return;
    await supabase.from('direct_messages').delete().in('id', ids);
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
    syncRead,
    removePendingFile,
    clearAllPending,
    handleFilesSelect,
    handleSend,
    deleteMessagesByIds,
  };
}
