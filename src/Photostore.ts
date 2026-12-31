import { supabase } from './Client';
import { type UserPhoto } from './Types';
import { startChatFileUpload, deleteChatFiles } from './Upload';
import {
  isPhotoAvatarSource,
  extractAvatarCropStoragePath,
  type NormalizedCrop,
} from './Cropmath';

const MAX_PHOTO_SIZE = 20 * 1024 * 1024;

export async function uploadUserPhotoList(params: {
  rawFiles: File[];
  currentAuthor: string;
  existingPhotos: UserPhoto[];
  onProgress: (pct: number | null) => void;
  onPhotoInserted: (photo: UserPhoto) => void;
}): Promise<void> {
  const { rawFiles, currentAuthor, existingPhotos, onProgress, onPhotoInserted } = params;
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

  let minOrder = existingPhotos.reduce((min, p) => Math.min(min, p.sort_order ?? 0), 0);

  for (let i = 0; i < valid.length; i++) {
    const file = valid[i];
    onProgress(0);
    const { promise } = startChatFileUpload(file, (pct) => {
      onProgress(pct);
    });

    const { attachment, error } = await promise;
    if (error || !attachment) {
      alert(`Ошибка загрузки «${file.name}»: ${error || 'Неизвестная ошибка'}`);
      continue;
    }

    minOrder -= 1;

    const { data: inserted, error: dbErr } = await supabase
      .from('user_photos')
      .insert([
        {
          author: currentAuthor,
          url: attachment.url,
          storage_path: attachment.storagePath,
          sort_order: minOrder,
        },
      ])
      .select('id, author, url, storage_path, sort_order, created_at')
      .single();

    if (dbErr) {
      alert('Ошибка сохранения фото: ' + dbErr.message);
      await deleteChatFiles([attachment.storagePath]);
    } else if (inserted) {
      onPhotoInserted({ ...inserted, sort_order: inserted.sort_order ?? minOrder });
    }
  }

  onProgress(null);
}

export async function prepareNextAvatarUrl(params: {
  photo: UserPhoto;
  currentAvatarUrl: string | null;
  croppedFile?: File;
  cropMeta?: NormalizedCrop;
}): Promise<{
  ok: boolean;
  nextAvatarUrl: string | null;
  oldCropPath: string | null;
  newlyUploadedPath: string | null;
}> {
  const { photo, currentAvatarUrl, croppedFile, cropMeta } = params;
  const isAlready = isPhotoAvatarSource(currentAvatarUrl, photo);
  const oldCropPath = extractAvatarCropStoragePath(currentAvatarUrl);

  if (isAlready && !croppedFile) {
    return {
      ok: true,
      nextAvatarUrl: null,
      oldCropPath,
      newlyUploadedPath: null,
    };
  }

  let nextAvatarUrl = photo.url;
  let newlyUploadedPath: string | null = null;

  if (croppedFile) {
    const { promise } = startChatFileUpload(croppedFile, () => {});
    const { attachment, error: upErr } = await promise;
    if (upErr || !attachment) {
      alert('Не удалось загрузить аватар: ' + (upErr || 'Ошибка загрузки'));
      return {
        ok: false,
        nextAvatarUrl: currentAvatarUrl,
        oldCropPath: null,
        newlyUploadedPath: null,
      };
    }
    newlyUploadedPath = attachment.storagePath;
    const hashParams = new URLSearchParams();
    hashParams.set('src', photo.id);
    if (cropMeta) {
      hashParams.set('s', String(cropMeta.scale));
      hashParams.set('rx', String(cropMeta.rx));
      hashParams.set('ry', String(cropMeta.ry));
    }
    nextAvatarUrl = `${attachment.url}#${hashParams.toString()}`;
  }

  return {
    ok: true,
    nextAvatarUrl,
    oldCropPath,
    newlyUploadedPath,
  };
}

export async function removeUserPhotoRow(photo: UserPhoto): Promise<{ error: any }> {
  const { error } = await supabase.from('user_photos').delete().eq('id', photo.id);
  if (!error && photo.storage_path) {
    await deleteChatFiles([photo.storage_path]);
  }
  return { error };
}

export async function updatePhotosSortOrder(orderedList: UserPhoto[]): Promise<{
  updated: UserPhoto[];
  error: any;
}> {
  const updated = orderedList.map((item, index) => ({ ...item, sort_order: index }));
  if (updated.length === 0) return { updated, error: null };

  const results = await Promise.all(
    updated.map((item) =>
      supabase.from('user_photos').update({ sort_order: item.sort_order }).eq('id', item.id)
    )
  );

  const failed = results.find((r) => r.error);
  return { updated, error: failed?.error || null };
}

export async function deletePhotoBatch(deletedPhotos: UserPhoto[]): Promise<{ error: any }> {
  if (deletedPhotos.length === 0) return { error: null };
  const ids = deletedPhotos.map((p) => p.id);
  const { error } = await supabase.from('user_photos').delete().in('id', ids);
  if (error) return { error };

  const paths = deletedPhotos.map((p) => p.storage_path).filter(Boolean);
  if (paths.length > 0) await deleteChatFiles(paths);
  return { error: null };
}
