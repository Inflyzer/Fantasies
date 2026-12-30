import { supabase, SUPABASE_URL, SUPABASE_ANON_KEY } from './Client';
import { type UploadedAttachment } from './Types';
import { compressImageFile } from './Shrink';

export async function deleteChatFiles(storagePaths: string[]) {
  const valid = storagePaths.filter(Boolean);
  if (valid.length === 0) return;
  await supabase.storage.from('chat-files').remove(valid);
}

export function startChatFileUpload(
  rawFile: File,
  onProgress: (percent: number) => void
): { promise: Promise<{ attachment: UploadedAttachment | null; error: string | null }>; abort: () => void } {
  const xhr = new XMLHttpRequest();
  let aborted = false;

  const promise = (async () => {
    const file = await compressImageFile(rawFile);
    if (aborted) return { attachment: null, error: 'ABORTED' };

    const ext = file.name.split('.').pop() || 'bin';
    const safePath = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${ext}`;

    const { data: sessionData } = await supabase.auth.getSession();
    const token = sessionData.session?.access_token || SUPABASE_ANON_KEY;

    return new Promise<{ attachment: UploadedAttachment | null; error: string | null }>((resolve) => {
      const formData = new FormData();
      formData.append('', file);

      xhr.open('POST', `${SUPABASE_URL}/storage/v1/object/chat-files/${safePath}`);
      xhr.setRequestHeader('apikey', SUPABASE_ANON_KEY);
      xhr.setRequestHeader('Authorization', `Bearer ${token}`);
      xhr.setRequestHeader('x-upsert', 'false');
      xhr.setRequestHeader('cache-control', '31536000');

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

  return {
    promise,
    abort: () => {
      aborted = true;
      xhr.abort();
    },
  };
}
