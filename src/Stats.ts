import { supabase } from './Db';
import { type Fantasy } from './Edit';
import { isValidCategory, type CategoryId } from './Link';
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

export async function countUnreadForAuthor(
  author: string,
  category?: CategoryId,
  comboKey?: string
): Promise<number> {
  if (!author) return 0;

  let query = supabase
    .from('chat_subs')
    .select('category, combo_key, last_read_seq')
    .eq('author', author);

  if (category) {
    query = query.eq('category', category);
  }

  if (comboKey) {
    query = query.eq('combo_key', comboKey);
  } else {
    query = query.neq('combo_key', '__GLOBAL__');
  }

  const { data: subs } = await query;
  if (!subs || subs.length === 0) return 0;

  const counts = await Promise.all(
    (subs as any[]).map(async (s) => {
      const subCat: CategoryId = isValidCategory(s.category) ? s.category : 'fantasies';
      const { count } = await supabase
        .from('branch_messages')
        .select('id', { count: 'exact', head: true })
        .eq('category', subCat)
        .eq('combo_key', String(s.combo_key))
        .neq('author', author)
        .gt('seq_id', Number(s.last_read_seq || 0));
      return count || 0;
    })
  );

  return counts.reduce((sum, n) => sum + n, 0);
}

export async function fetchFeedBranchStats(
  category: CategoryId,
  comboKey: string,
  author?: string,
  needLikes = false
): Promise<{ msgCount: number; unreadCount: number; likesCount: number; isLiked: boolean }> {
  const [totalRes, unreadCount, likesRes] = await Promise.all([
    supabase
      .from('branch_messages')
      .select('id', { count: 'exact', head: true })
      .eq('category', category)
      .eq('combo_key', comboKey),
    author ? countUnreadForAuthor(author, category, comboKey) : Promise.resolve(0),
    needLikes
      ? supabase
          .from('branch_likes')
          .select('author')
          .eq('category', category)
          .eq('combo_key', comboKey)
      : Promise.resolve({ data: null }),
  ]);

  const msgCount = totalRes.count || 0;
  const likesList = likesRes.data || [];
  const likesCount = likesList.length;
  const isLiked = Boolean(author && likesList.some((l: any) => l.author === author));

  return { msgCount, unreadCount, likesCount, isLiked };
}

export async function fetchCardsLikes(
  category: CategoryId,
  keys: string[],
  author?: string
): Promise<Map<string, { count: number; liked: boolean }>> {
  const map = new Map<string, { count: number; liked: boolean }>();
  if (keys.length === 0) return map;

  const { data } = await supabase
    .from('branch_likes')
    .select('combo_key, author')
    .eq('category', category)
    .in('combo_key', keys);

  for (const row of data || []) {
    const cur = map.get(row.combo_key) || { count: 0, liked: false };
    cur.count += 1;
    if (author && row.author === author) cur.liked = true;
    map.set(row.combo_key, cur);
  }

  return map;
}
