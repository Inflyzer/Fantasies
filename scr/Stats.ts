import { supabase } from './Db';
import { type Fantasy } from './Edit';

export function resolveDisplayWords(keyWords: string[], fantasies: Fantasy[]): string[] {
  const dict = new Map<string, string>();
    for (const f of fantasies) {
        for (const fl of f.steps) {
              for (const w of fl) {
                      const clean = w.trim();
                              if (!dict.has(clean.toLowerCase())) dict.set(clean.toLowerCase(), clean);
                                    }
                                        }
                                          }
                                            return keyWords.map((w) => dict.get(w.toLowerCase()) || w);
                                            }

                                            export async function fetchFeedBranchStats(comboKey: string, author: string, needLikes: boolean) {
                                              const [{ count }, { data: readRow }] = await Promise.all([
                                                  supabase
                                                        .from('branch_messages')
                                                              .select('id', { count: 'exact', head: true })
                                                                    .eq('combo_key', comboKey),
                                                                        supabase
                                                                              .from('chat_reads')
                                                                                    .select('last_read_at')
                                                                                          .eq('combo_key', comboKey)
                                                                                                .eq('author', author)
                                                                                                      .maybeSingle(),
                                                                                                        ]);

                                                                                                          const lastReadIso = (readRow as any)?.last_read_at || '1970-01-01T00:00:00Z';

                                                                                                            const { count: unread } = await supabase
                                                                                                                .from('branch_messages')
                                                                                                                    .select('id', { count: 'exact', head: true })
                                                                                                                        .eq('combo_key', comboKey)
                                                                                                                            .neq('author', author)
                                                                                                                                .gt('created_at', lastReadIso);

                                                                                                                                  let likesCount = 0;
                                                                                                                                    let isLiked = false;

                                                                                                                                      if (needLikes) {
                                                                                                                                          const { data: likes } = await supabase
                                                                                                                                                .from('branch_likes')
                                                                                                                                                      .select('author')
                                                                                                                                                            .eq('combo_key', comboKey);
                                                                                                                                                                const list = likes || [];
                                                                                                                                                                    likesCount = list.length;
                                                                                                                                                                        isLiked = list.some((l: any) => l.author === author);
                                                                                                                                                                          }

                                                                                                                                                                            return {
                                                                                                                                                                                msgCount: count || 0,
                                                                                                                                                                                    unreadCount: unread || 0,
                                                                                                                                                                                        likesCount,
                                                                                                                                                                                            isLiked,
                                                                                                                                                                                              };
                                                                                                                                                                                              }

                                                                                                                                                                                              export async function fetchCardsLikes(comboKeys: string[], author: string) {
                                                                                                                                                                                                const result = new Map<string, { count: number; liked: boolean }>();
                                                                                                                                                                                                  if (comboKeys.length === 0) return result;

                                                                                                                                                                                                    const { data } = await supabase
                                                                                                                                                                                                        .from('branch_likes')
                                                                                                                                                                                                            .select('combo_key, author')
                                                                                                                                                                                                                .in('combo_key', comboKeys);

                                                                                                                                                                                                                  for (const row of data || []) {
                                                                                                                                                                                                                      const k = String(row.combo_key);
                                                                                                                                                                                                                          const entry = result.get(k) || { count: 0, liked: false };
                                                                                                                                                                                                                              entry.count += 1;
                                                                                                                                                                                                                                  if (row.author === author) entry.liked = true;
                                                                                                                                                                                                                                      result.set(k, entry);
                                                                                                                                                                                                                                        }

                                                                                                                                                                                                                                          return result;
                                                                                                                                                                                                                                          }
                                                                                                                                                                                                                                          