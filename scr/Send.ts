import { supabase } from './Db';
import { type ChatMessage } from './Msgs';

const SUPABASE_URL = 'https://' + 'fyyyzhcigtqrhevumdyd' + '.supabase.co';
const SUPABASE_KEY = 'sb_publishable_jOczccxeK8zk8CUNx3gzBQ_3_bJEWI2';

export interface UploadedAttachment {
  url: string;
    name: string;
      type: string;
        storagePath: string;
        }

        export async function markChatRead(comboKey: string, author: string) {
          const { error } = await supabase.rpc('mark_chat_read', { p_combo_key: comboKey, p_author: author });
            if (error) console.error('mark_chat_read error:', error.message);
            }

            export async function fetchChatMeta(comboKey: string, author: string, needLikes: boolean) {
              let isSubscribed = false;
                if (comboKey !== '__GLOBAL__') {
                    const { data: sub } = await supabase
                          .from('chat_subs').select('combo_key')
                                .eq('combo_key', comboKey).eq('author', author).maybeSingle();
                                    isSubscribed = Boolean(sub);
                                      }
                                        let likesCount = 0;
                                          let isLiked = false;
                                            if (needLikes) {
                                                const { data: likes } = await supabase.from('branch_likes').select('author').eq('combo_key', comboKey);
                                                    const list = likes || [];
                                                        likesCount = list.length;
                                                            isLiked = list.some((l: any) => l.author === author);
                                                              }
                                                                return { isSubscribed, likesCount, isLiked };
                                                                }

                                                                export async function toggleChatSub(comboKey: string, author: string, nextSub: boolean) {
                                                                  if (comboKey === '__GLOBAL__') return { error: null };
                                                                    if (!nextSub) return supabase.from('chat_subs').delete().eq('combo_key', comboKey).eq('author', author);
                                                                      const res = await supabase.from('chat_subs').upsert([{ combo_key: comboKey, author }]);
                                                                        await markChatRead(comboKey, author);
                                                                          return res;
                                                                          }

                                                                          export async function toggleChatLike(comboKey: string, author: string, nextLiked: boolean) {
                                                                            if (nextLiked) return supabase.from('branch_likes').upsert([{ combo_key: comboKey, author }]);
                                                                              return supabase.from('branch_likes').delete().eq('combo_key', comboKey).eq('author', author);
                                                                              }

                                                                              export async function deleteChatFiles(storagePaths: string[]) {
                                                                                const valid = storagePaths.filter(Boolean);
                                                                                  if (valid.length === 0) return;
                                                                                    await supabase.storage.from('chat-files').remove(valid);
                                                                                    }

                                                                                    export function startChatFileUpload(
                                                                                      file: File,
                                                                                        onProgress: (percent: number) => void
                                                                                        ): { promise: Promise<{ attachment: UploadedAttachment | null; error: string | null }>; abort: () => void } {
                                                                                          const ext = file.name.split('.').pop() || 'bin';
                                                                                            const safePath = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${ext}`;
                                                                                              const xhr = new XMLHttpRequest();

                                                                                                const promise = (async () => {
                                                                                                    const { data: sessionData } = await supabase.auth.getSession();
                                                                                                        const token = sessionData.session?.access_token || SUPABASE_KEY;

                                                                                                            return new Promise<{ attachment: UploadedAttachment | null; error: string | null }>((resolve) => {
                                                                                                                  const formData = new FormData();
                                                                                                                        formData.append('cacheControl', '3600');
                                                                                                                              formData.append('', file);

                                                                                                                                    xhr.open('POST', `${SUPABASE_URL}/storage/v1/object/chat-files/${safePath}`);
                                                                                                                                          xhr.setRequestHeader('apikey', SUPABASE_KEY);
                                                                                                                                                xhr.setRequestHeader('Authorization', `Bearer ${token}`);
                                                                                                                                                      xhr.setRequestHeader('x-upsert', 'false');

                                                                                                                                                            xhr.upload.onprogress = (e) => {
                                                                                                                                                                    if (e.lengthComputable) onProgress(Math.round((e.loaded / e.total) * 100));
                                                                                                                                                                          };

                                                                                                                                                                                xhr.onload = () => {
                                                                                                                                                                                        if (xhr.status >= 200 && xhr.status < 300) {
                                                                                                                                                                                                  const { data } = supabase.storage.from('chat-files').getPublicUrl(safePath);
                                                                                                                                                                                                            resolve({
                                                                                                                                                                                                                        attachment: { url: data.publicUrl, name: file.name, type: file.type, storagePath: safePath },
                                                                                                                                                                                                                                    error: null,
                                                                                                                                                                                                                                              });
                                                                                                                                                                                                                                                      } else {
                                                                                                                                                                                                                                                                let msg = `Ошибка ${xhr.status}`;
                                                                                                                                                                                                                                                                          try {
                                                                                                                                                                                                                                                                                      const parsed = JSON.parse(xhr.responseText);
                                                                                                                                                                                                                                                                                                  if (parsed.message) msg = parsed.message;
                                                                                                                                                                                                                                                                                                            } catch {}
                                                                                                                                                                                                                                                                                                                      resolve({ attachment: null, error: msg });
                                                                                                                                                                                                                                                                                                                              }
                                                                                                                                                                                                                                                                                                                                    };

                                                                                                                                                                                                                                                                                                                                          xhr.onerror = () => resolve({ attachment: null, error: 'Ошибка сети при загрузке' });
                                                                                                                                                                                                                                                                                                                                                xhr.onabort = () => resolve({ attachment: null, error: 'ABORTED' });
                                                                                                                                                                                                                                                                                                                                                      xhr.send(formData);
                                                                                                                                                                                                                                                                                                                                                          });
                                                                                                                                                                                                                                                                                                                                                            })();

                                                                                                                                                                                                                                                                                                                                                              return { promise, abort: () => xhr.abort() };
                                                                                                                                                                                                                                                                                                                                                              }

                                                                                                                                                                                                                                                                                                                                                              export async function sendChatMessage(
                                                                                                                                                                                                                                                                                                                                                                comboKey: string,
                                                                                                                                                                                                                                                                                                                                                                  author: string,
                                                                                                                                                                                                                                                                                                                                                                    text: string,
                                                                                                                                                                                                                                                                                                                                                                      attachments: UploadedAttachment[] = []
                                                                                                                                                                                                                                                                                                                                                                      ) {
                                                                                                                                                                                                                                                                                                                                                                        const first = attachments[0] || null;
                                                                                                                                                                                                                                                                                                                                                                          const payload: Record<string, any> = {
                                                                                                                                                                                                                                                                                                                                                                              combo_key: comboKey,
                                                                                                                                                                                                                                                                                                                                                                                  author,
                                                                                                                                                                                                                                                                                                                                                                                      text,
                                                                                                                                                                                                                                                                                                                                                                                          file_url: first?.url || null,
                                                                                                                                                                                                                                                                                                                                                                                              file_name: first?.name || null,
                                                                                                                                                                                                                                                                                                                                                                                                  file_type: first?.type || null,
                                                                                                                                                                                                                                                                                                                                                                                                      attachments: attachments.map((a) => ({ url: a.url, name: a.name, type: a.type })),
                                                                                                                                                                                                                                                                                                                                                                                                        };

                                                                                                                                                                                                                                                                                                                                                                                                          const res = await supabase
                                                                                                                                                                                                                                                                                                                                                                                                              .from('branch_messages')
                                                                                                                                                                                                                                                                                                                                                                                                                  .insert([payload])
                                                                                                                                                                                                                                                                                                                                                                                                                      .select('id, author, text, created_at, file_url, file_name, file_type, attachments')
                                                                                                                                                                                                                                                                                                                                                                                                                          .single();

                                                                                                                                                                                                                                                                                                                                                                                                                            if (res.data && comboKey !== '__GLOBAL__') {
                                                                                                                                                                                                                                                                                                                                                                                                                                await supabase.from('chat_subs').upsert([{ combo_key: comboKey, author }]);
                                                                                                                                                                                                                                                                                                                                                                                                                                    await markChatRead(comboKey, author);
                                                                                                                                                                                                                                                                                                                                                                                                                                      }
                                                                                                                                                                                                                                                                                                                                                                                                                                        return res as { data: ChatMessage | null; error: any };
                                                                                                                                                                                                                                                                                                                                                                                                                                        }
                                                                                                                                                                                                                                                                                                                                                                                                                                        