import { supabase } from './Db';
import { ChainRecord, unpackFloors, norm } from './Tree';

export function resolveDisplayWords(words: string[], chains: ChainRecord[]): string[] {
  const dict = new Map<string, string>();
  for (const chain of chains) {
    const floors = unpackFloors(chain.floors || []);
    for (const floor of floors) {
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
  userId?: string
): Promise<{ total: number; unread: number }> {
  const { count: totalCount } = await supabase
    .from('branch_messages')
    .select('id', { count: 'exact', head: true })
    .eq('combo_key', comboKey);

  const total = totalCount || 0;
  if (!userId || total === 0) return { total, unread: 0 };

  const { data: sub } = await supabase
    .from('chat_subs')
    .select('last_read_seq')
    .eq('user_id', userId)
    .eq('combo_key', comboKey)
    .maybeSingle();

  if (!sub) return { total, unread: 0 };

  const { count: unreadCount } = await supabase
    .from('branch_messages')
    .select('id', { count: 'exact', head: true })
    .eq('combo_key', comboKey)
    .gt('seq_id', Number(sub.last_read_seq || 0));

  return { total, unread: unreadCount || 0 };
}

export async function fetchCardsLikes(
  keys: string[],
  userId?: string
): Promise<Map<string, { count: number; liked: boolean }>> {
  const map = new Map<string, { count: number; liked: boolean }>();
  if (keys.length === 0) return map;

  const { data } = await supabase
    .from('branch_likes')
    .select('combo_key, user_id')
    .in('combo_key', keys);

  (data || []).forEach((row: any) => {
    const cur = map.get(row.combo_key) || { count: 0, liked: false };
    cur.count += 1;
    if (userId && row.user_id === userId) cur.liked = true;
    map.set(row.combo_key, cur);
  });

  return map;
}
