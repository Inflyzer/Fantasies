import { supabase } from './Client';
import { type CategoryId, type Fantasy } from './Types';
import { norm } from './Tree';

export function resolveDisplayWords(words: string[], fantasies: Fantasy[]): string[] {
  const dict = new Map<string, string>();
  for (const f of fantasies) {
    for (const floor of f.steps || []) {
      for (const w of floor.words || []) {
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
  if (comboKey === '__GLOBAL__') return 0;

  let query = supabase
    .from('chat_subs')
    .select('category, combo_key, last_read_seq')
    .eq('author', author)
    .neq('combo_key', '__GLOBAL__');

  if (category) query = query.eq('category', category);
  if (comboKey) query = query.eq('combo_key', comboKey);

  const { data: subs } = await query;
  if (!subs || subs.length === 0) return 0;

  const keys = Array.from(new Set((subs as any[]).map((s) => String(s.combo_key))));
  const minSeq = (subs as any[]).reduce(
    (min, s) => Math.min(min, Number(s.last_read_seq || 0)),
    Infinity
  );

  let msgQuery = supabase
    .from('branch_messages')
    .select('category, combo_key, seq_id')
    .in('combo_key', keys)
    .neq('author', author)
    .gt('seq_id', Number.isFinite(minSeq) ? minSeq : 0);

  if (category) msgQuery = msgQuery.eq('category', category);

  const { data: msgs } = await msgQuery;
  if (!msgs || msgs.length === 0) return 0;

  const readMap = new Map<string, number>();
  for (const s of subs as any[]) {
    const uid = `${String(s.category || 'fantasies')}::${String(s.combo_key)}`;
    readMap.set(uid, Number(s.last_read_seq || 0));
  }

  let unread = 0;
  for (const m of msgs as any[]) {
    const uid = `${String(m.category || 'fantasies')}::${String(m.combo_key)}`;
    const lastRead = readMap.get(uid);
    if (lastRead !== undefined && Number(m.seq_id || 0) > lastRead) {
      unread += 1;
    }
  }

  return unread;
}
