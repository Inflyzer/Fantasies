import { supabase } from './Client';
import { deleteChatFiles } from './Upload';

export function makeDirectRoomKey(userA: string, userB: string): string {
  return [userA.trim(), userB.trim()].sort().join('__');
}

export function getPeerFromRoomKey(roomKey: string, currentAuthor: string): string {
  const parts = roomKey.split('__').filter(Boolean);
  if (parts.length < 2) return parts[0] || '';
  return parts[0].toLowerCase() === currentAuthor.trim().toLowerCase() ? parts[1] : parts[0];
}

export async function markDirectRead(roomKey: string, author: string) {
  if (!roomKey || !author) return;
  const { error } = await supabase.rpc('mark_direct_read', {
    p_room_key: roomKey,
    p_author: author,
  });
  if (error) console.error('mark_direct_read error:', error.message);
}

export async function countDirectUnread(author: string): Promise<number> {
  if (!author) return 0;

  const { data: msgs } = await supabase
    .from('direct_messages')
    .select('room_key, seq_id')
    .eq('recipient', author);

  if (!msgs || msgs.length === 0) return 0;

  const roomKeys = Array.from(new Set(msgs.map((m: any) => String(m.room_key))));
  const { data: reads } = await supabase
    .from('direct_reads')
    .select('room_key, last_read_seq, hidden')
    .eq('author', author)
    .in('room_key', roomKeys);

  const readMap = new Map<string, { seq: number; hidden: boolean }>();
  for (const r of reads || []) {
    readMap.set(String(r.room_key), {
      seq: Number(r.last_read_seq || 0),
      hidden: Boolean(r.hidden),
    });
  }

  let unread = 0;
  for (const m of msgs as any[]) {
    const rk = String(m.room_key);
    const st = readMap.get(rk);
    if (st?.hidden) continue;
    if (Number(m.seq_id || 0) > (st?.seq || 0)) unread += 1;
  }
  return unread;
}

export async function purgeDirectRoomIfEmpty(roomKey: string) {
  if (!roomKey) return;

  const { data: msgs } = await supabase
    .from('direct_messages')
    .select('id, file_url, attachments')
    .eq('room_key', roomKey);

  if (!msgs || msgs.length === 0) {
    await supabase.from('direct_reads').delete().eq('room_key', roomKey);
    return;
  }

  const { data: reads } = await supabase
    .from('direct_reads')
    .select('author, hidden')
    .eq('room_key', roomKey);

  const participants = roomKey.split('__').filter(Boolean);
  const hiddenAuthors = new Set(
    (reads || []).filter((r: any) => Boolean(r.hidden)).map((r: any) => String(r.author))
  );

  if (participants.length < 2 || !participants.every((p) => hiddenAuthors.has(p))) return;

  const paths = new Set<string>();
  const marker = '/chat-files/';
  const collectUrl = (url?: string | null) => {
    if (!url) return;
    const idx = url.indexOf(marker);
    if (idx !== -1) {
      const raw = url.slice(idx + marker.length).split('?')[0];
      if (raw) paths.add(decodeURIComponent(raw));
    }
  };

  for (const m of msgs as any[]) {
    collectUrl(m.file_url);
    if (Array.isArray(m.attachments)) {
      for (const a of m.attachments) collectUrl(a?.url);
    }
  }

  await supabase.from('direct_messages').delete().eq('room_key', roomKey);
  await supabase.from('direct_reads').delete().eq('room_key', roomKey);
  if (paths.size > 0) await deleteChatFiles(Array.from(paths));
}

export async function hideDirectDialog(roomKey: string, author: string) {
  const { data: maxRow } = await supabase
    .from('direct_messages')
    .select('seq_id')
    .eq('room_key', roomKey)
    .order('seq_id', { ascending: false })
    .limit(1)
    .maybeSingle();

  await supabase.from('direct_reads').upsert([{
    room_key: roomKey,
    author,
    last_read_seq: Number(maxRow?.seq_id || 0),
    hidden: true,
    updated_at: new Date().toISOString(),
  }]);

  await purgeDirectRoomIfEmpty(roomKey);
}
