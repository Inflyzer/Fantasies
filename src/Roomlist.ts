import { supabase } from './Client';
import { type CategoryId, type Fantasy } from './Types';
import { isValidCategory } from './Catalog';
import { resolveDisplayWords } from './Stats';
import { getAllLocalDrafts } from './Drafts';

export interface ChatRoomItem {
  category: CategoryId;
  comboKey: string;
  path: string[];
  displayPath: string[];
  isGlobal: boolean;
  lastText: string;
  draftText: string | null;
  lastTime: string;
  lastTs: string;
  unreadCount: number;
  viewsCount: number;
  likesCount: number;
  likedByMe: boolean;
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

export function applyLocalDraftsToBranchRooms(
  items: ChatRoomItem[],
  author: string
): ChatRoomItem[] {
  const drafts = getAllLocalDrafts(author, 'branch');
  const next = items.map((item) => {
    const d = drafts.get(`${item.category}::${item.comboKey}`);
    const ts = d?.updatedAt || item.lastTs;
    return {
      ...item,
      draftText: d ? d.text.trim() : null,
      lastTs: ts,
      lastTime: formatRoomTime(ts),
    };
  });

  next.sort((a, b) => {
    if (a.isGlobal !== b.isGlobal) return a.isGlobal ? -1 : 1;
    const aHas = Boolean(a.draftText);
    const bHas = Boolean(b.draftText);
    if (aHas !== bHas) return aHas ? -1 : 1;
    return b.lastTs.localeCompare(a.lastTs);
  });

  return next;
}

export async function fetchMyRooms(author: string, fantasies: Fantasy[]): Promise<ChatRoomItem[]> {
  const { data: subs } = await supabase
    .from('chat_subs')
    .select('category, combo_key, last_read_seq')
    .eq('author', author);

  if (!subs || subs.length === 0) return [];

  const localDrafts = getAllLocalDrafts(author, 'branch');
  const keys = Array.from(new Set(subs.map((s) => String(s.combo_key))));
  const minSeq = subs.reduce(
    (min, s: any) => Math.min(min, Number(s.last_read_seq || 0)),
    Infinity
  );

  const [unreadRes, recentMsgsRes, likesRes, viewsRes] = await Promise.all([
    supabase
      .from('branch_messages')
      .select('seq_id, category, combo_key, author')
      .in('combo_key', keys)
      .neq('author', author)
      .gt('seq_id', Number.isFinite(minSeq) ? minSeq : 0),
    supabase
      .from('branch_messages')
      .select('category, combo_key, seq_id, text, file_type, created_at')
      .in('combo_key', keys)
      .order('seq_id', { ascending: false })
      .limit(Math.max(150, keys.length * 15)),
    supabase
      .from('branch_likes')
      .select('category, combo_key, author')
      .in('combo_key', keys),
    supabase
      .from('branch_views')
      .select('category, combo_key, author')
      .in('combo_key', keys),
  ]);

  const lastMsgMap = new Map<string, any>();
  for (const m of (recentMsgsRes.data || []) as any[]) {
    const mCat: CategoryId = isValidCategory(m.category) ? m.category : 'fantasies';
    const uid = `${mCat}::${m.combo_key}`;
    if (!lastMsgMap.has(uid)) {
      lastMsgMap.set(uid, m);
    }
  }

  const missingSubs = (subs as any[]).filter((s) => {
    const cat: CategoryId = isValidCategory(s.category) ? s.category : 'fantasies';
    return !lastMsgMap.has(`${cat}::${s.combo_key}`);
  });

  if (missingSubs.length > 0) {
    const fallbackRows = await Promise.all(
      missingSubs.map(async (s) => {
        const cat: CategoryId = isValidCategory(s.category) ? s.category : 'fantasies';
        const { data } = await supabase
          .from('branch_messages')
          .select('text, file_type, created_at')
          .eq('category', cat)
          .eq('combo_key', String(s.combo_key))
          .order('seq_id', { ascending: false })
          .limit(1);
        return { uid: `${cat}::${s.combo_key}`, msg: data?.[0] || null };
      })
    );
    for (const item of fallbackRows) {
      if (item.msg) lastMsgMap.set(item.uid, item.msg);
    }
  }

  const likesMap = new Map<string, { count: number; liked: boolean }>();
  for (const row of (likesRes.data || []) as any[]) {
    const lCat: CategoryId = isValidCategory(row.category) ? row.category : 'fantasies';
    const uid = `${lCat}::${row.combo_key}`;
    const cur = likesMap.get(uid) || { count: 0, liked: false };
    cur.count += 1;
    if (row.author === author) cur.liked = true;
    likesMap.set(uid, cur);
  }

  const normAuthor = author.trim().toLowerCase();
  const viewsMap = new Map<string, number>();
  for (const row of (viewsRes.data || []) as any[]) {
    const vCat: CategoryId = isValidCategory(row.category) ? row.category : 'fantasies';
    const uid = `${vCat}::${row.combo_key}`;
    if (String(row.author || '').trim().toLowerCase() === normAuthor) continue;
    viewsMap.set(uid, (viewsMap.get(uid) || 0) + 1);
  }

  const readSeqMap = new Map<string, number>();
  for (const s of subs as any[]) {
    const cat: CategoryId = isValidCategory(s.category) ? s.category : 'fantasies';
    readSeqMap.set(`${cat}::${s.combo_key}`, Number(s.last_read_seq || 0));
  }

  const unreadMap = new Map<string, number>();
  for (const m of unreadRes.data || []) {
    const mCat: CategoryId = isValidCategory(m.category) ? m.category : 'fantasies';
    const uid = `${mCat}::${m.combo_key}`;
    const lastRead = readSeqMap.get(uid);
    if (lastRead !== undefined && Number(m.seq_id || 0) > lastRead) {
      unreadMap.set(uid, (unreadMap.get(uid) || 0) + 1);
    }
  }

  const items: ChatRoomItem[] = subs.map((s: any) => {
    const cat: CategoryId = isValidCategory(s.category) ? s.category : 'fantasies';
    const isGlobal = s.combo_key === '__GLOBAL__';
    const uid = `${cat}::${s.combo_key}`;
    const lastMsg = lastMsgMap.get(uid);
    const unreadCount = unreadMap.get(uid) || 0;
    const draft = localDrafts.get(uid) || null;

    let lastText = 'Нет сообщений';
    if (lastMsg) {
      if (lastMsg.text && lastMsg.text.trim()) {
        lastText = lastMsg.text.trim();
      } else if (lastMsg.file_type) {
        if (lastMsg.file_type.startsWith('image/')) lastText = '📷 Фото';
        else if (lastMsg.file_type.startsWith('video/')) lastText = '🎬 Видео';
        else if (lastMsg.file_type.startsWith('audio/')) lastText = '🎵 Аудио';
        else lastText = '📎 Файл';
      }
    }

    const likeInfo = likesMap.get(uid) || { count: 0, liked: false };
    const pathArr = isGlobal ? [] : String(s.combo_key).split('|||').filter(Boolean);
    const catFantasies = fantasies.filter((f) => f.category === cat);
    const effectiveTs = draft?.updatedAt || lastMsg?.created_at || '';

    return {
      category: cat,
      comboKey: s.combo_key,
      path: pathArr,
      displayPath: isGlobal ? [] : resolveDisplayWords(pathArr, catFantasies),
      isGlobal,
      lastText,
      draftText: draft ? draft.text.trim() : null,
      lastTime: formatRoomTime(effectiveTs),
      lastTs: effectiveTs,
      unreadCount,
      viewsCount: viewsMap.get(uid) || 0,
      likesCount: likeInfo.count,
      likedByMe: likeInfo.liked,
    };
  });

  items.sort((a, b) => {
    if (a.isGlobal !== b.isGlobal) return a.isGlobal ? -1 : 1;
    const aHas = Boolean(a.draftText);
    const bHas = Boolean(b.draftText);
    if (aHas !== bHas) return aHas ? -1 : 1;
    return b.lastTs.localeCompare(a.lastTs);
  });

  return items;
}
