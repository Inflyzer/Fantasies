import { supabase } from './Client';
import { type ChatMessage, type UploadedAttachment } from './Types';
import { deleteChatFiles } from './Upload';
import { getAllLocalDrafts } from './Drafts';

export interface DirectRoomItem {
  roomKey: string;
  peerAuthor: string;
  peerAvatar: string | null;
  lastText: string;
  draftText: string | null;
  lastTime: string;
  lastTs: string;
  unreadCount: number;
}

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

export async function sendDirectMessage(
  sender: string,
  recipient: string,
  text: string,
  attachments: UploadedAttachment[] = []
) {
  const roomKey = makeDirectRoomKey(sender, recipient);
  const first = attachments[0] || null;

  const res = await supabase
    .from('direct_messages')
    .insert([{
      room_key: roomKey,
      sender,
      recipient,
      text,
      file_url: first?.url || null,
      file_name: first?.name || null,
      file_type: first?.type || null,
      attachments: attachments.map((a) => ({ url: a.url, name: a.name, type: a.type })),
    }])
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

  await supabase.from('direct_reads').upsert([{
    room_key: roomKey,
    author,
    last_read_seq: Number(maxRow?.seq_id || 0),
    hidden: true,
    updated_at: new Date().toISOString(),
  }]);

  await purgeDirectRoomIfEmpty(roomKey);
}

function formatRoomTime(iso?: string) {
  if (!iso) return '';
  const d = new Date(iso);
  const now = new Date();
  if (
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate()
  ) {
    return d.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
  }
  return d.toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit' });
}

export function applyLocalDraftsToDirectRooms(
  items: DirectRoomItem[],
  currentAuthor: string
): DirectRoomItem[] {
  const drafts = getAllLocalDrafts(currentAuthor, 'direct');
  const next = items.map((item) => {
    const d = drafts.get(item.roomKey);
    const ts = d?.updatedAt || item.lastTs;
    return {
      ...item,
      draftText: d ? d.text.trim() : null,
      lastTs: ts,
      lastTime: formatRoomTime(ts),
    };
  });

  next.sort((a, b) => {
    const aHas = Boolean(a.draftText);
    const bHas = Boolean(b.draftText);
    if (aHas !== bHas) return aHas ? -1 : 1;
    return b.lastTs.localeCompare(a.lastTs);
  });

  return next;
}

export async function fetchDirectRooms(currentAuthor: string): Promise<DirectRoomItem[]> {
  const [{ data: reads }, { data: recentRows }] = await Promise.all([
    supabase
      .from('direct_reads')
      .select('room_key, last_read_seq, hidden')
      .eq('author', currentAuthor),
    supabase
      .from('direct_messages')
      .select('room_key, seq_id, sender, recipient, text, file_type, created_at')
      .or(`sender.eq.${currentAuthor},recipient.eq.${currentAuthor}`)
      .order('seq_id', { ascending: false })
      .limit(400),
  ]);

  const localDrafts = getAllLocalDrafts(currentAuthor, 'direct');

  const readMap = new Map<string, { seq: number; hidden: boolean }>();
  for (const r of reads || []) {
    readMap.set(String(r.room_key), {
      seq: Number(r.last_read_seq || 0),
      hidden: Boolean(r.hidden),
    });
  }

  const latestByRoom = new Map<string, any>();
  for (const m of (recentRows || []) as any[]) {
    const rk = String(m.room_key);
    if (!latestByRoom.has(rk)) latestByRoom.set(rk, m);
  }

  const allKeys = new Set<string>([
    ...Array.from(latestByRoom.keys()).filter((rk) => !readMap.get(rk)?.hidden),
    ...Array.from(localDrafts.keys()),
  ]);

  const visibleRoomKeys = Array.from(allKeys);
  if (visibleRoomKeys.length === 0) return [];

  const minReadSeq = visibleRoomKeys.reduce(
    (min, rk) => Math.min(min, readMap.get(rk)?.seq || 0),
    Infinity
  );

  const { data: unreadRows } = await supabase
    .from('direct_messages')
    .select('room_key, seq_id')
    .in('room_key', visibleRoomKeys)
    .eq('recipient', currentAuthor)
    .gt('seq_id', Number.isFinite(minReadSeq) ? minReadSeq : 0);

  const unreadCountMap = new Map<string, number>();
  for (const m of unreadRows || []) {
    const rk = String(m.room_key);
    if (Number(m.seq_id || 0) > (readMap.get(rk)?.seq || 0)) {
      unreadCountMap.set(rk, (unreadCountMap.get(rk) || 0) + 1);
    }
  }

  const peerNames = new Set<string>();
  const rawRooms = visibleRoomKeys.map((rk) => {
    const lastMsg = latestByRoom.get(rk) || null;
    const peerAuthor = lastMsg
      ? String(lastMsg.sender || '') === currentAuthor
        ? String(lastMsg.recipient)
        : String(lastMsg.sender)
      : getPeerFromRoomKey(rk, currentAuthor);
    if (peerAuthor) peerNames.add(peerAuthor);
    return {
      roomKey: rk,
      peerAuthor,
      lastMsg,
      draft: localDrafts.get(rk) || null,
      unreadCount: unreadCountMap.get(rk) || 0,
    };
  });

  const avatarsMap: Record<string, string> = {};
  if (peerNames.size > 0) {
    const { data: avatars } = await supabase
      .from('user_avatars')
      .select('author, url')
      .in('author', Array.from(peerNames));
    for (const row of avatars || []) {
      if (row.author && row.url) avatarsMap[String(row.author)] = row.url;
    }
  }

  const items: DirectRoomItem[] = rawRooms.map((r) => {
    const lastMsg = r.lastMsg;
    let lastText = 'Нет сообщений';
    if (lastMsg) {
      const prefix = String(lastMsg.sender || '') === currentAuthor ? 'Ты: ' : '';
      if (lastMsg.text && lastMsg.text.trim()) lastText = prefix + lastMsg.text.trim();
      else if (lastMsg.file_type) {
        if (lastMsg.file_type.startsWith('image/')) lastText = prefix + '📷 Фото';
        else if (lastMsg.file_type.startsWith('video/')) lastText = prefix + '🎬 Видео';
        else if (lastMsg.file_type.startsWith('audio/')) lastText = prefix + '🎵 Аудио';
        else lastText = prefix + '📎 Файл';
      }
    }

    const effectiveTs = r.draft?.updatedAt || lastMsg?.created_at || '';

    return {
      roomKey: r.roomKey,
      peerAuthor: r.peerAuthor,
      peerAvatar: avatarsMap[r.peerAuthor] || null,
      lastText,
      draftText: r.draft ? r.draft.text.trim() : null,
      lastTime: formatRoomTime(effectiveTs),
      lastTs: effectiveTs,
      unreadCount: r.unreadCount,
    };
  });

  items.sort((a, b) => {
    const aHasDraft = Boolean(a.draftText);
    const bHasDraft = Boolean(b.draftText);
    if (aHasDraft !== bHasDraft) return aHasDraft ? -1 : 1;
    return b.lastTs.localeCompare(a.lastTs);
  });

  return items;
}
