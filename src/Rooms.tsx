import { supabase } from './Db';
import { Chain, isPathPossible } from './Tree';
import { resolveDisplayWords } from './Stats';

export interface ChatRoomItem {
  comboKey: string;
  path: string[];
  displayPath: string[];
  isGlobal: boolean;
  lastText: string;
  lastTime: string;
  unreadCount: number;
  likesCount: number;
  likedByMe: boolean;
  isValid: boolean;
}

export async function fetchMyRooms(userId: string, chains: Chain[]): Promise<ChatRoomItem[]> {
  const { data: subs } = await supabase
    .from('chat_subs')
    .select('combo_key, path, last_read_seq')
    .eq('user_id', userId);

  if (!subs || subs.length === 0) return [];

  const keys = subs.map((s) => s.combo_key);

  const [{ data: msgs }, { data: likes }] = await Promise.all([
    supabase
      .from('branch_messages')
      .select('seq_id, combo_key, text, file_type, created_at')
      .in('combo_key', keys)
      .order('seq_id', { ascending: false }),
    supabase.from('branch_likes').select('combo_key, user_id').in('combo_key', keys)
  ]);

  const likesMap = new Map<string, { count: number; liked: boolean }>();
  (likes || []).forEach((l: any) => {
    const cur = likesMap.get(l.combo_key) || { count: 0, liked: false };
    cur.count += 1;
    if (l.user_id === userId) cur.liked = true;
    likesMap.set(l.combo_key, cur);
  });

  const msgsByKey = new Map<string, any[]>();
  (msgs || []).forEach((m: any) => {
    const arr = msgsByKey.get(m.combo_key) || [];
    arr.push(m);
    msgsByKey.set(m.combo_key, arr);
  });

  const items: ChatRoomItem[] = subs.map((s: any) => {
    const isGlobal = s.combo_key === '__GLOBAL__';
    const roomMsgs = msgsByKey.get(s.combo_key) || [];
    const lastMsg = roomMsgs[0];
    const lastReadSeq = Number(s.last_read_seq || 0);

    let unreadCount = 0;
    for (const m of roomMsgs) {
      if (Number(m.seq_id || 0) > lastReadSeq) unreadCount += 1;
      else break;
    }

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

    const likeInfo = likesMap.get(s.combo_key) || { count: 0, liked: false };
    const pathArr = s.path || [];

    return {
      comboKey: s.combo_key,
      path: pathArr,
      displayPath: isGlobal ? [] : resolveDisplayWords(pathArr, chains),
      isGlobal,
      lastText,
      lastTime: lastMsg?.created_at || '',
      unreadCount,
      likesCount: likeInfo.count,
      likedByMe: likeInfo.liked,
      isValid: isGlobal ? true : isPathPossible(pathArr, chains)
    };
  });

  items.sort((a, b) => {
    if (a.isGlobal !== b.isGlobal) return a.isGlobal ? -1 : 1;
    return (b.lastTime || '').localeCompare(a.lastTime || '');
  });

  return items;
}
