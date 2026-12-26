import { useState, useEffect, useCallback } from 'react';
import { supabase } from './Client';
import {
  type ProfileBios,
  type ProfileThemeId,
  type UserGender,
  type UserPhoto,
} from './Types';
import { startChatFileUpload, deleteChatFiles } from './Upload';

const MAX_PHOTO_SIZE = 20 * 1024 * 1024;
const VALID_THEMES: ProfileThemeId[] = ['malachite', 'startups', 'travel', 'stories', 'fantasies'];

function parseGender(raw: unknown): UserGender | null {
  return raw === 'male' || raw === 'female' ? raw : null;
}

function parseBirthDate(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const clean = raw.trim();
  return /^\d{4}-\d{2}-\d{2}$/.test(clean) ? clean : null;
}

function parseThemeId(raw: unknown): ProfileThemeId | null {
  return typeof raw === 'string' && VALID_THEMES.includes(raw as ProfileThemeId)
    ? (raw as ProfileThemeId)
    : null;
}

function parseBios(raw: unknown): ProfileBios {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out: ProfileBios = {};
  for (const key of VALID_THEMES) {
    const val = (raw as Record<string, unknown>)[key];
    if (typeof val === 'string' && val.trim()) {
      out[key] = val.trim().slice(0, 1000);
    }
  }
  return out;
}

