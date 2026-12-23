import { supabase } from './Db';
import { type Fantasy } from './Edit';
import { norm } from './Tree';

export function resolveDisplayWords(words: string[], fantasies: Fantasy[]): string[] {
  const dict = new Map<string, string>();
  for (const f of fantasies) {
    for (const floor of f.steps || []) {
      for (const w of floor) {
        const key = norm(w);
        if (!dict.has(key)) dict.set(key, w);
      }
    }
  }
  return words.map((w) => dict.get(norm(w)) || w);
}

export async function fetchFeedBranchStats(
  comboKey: string,
  author?: string,
  needLikes = false
): Promise<{ msgCount: number; unreadCount: number; likesCount: number; isLiked: boolean }> {
  const [totalRes, subRes, likesRes] = await Promise.all([
    supabase
      .from('branch_messages')
      .select('id', { count: 'exact', head: true })
      .eq('combo_key', comboKey),
    author
      ? supabase
          .from('chat_subs')
          .select('last_read_seq')
          .eq('author', author)
          .eq('combo_key', comboKey)
          .maybeSingle()
      : Promise.resolve({ data: null }),
    needLikes
      ? supabase.from('branch_likes').select('author').eq('combo_key', comboKey)
      : Promise.resolve({ data: null }),
  ]);

  const msgCount = totalRes.count || 0;
  const likesList = likesRes.data || [];
  const likesCount = likesList.length;
  const isLiked = Boolean(author && likesList.some((l: any) => l.author === author));

  let unreadCount = 0;
  if (author && msgCount > 0 && subRes.data) {
    const { count } = await supabase
      .from('branch_messages')
      .select('id', { count: 'exact', head: true })
      .eq('combo_key', comboKey)
      .neq('author', author)
      .gt('seq_id', Number(subRes.data.last_read_seq || 0));
    unreadCount = count || 0;
  }

  return { msgCount, unreadCount, likesCount, isLiked };
}

export async function fetchCardsLikes(
  keys: string[],
  author?: string
): Promise<Map<string, { count: number; liked: boolean }>> {
  const map = new Map<string, { count: number; liked: boolean }>();
  if (keys.length === 0) return map;

  const { data } = await supabase
    .from('branch_likes')
    .select('combo_key, author')
    .in('combo_key', keys);

  for (const row of data || []) {
    const cur = map.get(row.combo_key) || { count: 0, liked: false };
    cur.count += 1;
    if (author && row.author === author) cur.liked = true;
    map.set(row.combo_key, cur);
  }

  return map;
}
