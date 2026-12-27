import { useState, useEffect, useCallback } from 'react';
import { supabase } from './Client';
import {
  type ProfileBios,
  type ProfileThemeId,
  type UserGender,
  type UserPhoto,
} from './Types';
import { startChatFileUpload, deleteChatFiles } from './Upload';
import { readCache, writeCache } from './Cache';

const MAX_PHOTO_SIZE = 20 * 1024 * 1024;
const VALID_THEMES: ProfileThemeId[] = ['malachite', 'startups', 'travel', 'stories', 'fantasies'];

interface CachedProfileData {
  photos: UserPhoto[];
  avatarUrl: string | null;
  avatarSourceUrl: string | null;
  city: string | null;
  gender: UserGender | null;
  birthDate: string | null;
  lastSeenAt: string | null;
  bios: ProfileBios;
  ownerTheme: ProfileThemeId;
}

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

function extractChatFileStoragePath(url: string | null | undefined, photos: UserPhoto[]): string | null {
  if (!url) return null;
  if (photos.some((p) => p.url === url)) return null;
  const marker = '/chat-files/';
  const idx = url.indexOf(marker);
  if (idx === -1) return null;
  const raw = url.slice(idx + marker.length).split('?')[0];
  return raw ? decodeURIComponent(raw) : null;
}

