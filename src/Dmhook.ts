import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from './Client';
import { type ChatMessage, type PendingFileItem, type UploadedAttachment } from './Types';
import { startChatFileUpload, deleteChatFiles } from './Upload';
import {
  makeDirectRoomKey,
  markDirectRead,
  sendDirectMessage,
  purgeDirectRoomIfEmpty,
} from './Dmlist';
import {
  getLocalDraft,
  setLocalDraft,
  fetchCloudDraft,
  syncCloudDraftOnExit,
  deleteCloudDraft,
} from './Drafts';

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

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [text, setTextState] = useState('');
  const [pendingFiles, setPendingFiles] = useState<PendingFileItem[]>([]);
  const [editingMsgId, setEditingMsgId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  const abortsRef = useRef<Map<string, () => void>>(new Map());
  const pendingRef = useRef<PendingFileItem[]>([]);
  pendingRef.current = pendingFiles;

  const textRef = useRef('');
  textRef.current = text;
  const editingIdRef = useRef<string | null>(null);
  editingIdRef.current = editingMsgId;

  const setText = useCallback(
    (val: string) => {
      setTextState(val);
      if (!editingIdRef.current) {
        setLocalDraft(currentAuthor, 'direct', roomKey, val);
      }
    },
    [currentAuthor, roomKey]
  );

  const flushDraftToCloud = useCallback(async () => {
    if (editingIdRef.current) return;
    const cur = textRef.current;
    setLocalDraft(currentAuthor, 'direct', roomKey, cur);
    await syncCloudDraftOnExit(currentAuthor, 'direct', roomKey, cur);
  }, [currentAuthor, roomKey]);

  useEffect(() => {
    let active = true;
    const local = getLocalDraft(currentAuthor, 'direct', roomKey);
    if (local?.text) {
      setTextState(local.text);
    } else {
      setTextState('');
    }

    fetchCloudDraft(currentAuthor, 'direct', roomKey).then((cloud) => {
      if (!active) return;
      const latestLocal = getLocalDraft(currentAuthor, 'direct', roomKey);
      if (cloud && (!latestLocal || cloud.updatedAt > latestLocal.updatedAt)) {
        setTextState(cloud.text);
        setLocalDraft(currentAuthor, 'direct', roomKey, cloud.text);
      }
    });

    return () => {
      active = false;
    };
  }, [currentAuthor, roomKey]);

  const syncRead = useCallback(async () => {
    await markDirectRead(roomKey, currentAuthor);
    onRead?.();
  }, [roomKey, currentAuthor, onRead]);

  useEffect(() => {
    let active = true;
    setLoading(true);

    supabase
      .from('direct_messages')
      .select('id, sender, text, created_at, file_url, file_name, file_type, attachments')
      .eq('room_key', roomKey)
      .order('created_at', { ascending: true })
      .then(async ({ data }) => {
        if (!active) return;
        if (data) setMessages(data.map(mapRowToMsg));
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
            const newMsg = mapRowToMsg(payload.new);
            setMessages((prev) => (prev.some((m) => m.id === newMsg.id) ? prev : [...prev, newMsg]));
            await syncRead();
          } else if (payload.eventType === 'UPDATE') {
            const upd = mapRowToMsg(payload.new);
            setMessages((prev) => prev.map((m) => (m.id === upd.id ? upd : m)));
          } else if (payload.eventType === 'DELETE') {
            const oldId = (payload.old as { id: string }).id;
            setMessages((prev) => prev.filter((m) => m.id !== oldId));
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
            prev.map((it) =>
              it.id === id ? { ...it, uploading: false, progress: 100, uploaded: attachment } : it
            )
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
    const saved = getLocalDraft(currentAuthor, 'direct', roomKey);
    setTextState(saved?.text || '');
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = text.trim();
    const isAnyUploading = pendingFiles.some((f) => f.uploading);
    const readyAttachments = pendingFiles
      .map((f) => f.uploaded)
      .filter(Boolean) as UploadedAttachment[];

    if ((!clean && readyAttachments.length === 0) || sending || isAnyUploading) return;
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
      else setMessages((prev) => prev.map((m) => (m.id === targetId ? { ...m, text: clean } : m)));
      return;
    }

    const savedItems = [...pendingFiles];
    setTextState('');
    setLocalDraft(currentAuthor, 'direct', roomKey, '');
    setPendingFiles([]);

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
      setPendingFiles(savedItems);
    } else if (data) {
      savedItems.forEach((f) => {
        if (f.previewUrl) URL.revokeObjectURL(f.previewUrl);
      });
      await deleteCloudDraft(currentAuthor, 'direct', roomKey);
      setMessages((prev) => (prev.some((m) => m.id === data.id) ? prev : [...prev, data]));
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
      setMessages((prev) => prev.filter((m) => m.id !== id));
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
    pendingFiles,
    editingMsgId,
    startEditingMsg,
    cancelEditingMsg,
    loading,
    sending,
    syncRead,
    flushDraftToCloud,
    removePendingFile,
    clearAllPending,
    handleFilesSelect,
    handleSend,
    handleDeleteMsg,
  };
}
