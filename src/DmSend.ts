import { supabase } from './Db';
import { type ChatMessage } from './Msgs';
import { deleteChatFiles, type UploadedAttachment } from './Send';

export function makeDirectRoomKey(userA: string, userB: string): string {
  return [userA.trim(), userB.trim()].sort().join('__');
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
    if (Number(m.seq_id || 0) > (st?.seq || 0)) {
      unread += 1;
    }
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

  const bothHidden =
    participants.length >= 2 && participants.every((p) => hiddenAuthors.has(p));

  if (!bothHidden) return;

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

  if (paths.size > 0) {
    await deleteChatFiles(Array.from(paths));
  }
}

export async function sendDirectMessage(
  sender: string,
  recipient: string,
  text: string,
  attachments: UploadedAttachment[] = []
) {
  const roomKey = makeDirectRoomKey(sender, recipient);
  const first = attachments[0] || null;

  const payload: Record<string, any> = {
    room_key: roomKey,
    sender,
    recipient,
    text,
    file_url: first?.url || null,
    file_name: first?.name || null,
    file_type: first?.type || null,
    attachments: attachments.map((a) => ({ url: a.url, name: a.name, type: a.type })),
  };

  const res = await supabase
    .from('direct_messages')
    .insert([payload])
    .select('id, seq_id, sender, recipient, text, created_at, file_url, file_name, file_type, attachments')
    .single();

  if (res.data) {
    await markDirectRead(roomKey, sender);
    await supabase
      .from('direct_reads')
      .update({ hidden: false })
      .eq('room_key', roomKey)
      .eq('author', recipient);
  }

  const mapped: ChatMessage | null = res.data
    ? {
        id: res.data.id,
        author: res.data.sender,
        text: res.data.text || '',
        created_at: res.data.created_at,
        file_url: res.data.file_url,
        file_name: res.data.file_name,
        file_type: res.data.file_type,
        attachments: res.data.attachments,
      }
    : null;

  return { data: mapped, error: res.error };
}

export async function hideDirectDialog(roomKey: string, author: string) {
  const { data: maxRow } = await supabase
    .from('direct_messages')
    .select('seq_id')
    .eq('room_key', roomKey)
    .order('seq_id', { ascending: false })
    .limit(1)
    .maybeSingle();

  const maxSeq = Number(maxRow?.seq_id || 0);

  await supabase.from('direct_reads').upsert([
    {
      room_key: roomKey,
      author,
      last_read_seq: maxSeq,
      hidden: true,
      updated_at: new Date().toISOString(),
    },
  ]);

  await purgeDirectRoomIfEmpty(roomKey);
}
