import { supabase } from './Client';
import { type CategoryId, type Fantasy } from './Types';
import { CATEGORY_LIST, isValidCategory } from './Catalog';
import { resolveDisplayWords, fetchCardsLikes } from './Stats';

export interface ChatRoomItem {
  category: CategoryId;
  comboKey: string;
  path: string[];
  displayPath: string[];
  isGlobal: boolean;
  lastText: string;
  lastTime: string;
  lastTs: string;
  unreadCount: number;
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

export async function fetchMyRooms(author: string, fantasies: Fantasy[]): Promise<ChatRoomItem[]> {
  const { data: subs } = await supabase
    .from('chat_subs')
    .select('category, combo_key, last_read_seq')
    .eq('author', author);

  if (!subs || subs.length === 0) return [];

  const keys = Array.from(new Set(subs.map((s) => String(s.combo_key))));
  const minSeq = subs.reduce(
    (min, s: any) => Math.min(min, Number(s.last_read_seq || 0)),
    Infinity
  );

  const [unreadRes, latestPerRoom] = await Promise.all([
    supabase
      .from('branch_messages')
      .select('seq_id, category, combo_key, author')
      .in('combo_key', keys)
      .neq('author', author)
      .gt('seq_id', Number.isFinite(minSeq) ? minSeq : 0),
    Promise.all(
      (subs as any[]).map(async (s) => {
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
    ),
  ]);

  const likesByCat = new Map<CategoryId, Map<string, { count: number; liked: boolean }>>();
  await Promise.all(
    CATEGORY_LIST.map(async (catMeta) => {
      const catId = catMeta.id;
      const catKeys = subs
        .filter((s: any) => (isValidCategory(s.category) ? s.category : 'fantasies') === catId)
        .map((s: any) => String(s.combo_key));
      if (catKeys.length > 0) {
        likesByCat.set(catId, await fetchCardsLikes(catId, catKeys, author));
      }
    })
  );

  const lastMsgMap = new Map<string, any>();
  for (const item of latestPerRoom) lastMsgMap.set(item.uid, item.msg);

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

    const likeInfo = likesByCat.get(cat)?.get(s.combo_key) || { count: 0, liked: false };
    const pathArr = isGlobal ? [] : String(s.combo_key).split('|||').filter(Boolean);
    const catFantasies = fantasies.filter((f) => f.category === cat);

    return {
      category: cat,
      comboKey: s.combo_key,
      path: pathArr,
      displayPath: isGlobal ? [] : resolveDisplayWords(pathArr, catFantasies),
      isGlobal,
      lastText,
      lastTime: formatRoomTime(lastMsg?.created_at),
      lastTs: lastMsg?.created_at || '',
      unreadCount,
      likesCount: likeInfo.count,
      likedByMe: likeInfo.liked,
    };
  });

  items.sort((a, b) => {
    if (a.isGlobal !== b.isGlobal) return a.isGlobal ? -1 : 1;
    return b.lastTs.localeCompare(a.lastTs);
  });

  return items;
}
