import { supabase, SUPABASE_URL, SUPABASE_ANON_KEY } from './Db';

export function startChatFileUpload(
  file: File,
  onProgress: (pct: number) => void
): { promise: Promise<string>; abort: () => void } {
  let xhrRef: XMLHttpRequest | null = null;
  let aborted = false;

  const promise = (async () => {
    const { data: sessionData } = await supabase.auth.getSession();
    const token = sessionData.session?.access_token || SUPABASE_ANON_KEY;

    const ext = file.name.split('.').pop() || 'bin';
    const fileName = `${Date.now()}_${Math.random().toString(36).slice(2)}.${ext}`;
    const url = `${SUPABASE_URL}/storage/v1/object/chat-files/${fileName}`;

    return await new Promise<string>((resolve, reject) => {
      if (aborted) {
        reject(new Error('Отменено'));
        return;
      }
      const xhr = new XMLHttpRequest();
      xhrRef = xhr;

      xhr.upload.onprogress = (e) => {
        if (e.lengthComputable) {
          const pct = Math.min(99, Math.round((e.loaded / e.total) * 100));
          onProgress(pct);
        }
      };

      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          onProgress(100);
          const { data } = supabase.storage.from('chat-files').getPublicUrl(fileName);
          resolve(data.publicUrl);
        } else {
          reject(new Error(`Ошибка загрузки (${xhr.status})`));
        }
      };

      xhr.onerror = () => reject(new Error('Сбой сети при загрузке файла'));
      xhr.onabort = () => reject(new Error('Отменено'));

      xhr.open('POST', url);
      xhr.setRequestHeader('apikey', SUPABASE_ANON_KEY);
      xhr.setRequestHeader('Authorization', `Bearer ${token}`);
      xhr.setRequestHeader('Content-Type', file.type || 'application/octet-stream');
      xhr.send(file);
    });
  })();

  return {
    promise,
    abort: () => {
      aborted = true;
      if (xhrRef) xhrRef.abort();
    }
  };
}

export async function removeChatFileFromStorage(fileUrl?: string | null) {
  if (!fileUrl) return;
  try {
    const marker = '/chat-files/';
    const idx = fileUrl.indexOf(marker);
    if (idx === -1) return;
    const storagePath = decodeURIComponent(fileUrl.slice(idx + marker.length).split('?')[0]);
    if (storagePath) {
      await supabase.storage.from('chat-files').remove([storagePath]);
    }
  } catch (e) {
    console.warn('Не удалось удалить файл чата из Storage:', e);
  }
}

export async function sendChatMessage(params: {
  comboKey: string;
  path: string[];
  userId: string;
  userNick: string;
  text: string;
  fileUrl?: string | null;
  fileName?: string | null;
  fileType?: string | null;
}) {
  const { error } = await supabase.from('branch_messages').insert({
    combo_key: params.comboKey,
    path: params.path,
    user_id: params.userId,
    user_nick: params.userNick,
    text: params.text.trim(),
    file_url: params.fileUrl || null,
    file_name: params.fileName || null,
    file_type: params.fileType || null
  });
  if (error) throw error;

  await supabase.from('chat_subs').upsert(
    {
      user_id: params.userId,
      combo_key: params.comboKey,
      path: params.path
    },
    { onConflict: 'user_id,combo_key', ignoreDuplicates: true }
  );

  await markChatAsRead(params.comboKey);
}

export async function markChatAsRead(comboKey: string) {
  const { error } = await supabase.rpc('mark_chat_read', { p_combo_key: comboKey });
  if (error) {
    console.warn('mark_chat_read:', error.message);
  }
}
