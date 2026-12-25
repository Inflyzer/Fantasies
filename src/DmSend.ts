import { supabase } from './Db';
import { type ChatMessage, type QuoteItem } from './ChatTypes';
import { type UploadedAttachment } from './Send';

export function getRoomKey(a: string, b: string): string {
  return [a.trim().toLowerCase(), b.trim().toLowerCase()].sort().join('::');
}

export async function markDirectRead(roomKey: string, author: string) {
  await supabase.rpc('mark_direct_read', { p_room_key: roomKey, p_author: author });
}

export async function sendDirectMessage(
  sender: string,
  recipient: string,
  text: string,
  attachments: UploadedAttachment[] = [],
  quotes: QuoteItem[] = []
) {
  const roomKey = getRoomKey(sender, recipient);
  const first = attachments[0] || null;
  const payload = {
    room_key: roomKey,
    sender,
    recipient,
    text,
    file_url: first?.url || null,
    file_name: first?.name || null,
    file_type: first?.type || null,
    attachments: attachments.map((a) => ({ url: a.url, name: a.name, type: a.type })),
    quotes,
  };

  const res = await supabase
    .from('direct_messages')
    .insert([payload])
    .select('id, seq_id, sender, text, created_at, file_url, file_name, file_type, attachments, quotes, forwarded_from')
    .single();

  if (res.data) {
    await markDirectRead(roomKey, sender);
    await supabase
      .from('direct_reads')
      .upsert([{ room_key: roomKey, author: recipient, hidden: false }], { onConflict: 'room_key,author' });
    return {
      data: { ...res.data, author: res.data.sender } as ChatMessage,
      error: null,
    };
  }
  return { data: null, error: res.error };
}

export async function hideDirectRoom(roomKey: string, author: string) {
  return supabase
    .from('direct_reads')
    .upsert([{ room_key: roomKey, author, hidden: true, updated_at: new Date().toISOString() }]);
}

export async function countUnreadDirectForAuthor(author: string): Promise<number> {
  if (!author) return 0;
  const { data: msgs } = await supabase
    .from('direct_messages')
    .select('room_key, seq_id')
    .ilike('recipient', author);
  if (!msgs || msgs.length === 0) return 0;

  const { data: reads } = await supabase
    .from('direct_reads')
    .select('room_key, last_read_seq')
    .ilike('author', author);

  const readMap = new Map<string, number>();
  for (const r of reads || []) readMap.set(r.room_key, Number(r.last_read_seq || 0));

  let total = 0;
  for (const m of msgs) {
    if (Number(m.seq_id || 0) > (readMap.get(m.room_key) || 0)) total += 1;
  }
  return total;
}

export const countDirectUnread = countUnreadDirectForAuthor;

export interface DirectRoomItem {
  roomKey: string;
  peerAuthor: string;
  lastText: string;
  lastTime: string;
  lastTs: string;
  unreadCount: number;
}

export async function fetchDirectRooms(author: string): Promise<DirectRoomItem[]> {
  const meLow = author.trim().toLowerCase();
  const [{ data: msgs }, { data: reads }] = await Promise.all([
    supabase
      .from('direct_messages')
      .select('seq_id, room_key, sender, recipient, text, file_type, created_at')
      .or(`sender.ilike.${author},recipient.ilike.${author}`)
      .order('seq_id', { ascending: false }),
    supabase.from('direct_reads').select('room_key, last_read_seq, hidden').ilike('author', author),
  ]);

  const readMap = new Map<string, { seq: number; hidden: boolean }>();
  for (const r of reads || []) {
    readMap.set(r.room_key, { seq: Number(r.last_read_seq || 0), hidden: Boolean(r.hidden) });
  }

  const byRoom = new Map<string, any[]>();
  for (const m of msgs || []) {
    const arr = byRoom.get(m.room_key) || [];
    arr.push(m);
    byRoom.set(m.room_key, arr);
  }

  const items: DirectRoomItem[] = [];
  byRoom.forEach((roomMsgs, roomKey) => {
    const info = readMap.get(roomKey);
    const last = roomMsgs[0];
    let unread = 0;
    for (const m of roomMsgs) {
      if (Number(m.seq_id || 0) <= (info?.seq || 0)) break;
      if (m.sender.toLowerCase() !== meLow) unread += 1;
    }
    if (info?.hidden && unread === 0) return;
    const peer = last.sender.toLowerCase() === meLow ? last.recipient : last.sender;
    const lastText = last.text?.trim()
      ? last.text.trim()
      : last.file_type?.startsWith('audio/')
      ? '🎤 Голосовое'
      : last.file_type?.startsWith('image/')
      ? '📷 Фото'
      : last.file_type
      ? '📎 Файл'
      : 'Пересланное сообщение';
    items.push({
      roomKey,
      peerAuthor: peer,
      lastText,
      lastTime: new Date(last.created_at).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }),
      lastTs: last.created_at,
      unreadCount: unread,
    });
  });

  return items.sort((a, b) => b.lastTs.localeCompare(a.lastTs));
}