export function useProfilePhotos(
  profileAuthor: string,
  currentAuthor: string,
  onAvatarUpdated?: (url: string | null) => void,
  onOwnerThemeLoaded?: (theme: ProfileThemeId) => void
) {
  const isOwner = profileAuthor.toLowerCase() === currentAuthor.toLowerCase();
  const profileCacheKey = `profile::${profileAuthor.trim().toLowerCase()}`;

  const [photos, setPhotos] = useState<UserPhoto[]>(() => readCache<CachedProfileData>(profileCacheKey)?.photos || []);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(() => readCache<CachedProfileData>(profileCacheKey)?.avatarUrl ?? null);
  const [avatarSourceUrl, setAvatarSourceUrl] = useState<string | null>(() => {
    const c = readCache<CachedProfileData>(profileCacheKey);
    return c?.avatarSourceUrl ?? c?.avatarUrl ?? null;
  });
  const [city, setCity] = useState<string | null>(() => readCache<CachedProfileData>(profileCacheKey)?.city ?? null);
  const [gender, setGender] = useState<UserGender | null>(() => readCache<CachedProfileData>(profileCacheKey)?.gender ?? null);
  const [birthDate, setBirthDate] = useState<string | null>(() => readCache<CachedProfileData>(profileCacheKey)?.birthDate ?? null);
  const [lastSeenAt, setLastSeenAt] = useState<string | null>(() => readCache<CachedProfileData>(profileCacheKey)?.lastSeenAt ?? null);
  const [bios, setBios] = useState<ProfileBios>(() => readCache<CachedProfileData>(profileCacheKey)?.bios || {});
  const [ownerTheme, setOwnerTheme] = useState<ProfileThemeId>(() => readCache<CachedProfileData>(profileCacheKey)?.ownerTheme || 'malachite');
  const [loading, setLoading] = useState(() => readCache<CachedProfileData>(profileCacheKey) === null);
  const [uploadingPct, setUploadingPct] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [savingOrder, setSavingOrder] = useState(false);
  const [settingAvatar, setSettingAvatar] = useState(false);
  const [savingCity, setSavingCity] = useState(false);
  const [savingGender, setSavingGender] = useState(false);
  const [savingBirthDate, setSavingBirthDate] = useState(false);
  const [savingBio, setSavingBio] = useState(false);

  const persistProfileCache = useCallback(
    (patch: Partial<CachedProfileData>) => {
      const prev = readCache<CachedProfileData>(profileCacheKey);
      const next: CachedProfileData = {
        photos: patch.photos !== undefined ? patch.photos : prev?.photos || photos,
        avatarUrl: patch.avatarUrl !== undefined ? patch.avatarUrl : prev?.avatarUrl ?? avatarUrl,
        avatarSourceUrl:
          patch.avatarSourceUrl !== undefined
            ? patch.avatarSourceUrl
            : prev?.avatarSourceUrl ?? avatarSourceUrl,
        city: patch.city !== undefined ? patch.city : prev?.city ?? city,
        gender: patch.gender !== undefined ? patch.gender : prev?.gender ?? gender,
        birthDate: patch.birthDate !== undefined ? patch.birthDate : prev?.birthDate ?? birthDate,
        lastSeenAt: patch.lastSeenAt !== undefined ? patch.lastSeenAt : prev?.lastSeenAt ?? lastSeenAt,
        bios: patch.bios !== undefined ? patch.bios : prev?.bios || bios,
        ownerTheme: patch.ownerTheme !== undefined ? patch.ownerTheme : prev?.ownerTheme || ownerTheme,
      };
      writeCache(profileCacheKey, next);
    },
    [profileCacheKey, photos, avatarUrl, avatarSourceUrl, city, gender, birthDate, lastSeenAt, bios, ownerTheme]
  );

  const loadPhotos = useCallback(async () => {
    if (!profileAuthor) return;
    const cached = readCache<CachedProfileData>(profileCacheKey);
    if (cached) {
      setPhotos(cached.photos);
      setAvatarUrl(cached.avatarUrl);
      setAvatarSourceUrl(cached.avatarSourceUrl ?? cached.avatarUrl);
      setCity(cached.city);
      setGender(cached.gender);
      setBirthDate(cached.birthDate);
      setLastSeenAt(cached.lastSeenAt);
      setBios(cached.bios);
      setOwnerTheme(cached.ownerTheme);
      onOwnerThemeLoaded?.(cached.ownerTheme);
      setLoading(false);
    } else {
      setLoading(true);
    }

    const [photosRes, avatarRes] = await Promise.all([
      supabase
        .from('user_photos')
        .select('id, author, url, storage_path, sort_order, created_at')
        .ilike('author', profileAuthor)
        .order('sort_order', { ascending: true })
        .order('created_at', { ascending: false }),
      supabase
        .from('user_avatars')
        .select('url, source_url, city, gender, birth_date, last_seen_at, bios, profile_theme')
        .ilike('author', profileAuthor)
        .maybeSingle(),
    ]);

    const nextPhotos =
      !photosRes.error && photosRes.data
        ? photosRes.data.map((row: any) => ({ ...row, sort_order: row.sort_order ?? 0 }))
        : cached?.photos || [];

    const nextAvatar = avatarRes.data?.url || null;
    const nextSource = nextAvatar
      ? avatarRes.data?.source_url || nextAvatar
      : null;
    const nextCity = avatarRes.data?.city || null;
    const nextGender = parseGender(avatarRes.data?.gender);
    const nextBirthDate = parseBirthDate(avatarRes.data?.birth_date);
    const nextLastSeen = avatarRes.data?.last_seen_at || null;
    const nextBios = parseBios(avatarRes.data?.bios);
    const loadedTheme = parseThemeId(avatarRes.data?.profile_theme) || 'malachite';

    setPhotos(nextPhotos);
    setAvatarUrl(nextAvatar);
    setAvatarSourceUrl(nextSource);
    setCity(nextCity);
    setGender(nextGender);
    setBirthDate(nextBirthDate);
    setLastSeenAt(nextLastSeen);
    setBios(nextBios);
    setOwnerTheme(loadedTheme);
    onOwnerThemeLoaded?.(loadedTheme);

    writeCache<CachedProfileData>(profileCacheKey, {
      photos: nextPhotos,
      avatarUrl: nextAvatar,
      avatarSourceUrl: nextSource,
      city: nextCity,
      gender: nextGender,
      birthDate: nextBirthDate,
      lastSeenAt: nextLastSeen,
      bios: nextBios,
      ownerTheme: loadedTheme,
    });

    setLoading(false);
  }, [profileAuthor, profileCacheKey, onOwnerThemeLoaded]);

  useEffect(() => {
    loadPhotos();
  }, [loadPhotos]);

  const syncProfileRow = async (
    nextAvatar: string | null,
    nextSourceUrl: string | null,
    nextCity: string | null,
    nextGender: UserGender | null,
    nextBirthDate: string | null,
    nextBios: ProfileBios,
    nextTheme: ProfileThemeId
  ) => {
    const nowIso = new Date().toISOString();
    const resolvedSource = nextAvatar ? nextSourceUrl || nextAvatar : null;
    const payloadWithSource = {
      author: currentAuthor,
      url: nextAvatar || '',
      source_url: resolvedSource,
      city: nextCity || null,
      gender: nextGender || null,
      birth_date: nextBirthDate || null,
      bios: nextBios,
      profile_theme: nextTheme,
      last_seen_at: nowIso,
      updated_at: nowIso,
    };

    let { error } = await supabase.from('user_avatars').upsert([payloadWithSource]);

    if (error && error.message && error.message.includes('source_url')) {
      const { source_url: _omit, ...fallbackPayload } = payloadWithSource;
      const retry = await supabase.from('user_avatars').upsert([fallbackPayload]);
      error = retry.error;
    }

    if (!error) {
      setLastSeenAt(nowIso);
      persistProfileCache({
        avatarUrl: nextAvatar,
        avatarSourceUrl: resolvedSource,
        city: nextCity,
        gender: nextGender,
        birthDate: nextBirthDate,
        bios: nextBios,
        ownerTheme: nextTheme,
        lastSeenAt: nowIso,
      });
    }
    return { error };
  };

  const updateOwnerTheme = async (nextTheme: ProfileThemeId) => {
    setOwnerTheme(nextTheme);
    persistProfileCache({ ownerTheme: nextTheme });
    if (!isOwner) return true;
    const { error } = await syncProfileRow(
      avatarUrl,
      avatarSourceUrl,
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
      avatarSourceUrl,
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
      avatarSourceUrl,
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
      avatarSourceUrl,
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
      avatarSourceUrl,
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

  const removeAvatar = async (silent = false) => {
    if (!isOwner || (settingAvatar && !silent)) return;
    if (!silent && !confirm('Убрать аватарку?')) return;

    setSettingAvatar(true);
    const oldCropPath = extractChatFileStoragePath(avatarUrl, photos);

    const { error } = await syncProfileRow(
      null,
      null,
      city,
      gender,
      birthDate,
      bios,
      ownerTheme
    );

    setSettingAvatar(false);
    if (error) {
      alert('Ошибка: ' + error.message);
    } else {
      setAvatarUrl(null);
      setAvatarSourceUrl(null);
      onAvatarUpdated?.(null);
      if (oldCropPath) await deleteChatFiles([oldCropPath]);
    }
  };

  const saveCroppedAvatar = async (croppedFile: File, sourcePhoto: UserPhoto) => {
    if (!isOwner || settingAvatar) return;
    setSettingAvatar(true);

    const { promise } = startChatFileUpload(croppedFile, () => {});
    const { attachment, error: uploadErr } = await promise;

    if (uploadErr || !attachment) {
      setSettingAvatar(false);
      alert('Не удалось загрузить аватарку: ' + (uploadErr || 'Ошибка сети'));
      return;
    }

    const oldCropPath = extractChatFileStoragePath(avatarUrl, photos);

    const { error } = await syncProfileRow(
      attachment.url,
      sourcePhoto.url,
      city,
      gender,
      birthDate,
      bios,
      ownerTheme
    );

    setSettingAvatar(false);
    if (error) {
      await deleteChatFiles([attachment.storagePath]);
      alert('Не удалось установить аватар: ' + error.message);
    } else {
      setAvatarUrl(attachment.url);
      setAvatarSourceUrl(sourcePhoto.url);
      onAvatarUpdated?.(attachment.url);
      if (oldCropPath && oldCropPath !== attachment.storagePath) {
        await deleteChatFiles([oldCropPath]);
      }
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
        setPhotos((prev) => {
          const next = [{ ...inserted, sort_order: inserted.sort_order ?? minOrder }, ...prev];
          persistProfileCache({ photos: next });
          return next;
        });
        onSuccess?.();
      }
    }

    setUploadingPct(null);
  };

  const deletePhoto = async (photo: UserPhoto, silent = false) => {
    if (!isOwner || (deletingId && !silent)) return;
    if (!silent && !confirm('Удалить эту фотографию?')) return;

    setDeletingId(photo.id);
    const animDelay = silent
      ? Promise.resolve()
      : new Promise<void>((r) => window.setTimeout(r, 230));
    const [{ error }] = await Promise.all([
      supabase.from('user_photos').delete().eq('id', photo.id),
      animDelay,
    ]);

    if (error) {
      alert('Ошибка удаления: ' + error.message);
    } else {
      const remaining = photos.filter((p) => p.id !== photo.id);
      setPhotos(remaining);
      persistProfileCache({ photos: remaining });

      const isThisAvatar =
        avatarSourceUrl === photo.url || avatarUrl === photo.url;
      if (isThisAvatar) {
        const oldCropPath = extractChatFileStoragePath(avatarUrl, remaining);
        await syncProfileRow(null, null, city, gender, birthDate, bios, ownerTheme);
        setAvatarUrl(null);
        setAvatarSourceUrl(null);
        onAvatarUpdated?.(null);
        if (oldCropPath) await deleteChatFiles([oldCropPath]);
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
    persistProfileCache({ photos: updated });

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

  const commitDraftChanges = async (
    nextPhotos: UserPhoto[],
    deletedPhotos: UserPhoto[]
  ): Promise<boolean> => {
    if (!isOwner) return false;
    setSavingOrder(true);

    if (deletedPhotos.length > 0) {
      const ids = deletedPhotos.map((p) => p.id);
      const { error: delErr } = await supabase.from('user_photos').delete().in('id', ids);
      if (delErr) {
        setSavingOrder(false);
        alert('Ошибка удаления: ' + delErr.message);
        await loadPhotos();
        return false;
      }

      const deletedUrls = new Set(deletedPhotos.map((p) => p.url));
      const isAvatarDeleted =
        (avatarSourceUrl && deletedUrls.has(avatarSourceUrl)) ||
        (avatarUrl && deletedUrls.has(avatarUrl));

      if (isAvatarDeleted) {
        const oldCropPath = extractChatFileStoragePath(avatarUrl, nextPhotos);
        await syncProfileRow(null, null, city, gender, birthDate, bios, ownerTheme);
        setAvatarUrl(null);
        setAvatarSourceUrl(null);
        onAvatarUpdated?.(null);
        if (oldCropPath) await deleteChatFiles([oldCropPath]);
      }

      const paths = deletedPhotos.map((p) => p.storage_path).filter(Boolean);
      if (paths.length > 0) await deleteChatFiles(paths);
    }

    const updated = nextPhotos.map((item, index) => ({ ...item, sort_order: index }));
    setPhotos(updated);
    persistProfileCache({ photos: updated });

    if (updated.length > 0) {
      const results = await Promise.all(
        updated.map((item) =>
          supabase.from('user_photos').update({ sort_order: item.sort_order }).eq('id', item.id)
        )
      );
      const failed = results.find((r) => r.error);
      if (failed?.error) {
        setSavingOrder(false);
        alert('Не удалось сохранить порядок: ' + failed.error.message);
        await loadPhotos();
        return false;
      }
    }

    setSavingOrder(false);
    return true;
  };

  return {
    isOwner,
    photos,
    avatarUrl,
    avatarSourceUrl,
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
    removeAvatar,
    saveCroppedAvatar,
    uploadPhotos,
    deletePhoto,
    savePhotosOrder,
    commitDraftChanges,
  };
}
