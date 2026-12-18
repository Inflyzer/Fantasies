import { supabase } from './Db';
import { type Fantasy } from './Edit';
import { resolveDisplayWords, fetchCardsLikes } from './Stats';

export interface RoomPreview {
  comboKey: string;
    words: string[];
      lastAuthor: string;
        lastText: string;
          lastTime: string;
            lastTs: number;
              count: number;
                unreadCount: number;
                  likesCount: number;
                    isLiked: boolean;
                    }

                    export function formatRoomTime(iso: string) {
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

                                                  function buildAttachmentPreview(m: any): string {
                                                    const cleanText = (m.text || '').trim();
                                                      const list = Array.isArray(m.attachments) && m.attachments.length > 0
                                                          ? m.attachments
                                                              : m.file_url
                                                                  ? [{ type: m.file_type || '', name: m.file_name || '' }]
                                                                      : [];

                                                                        if (list.length === 0) return cleanText;

                                                                          const firstType = String(list[0]?.type || '');
                                                                            let badge = '📎 Файл';
                                                                              if (firstType.startsWith('image/')) badge = '📷 Фото';
                                                                                else if (firstType.startsWith('video/')) badge = '🎬 Видео';
                                                                                  else if (firstType.startsWith('audio/')) badge = '🎵 Аудио';

                                                                                    if (list.length > 1) badge += ` (${list.length})`;
                                                                                      return cleanText ? `${badge}: ${cleanText}` : badge;
                                                                                      }

                                                                                      export async function fetchMyRooms(currentAuthor: string, fantasies: Fantasy[]): Promise<RoomPreview[]> {
                                                                                        const { data: subs } = await supabase
                                                                                            .from('chat_subs')
                                                                                                .select('combo_key, created_at, last_read_at')
                                                                                                    .eq('author', currentAuthor);

                                                                                                      const subMap = new Map<string, { subTs: number; readTs: number }>();
                                                                                                        for (const s of subs || []) {
                                                                                                            const k = String((s as any).combo_key);
                                                                                                                subMap.set(k, {
                                                                                                                      subTs: (s as any).created_at ? new Date((s as any).created_at).getTime() : 0,
                                                                                                                            readTs: (s as any).last_read_at ? new Date((s as any).last_read_at).getTime() : 0,
                                                                                                                                });
                                                                                                                                  }

                                                                                                                                    const branchKeys = Array.from(subMap.keys()).filter((k) => k !== '__GLOBAL__');
                                                                                                                                      const keysToFetch = ['__GLOBAL__', ...branchKeys];

                                                                                                                                        const { data } = await supabase
                                                                                                                                            .from('branch_messages')
                                                                                                                                                .select('combo_key, author, text, created_at, file_url, file_name, file_type, attachments')
                                                                                                                                                    .in('combo_key', keysToFetch)
                                                                                                                                                        .order('created_at', { ascending: true });

                                                                                                                                                          const groups = new Map<string, any[]>();
                                                                                                                                                            groups.set('__GLOBAL__', []);
                                                                                                                                                              for (const k of branchKeys) groups.set(k, []);

                                                                                                                                                                for (const row of data || []) {
                                                                                                                                                                    const key = String(row.combo_key);
                                                                                                                                                                        if (!groups.has(key)) groups.set(key, []);
                                                                                                                                                                            groups.get(key)!.push(row);
                                                                                                                                                                              }

                                                                                                                                                                                const likesMap = await fetchCardsLikes(branchKeys, currentAuthor);
                                                                                                                                                                                  const list: RoomPreview[] = [];

                                                                                                                                                                                    for (const [comboKey, msgs] of groups.entries()) {
                                                                                                                                                                                        const last = msgs[msgs.length - 1];
                                                                                                                                                                                            const info = subMap.get(comboKey);
                                                                                                                                                                                                const subTs = info?.subTs ?? 0;
                                                                                                                                                                                                    const readTs = info?.readTs ?? 0;
                                                                                                                                                                                                        const lastTs = last ? new Date(last.created_at).getTime() : subTs;
                                                                                                                                                                                                            const isGlobal = comboKey === '__GLOBAL__';
                                                                                                                                                                                                                const likeInfo = likesMap.get(comboKey) || { count: 0, liked: false };

                                                                                                                                                                                                                    let unreadCount = 0;
                                                                                                                                                                                                                        if (!isGlobal) {
                                                                                                                                                                                                                              for (const m of msgs) {
                                                                                                                                                                                                                                      if (m.author !== currentAuthor && new Date(m.created_at).getTime() > readTs) {
                                                                                                                                                                                                                                                unreadCount += 1;
                                                                                                                                                                                                                                                        }
                                                                                                                                                                                                                                                              }
                                                                                                                                                                                                                                                                  }

                                                                                                                                                                                                                                                                      list.push({
                                                                                                                                                                                                                                                                            comboKey,
                                                                                                                                                                                                                                                                                  words: isGlobal ? [] : resolveDisplayWords(comboKey.split('|||').filter(Boolean), fantasies),
                                                                                                                                                                                                                                                                                        lastAuthor: last?.author || '',
                                                                                                                                                                                                                                                                                              lastText: last ? buildAttachmentPreview(last) : '',
                                                                                                                                                                                                                                                                                                    lastTime: last ? formatRoomTime(last.created_at) : '',
                                                                                                                                                                                                                                                                                                          lastTs,
                                                                                                                                                                                                                                                                                                                count: msgs.length,
                                                                                                                                                                                                                                                                                                                      unreadCount,
                                                                                                                                                                                                                                                                                                                            likesCount: isGlobal ? 0 : likeInfo.count,
                                                                                                                                                                                                                                                                                                                                  isLiked: isGlobal ? false : likeInfo.liked,
                                                                                                                                                                                                                                                                                                                                      });
                                                                                                                                                                                                                                                                                                                                        }

                                                                                                                                                                                                                                                                                                                                          list.sort((a, b) => {
                                                                                                                                                                                                                                                                                                                                              if (a.comboKey === '__GLOBAL__') return -1;
                                                                                                                                                                                                                                                                                                                                                  if (b.comboKey === '__GLOBAL__') return 1;
                                                                                                                                                                                                                                                                                                                                                      return b.lastTs - a.lastTs;
                                                                                                                                                                                                                                                                                                                                                        });

                                                                                                                                                                                                                                                                                                                                                          return list;
                                                                                                                                                                                                                                                                                                                                                          }
                                                                                                                                                                                                                                                                                                                                                          