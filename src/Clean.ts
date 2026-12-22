import { supabase } from './Db';
import { type Fantasy } from './Edit';
import { norm, getComboKey } from './Tree';
import { deleteChatFiles } from './Send';

export function collectValidComboKeys(fantasies: Fantasy[]): Set<string> {
  const valid = new Set<string>(['__GLOBAL__']);

    for (const f of fantasies) {
        const floors = f.steps;
            if (floors.length === 0) continue;

                let prefixes: string[][] = [[]];

                    for (let fIdx = 0; fIdx < floors.length; fIdx++) {
                          const words = floors[fIdx].map(norm).filter(Boolean);
                                const subsets: string[][] = [[]];

                                      for (const w of words) {
                                              const len = subsets.length;
                                                      for (let i = 0; i < len; i++) {
                                                                subsets.push([...subsets[i], w]);
                                                                        }
                                                                              }

                                                                                    const nextFullPrefixes: string[][] = [];

                                                                                          for (const pref of prefixes) {
                                                                                                  for (const sub of subsets) {
                                                                                                            if (sub.length > 0) {
                                                                                                                        valid.add(getComboKey([...pref, ...sub]));
                                                                                                                                  }
                                                                                                                                            if (sub.length === words.length) {
                                                                                                                                                        nextFullPrefixes.push([...pref, ...sub]);
                                                                                                                                                                  }
                                                                                                                                                                          }
                                                                                                                                                                                }

                                                                                                                                                                                      prefixes = nextFullPrefixes;
                                                                                                                                                                                          }
                                                                                                                                                                                            }

                                                                                                                                                                                              return valid;
                                                                                                                                                                                              }

                                                                                                                                                                                              export async function cleanupOrphanChats(fantasies: Fantasy[]) {
                                                                                                                                                                                                const validKeys = collectValidComboKeys(fantasies);

                                                                                                                                                                                                  const [msgRes, subRes, likeRes] = await Promise.all([
                                                                                                                                                                                                      supabase.from('branch_messages').select('combo_key, file_url, attachments'),
                                                                                                                                                                                                          supabase.from('chat_subs').select('combo_key'),
                                                                                                                                                                                                              supabase.from('branch_likes').select('combo_key'),
                                                                                                                                                                                                                ]);

                                                                                                                                                                                                                  const orphanKeys = new Set<string>();
                                                                                                                                                                                                                    const orphanFilePaths = new Set<string>();
                                                                                                                                                                                                                      const marker = '/chat-files/';

                                                                                                                                                                                                                        for (const row of msgRes.data || []) {
                                                                                                                                                                                                                            const k = String(row.combo_key);
                                                                                                                                                                                                                                if (!validKeys.has(k)) {
                                                                                                                                                                                                                                      orphanKeys.add(k);
                                                                                                                                                                                                                                            const urls: string[] = [];
                                                                                                                                                                                                                                                  if (Array.isArray(row.attachments)) {
                                                                                                                                                                                                                                                          for (const a of row.attachments) if (a?.url) urls.push(a.url);
                                                                                                                                                                                                                                                                }
                                                                                                                                                                                                                                                                      if (row.file_url) urls.push(row.file_url);
                                                                                                                                                                                                                                                                            for (const url of urls) {
                                                                                                                                                                                                                                                                                    const idx = url.indexOf(marker);
                                                                                                                                                                                                                                                                                            if (idx !== -1) {
                                                                                                                                                                                                                                                                                                      const raw = url.slice(idx + marker.length).split('?')[0];
                                                                                                                                                                                                                                                                                                                if (raw) orphanFilePaths.add(decodeURIComponent(raw));
                                                                                                                                                                                                                                                                                                                        }
                                                                                                                                                                                                                                                                                                                              }
                                                                                                                                                                                                                                                                                                                                  }
                                                                                                                                                                                                                                                                                                                                    }

                                                                                                                                                                                                                                                                                                                                      for (const row of subRes.data || []) {
                                                                                                                                                                                                                                                                                                                                          const k = String(row.combo_key);
                                                                                                                                                                                                                                                                                                                                              if (!validKeys.has(k)) orphanKeys.add(k);
                                                                                                                                                                                                                                                                                                                                                }
                                                                                                                                                                                                                                                                                                                                                  for (const row of likeRes.data || []) {
                                                                                                                                                                                                                                                                                                                                                      const k = String(row.combo_key);
                                                                                                                                                                                                                                                                                                                                                          if (!validKeys.has(k)) orphanKeys.add(k);
                                                                                                                                                                                                                                                                                                                                                            }

                                                                                                                                                                                                                                                                                                                                                              const toDelete = Array.from(orphanKeys);
                                                                                                                                                                                                                                                                                                                                                                if (toDelete.length === 0) return;

                                                                                                                                                                                                                                                                                                                                                                  if (orphanFilePaths.size > 0) {
                                                                                                                                                                                                                                                                                                                                                                      await deleteChatFiles(Array.from(orphanFilePaths));
                                                                                                                                                                                                                                                                                                                                                                        }

                                                                                                                                                                                                                                                                                                                                                                          await Promise.all([
                                                                                                                                                                                                                                                                                                                                                                              supabase.from('branch_messages').delete().in('combo_key', toDelete),
                                                                                                                                                                                                                                                                                                                                                                                  supabase.from('chat_subs').delete().in('combo_key', toDelete),
                                                                                                                                                                                                                                                                                                                                                                                      supabase.from('branch_likes').delete().in('combo_key', toDelete),
                                                                                                                                                                                                                                                                                                                                                                                        ]);
                                                                                                                                                                                                                                                                                                                                                                                        }
                                                                                                                                                                                                                                                                                                                                                                                        