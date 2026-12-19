import { useState, useEffect, useCallback } from 'react';
import { supabase } from './Db';
import { startChatFileUpload, deleteChatFiles } from './Send';

export interface UserPhoto {
  id: string;
  author: string;
  url: string;
  storage_path: string;
  created_at: string;
}

const MAX_PHOTO_SIZE = 20 * 1024 * 1024; // 20 МБ

export function useProfilePhotos(profileAuthor: string, currentAuthor: string) {
  const isOwner = profileAuthor.toLowerCase() === currentAuthor.toLowerCase();
  const [photos, setPhotos] = useState<UserPhoto[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploadingPct, setUploadingPct] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const loadPhotos = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('user_photos')
      .select('id, author, url, storage_path, created_at')
      .eq('author', profileAuthor)
      .order('created_at', { ascending: false });

    if (!error && data) {
      setPhotos(data);
    }
    setLoading(false);
  }, [profileAuthor]);

  useEffect(() => {
    loadPhotos();
  }, [loadPhotos]);

  const uploadPhotos = async (rawFiles: File[], onSuccess?: () => void) => {
    if (rawFiles.length === 0 || !isOwner) return;

    const valid: File[] = [];
    for (const f of rawFiles) {
      if (!f.type.startsWith('image/')) {
        alert(`Файл «${f.name}» не является фотографией и пропущен.`);
      } else if (f.size > MAX_PHOTO_SIZE) {
        alert(`Фото «${f.name}» больше 20 МБ и пропущено.`);
      } else {
        valid.push(f);
      }
    }

    if (valid.length === 0) return;

    for (let i = 0; i < valid.length; i++) {
      const file = valid[i];
      setUploadingPct(0);
      const { promise } = startChatFileUpload(file, (pct) => {
        setUploadingPct(pct);
      });

      const { attachment, error } = await promise;
      if (error || !attachment) {
        alert(`Ошибка загрузки «${file.name}»: ${error || 'Неизвестная ошибка'}`);
        continue;
      }

      const { data: inserted, error: dbErr } = await supabase
        .from('user_photos')
        .insert([
          {
            author: currentAuthor,
            url: attachment.url,
            storage_path: attachment.storagePath,
          },
        ])
        .select('id, author, url, storage_path, created_at')
        .single();

      if (dbErr) {
        alert('Ошибка сохранения фото: ' + dbErr.message);
        await deleteChatFiles([attachment.storagePath]);
      } else if (inserted) {
        setPhotos((prev) => [inserted, ...prev]);
        onSuccess?.();
      }
    }

    setUploadingPct(null);
  };

  const deletePhoto = async (photo: UserPhoto) => {
    if (!isOwner || deletingId) return;
    if (!confirm('Удалить эту фотографию?')) return;

    setDeletingId(photo.id);
    const { error } = await supabase.from('user_photos').delete().eq('id', photo.id);

    if (error) {
      alert('Ошибка удаления: ' + error.message);
    } else {
      setPhotos((prev) => prev.filter((p) => p.id !== photo.id));
      if (photo.storage_path) {
        await deleteChatFiles([photo.storage_path]);
      }
    }
    setDeletingId(null);
  };

  return {
    isOwner,
    photos,
    loading,
    uploadingPct,
    deletingId,
    uploadPhotos,
    deletePhoto,
  };
}