export function useProfilePhotos(
  profileAuthor: string,
  currentAuthor: string,
  onAvatarUpdated?: (url: string | null) => void,
  onOwnerThemeLoaded?: (theme: ProfileThemeId) => void
) {
  const isOwner = profileAuthor.toLowerCase() === currentAuthor.toLowerCase();
  const [photos, setPhotos] = useState<UserPhoto[]>([]);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [city, setCity] = useState<string | null>(null);
  const [gender, setGender] = useState<UserGender | null>(null);
  const [birthDate, setBirthDate] = useState<string | null>(null);
  const [lastSeenAt, setLastSeenAt] = useState<string | null>(null);
  const [bios, setBios] = useState<ProfileBios>({});
  const [ownerTheme, setOwnerTheme] = useState<ProfileThemeId>('malachite');
  const [loading, setLoading] = useState(true);
  const [uploadingPct, setUploadingPct] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [savingOrder, setSavingOrder] = useState(false);
  const [settingAvatar, setSettingAvatar] = useState(false);
  const [savingCity, setSavingCity] = useState(false);
  const [savingGender, setSavingGender] = useState(false);
  const [savingBirthDate, setSavingBirthDate] = useState(false);
  const [savingBio, setSavingBio] = useState(false);

  const loadPhotos = useCallback(async () => {
    if (!profileAuthor) return;
    setLoading(true);
    const [photosRes, avatarRes] = await Promise.all([
      supabase
        .from('user_photos')
        .select('id, author, url, storage_path, sort_order, created_at')
        .ilike('author', profileAuthor)
        .order('sort_order', { ascending: true })
        .order('created_at', { ascending: false }),
      supabase
        .from('user_avatars')
        .select('url, city, gender, birth_date, last_seen_at, bios, profile_theme')
        .ilike('author', profileAuthor)
        .maybeSingle(),
    ]);

    if (!photosRes.error && photosRes.data) {
      setPhotos(photosRes.data.map((row: any) => ({ ...row, sort_order: row.sort_order ?? 0 })));
    }
    setAvatarUrl(avatarRes.data?.url || null);
    setCity(avatarRes.data?.city || null);
    setGender(parseGender(avatarRes.data?.gender));
    setBirthDate(parseBirthDate(avatarRes.data?.birth_date));
    setLastSeenAt(avatarRes.data?.last_seen_at || null);
    setBios(parseBios(avatarRes.data?.bios));

    const loadedTheme = parseThemeId(avatarRes.data?.profile_theme) || 'malachite';
    setOwnerTheme(loadedTheme);
    onOwnerThemeLoaded?.(loadedTheme);

    setLoading(false);
  }, [profileAuthor, onOwnerThemeLoaded]);

  useEffect(() => {
    loadPhotos();
  }, [loadPhotos]);

  const syncProfileRow = async (
    nextAvatar: string | null,
    nextCity: string | null,
    nextGender: UserGender | null,
    nextBirthDate: string | null,
    nextBios: ProfileBios,
    nextTheme: ProfileThemeId
  ) => {
    const nowIso = new Date().toISOString();
    const { error } = await supabase.from('user_avatars').upsert([
      {
        author: currentAuthor,
        url: nextAvatar || '',
        city: nextCity || null,
        gender: nextGender || null,
        birth_date: nextBirthDate || null,
        bios: nextBios,
        profile_theme: nextTheme,
        last_seen_at: nowIso,
        updated_at: nowIso,
      },
    ]);
    if (!error) setLastSeenAt(nowIso);
    return { error };
  };

  const updateOwnerTheme = async (nextTheme: ProfileThemeId) => {
    setOwnerTheme(nextTheme);
    if (!isOwner) return true;
    const { error } = await syncProfileRow(
      avatarUrl,
      city,
      gender,
      birthDate,
      bios,
      nextTheme
    );
    return !error;
  };

  const updateBio = async (theme: ProfileThemeId, rawText: string) => {
    if (!isOwner || savingBio) return false;
    const clean = rawText.trim().slice(0, 1000);
    const nextBios: ProfileBios = { ...bios };
    if (clean) nextBios[theme] = clean;
    else delete nextBios[theme];

    setSavingBio(true);
    const { error } = await syncProfileRow(
      avatarUrl,
      city,
      gender,
      birthDate,
      nextBios,
      ownerTheme
    );
    setSavingBio(false);

    if (error) {
      alert('Не удалось сохранить описание: ' + error.message);
      return false;
    }
    setBios(nextBios);
    return true;
  };

  const updateCity = async (nextCity: string | null) => {
    if (!isOwner || savingCity) return false;
    const clean = nextCity && nextCity.trim() ? nextCity.trim() : null;
    setSavingCity(true);

    const { error } = await syncProfileRow(
      avatarUrl,
      clean,
      gender,
      birthDate,
      bios,
      ownerTheme
    );

    setSavingCity(false);
    if (error) {
      alert('Не удалось сохранить город: ' + error.message);
      return false;
    }
    setCity(clean);
    return true;
  };

  const updateGender = async (nextGender: UserGender | null) => {
    if (!isOwner || savingGender) return false;
    setSavingGender(true);

    const { error } = await syncProfileRow(
      avatarUrl,
      city,
      nextGender,
      birthDate,
      bios,
      ownerTheme
    );

    setSavingGender(false);
    if (error) {
      alert('Не удалось сохранить пол: ' + error.message);
      return false;
    }
    setGender(nextGender);
    return true;
  };

  const updateBirthDate = async (nextBirthDate: string | null) => {
    if (!isOwner || savingBirthDate) return false;
    const clean = parseBirthDate(nextBirthDate);
    setSavingBirthDate(true);

    const { error } = await syncProfileRow(
      avatarUrl,
      city,
      gender,
      clean,
      bios,
      ownerTheme
    );

    setSavingBirthDate(false);
    if (error) {
      alert('Не удалось сохранить дату рождения: ' + error.message);
      return false;
    }
    setBirthDate(clean);
    return true;
  };

  const setAsAvatar = async (photo: UserPhoto, silent = false) => {
    if (!isOwner || (settingAvatar && !silent)) return;

    const isAlready = avatarUrl === photo.url;
    if (!silent && !confirm(isAlready ? 'Удалить аватарку?' : 'Сделать это фото аватаркой?')) return;

    setSettingAvatar(true);

    if (isAlready) {
      const { error } = await syncProfileRow(
        null,
        city,
        gender,
        birthDate,
        bios,
        ownerTheme
      );
      setSettingAvatar(false);
      if (error) alert('Ошибка: ' + error.message);
      else {
        setAvatarUrl(null);
        onAvatarUpdated?.(null);
      }
      return;
    }

    const { error } = await syncProfileRow(
      photo.url,
      city,
      gender,
      birthDate,
      bios,
      ownerTheme
    );

    setSettingAvatar(false);
    if (error) {
      alert('Не удалось установить аватар: ' + error.message);
    } else {
      setAvatarUrl(photo.url);
      onAvatarUpdated?.(photo.url);
    }
  };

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

    let minOrder = photos.reduce((min, p) => Math.min(min, p.sort_order ?? 0), 0);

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
        setPhotos((prev) => [{ ...inserted, sort_order: inserted.sort_order ?? minOrder }, ...prev]);
        onSuccess?.();
      }
    }

    setUploadingPct(null);
  };

  const deletePhoto = async (photo: UserPhoto, silent = false) => {
    if (!isOwner || (deletingId && !silent)) return;
    if (!silent && !confirm('Удалить эту фотографию?')) return;

    setDeletingId(photo.id);
    const { error } = await supabase.from('user_photos').delete().eq('id', photo.id);

    if (error) {
      alert('Ошибка удаления: ' + error.message);
    } else {
      setPhotos((prev) => prev.filter((p) => p.id !== photo.id));
      if (avatarUrl === photo.url) {
        await syncProfileRow(null, city, gender, birthDate, bios, ownerTheme);
        setAvatarUrl(null);
        onAvatarUpdated?.(null);
      }
      if (photo.storage_path) await deleteChatFiles([photo.storage_path]);
    }
    setDeletingId(null);
  };

  const savePhotosOrder = async (orderedList: UserPhoto[]) => {
    if (!isOwner) return false;
    setSavingOrder(true);
    const updated = orderedList.map((item, index) => ({ ...item, sort_order: index }));
    setPhotos(updated);

    const results = await Promise.all(
      updated.map((item) =>
        supabase.from('user_photos').update({ sort_order: item.sort_order }).eq('id', item.id)
      )
    );

    setSavingOrder(false);
    const failed = results.find((r) => r.error);
    if (failed?.error) {
      alert('Не удалось сохранить порядок: ' + failed.error.message);
      await loadPhotos();
      return false;
    }
    return true;
  };

  return {
    isOwner,
    photos,
    avatarUrl,
    city,
    gender,
    birthDate,
    lastSeenAt,
    bios,
    savingCity,
    savingGender,
    savingBirthDate,
    savingBio,
    updateCity,
    updateGender,
    updateBirthDate,
    updateBio,
    updateOwnerTheme,
    loading,
    uploadingPct,
    deletingId,
    savingOrder,
    settingAvatar,
    setAsAvatar,
    uploadPhotos,
    deletePhoto,
    savePhotosOrder,
  };
}
