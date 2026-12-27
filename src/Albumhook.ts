import { useState, useEffect, useCallback } from 'react';
import { supabase } from './Client';
import {
  type AvatarCropData,
  type ProfileBios,
  type ProfileThemeId,
  type UserGender,
  type UserPhoto,
} from './Types';
import { startChatFileUpload, deleteChatFiles } from './Upload';
import { readCache, writeCache } from './Cache';

const MAX_PHOTO_SIZE = 20 * 1024 * 1024;
const VALID_THEMES: ProfileThemeId[] = ['malachite', 'startups', 'travel', 'stories', 'fantasies'];

export function stripAvatarCropHash(raw: unknown): string | null {
  if (typeof raw !== 'string' || !raw.trim()) return null;
  const clean = raw.trim();
  const hashIdx = clean.indexOf('#crop=');
  return hashIdx === -1 ? clean : clean.slice(0, hashIdx);
}

export function isSamePhotoUrl(a: unknown, b: unknown): boolean {
  const cleanA = stripAvatarCropHash(a);
  const cleanB = stripAvatarCropHash(b);
  if (!cleanA || !cleanB) return false;
  return cleanA === cleanB;
}

export function parseAvatarUrlAndCrop(raw: unknown): { url: string | null; crop: AvatarCropData | null } {
  if (typeof raw !== 'string' || !raw.trim()) return { url: null, crop: null };
  const clean = raw.trim();
  const hashIdx = clean.indexOf('#crop=');
  if (hashIdx === -1) return { url: clean, crop: null };

  const url = clean.slice(0, hashIdx);
  const rawCrop = clean.slice(hashIdx + 6);
  const parts = rawCrop.split(',').map(Number);
  if (parts.length === 3 && parts.every((n) => Number.isFinite(n))) {
    return {
      url,
      crop: {
        x: parts[0],
        y: parts[1],
        z: Math.max(1, parts[2]),
      },
    };
  }
  return { url, crop: null };
}

export function formatAvatarUrlWithCrop(url: string | null, crop: AvatarCropData | null): string {
  const cleanUrl = stripAvatarCropHash(url);
  if (!cleanUrl) return '';
  if (!crop) return cleanUrl;
  return `${cleanUrl}#crop=${crop.x},${crop.y},${crop.z}`;
}

interface CachedProfileData {
  photos: UserPhoto[];
  avatarRaw?: string | null;
  avatarUrl?: string | null;
  city: string | null;
  gender: UserGender | null;
  birthDate: string | null;
  lastSeenAt: string | null;
  bios: ProfileBios;
  ownerTheme: ProfileThemeId;
}

function readCachedAvatarRaw(cached: CachedProfileData | null): string | null {
  if (!cached) return null;
  if (typeof cached.avatarRaw === 'string' && cached.avatarRaw.trim()) return cached.avatarRaw.trim();
  if (typeof cached.avatarUrl === 'string' && cached.avatarUrl.trim()) return cached.avatarUrl.trim();
  return null;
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

export function useProfilePhotos(
  profileAuthor: string,
  currentAuthor: string,
  onAvatarUpdated?: (rawUrl: string | null) => void,
  onOwnerThemeLoaded?: (theme: ProfileThemeId) => void
) {
  const isOwner = profileAuthor.toLowerCase() === currentAuthor.toLowerCase();
  const profileCacheKey = `profile::${profileAuthor.trim().toLowerCase()}`;

  const [photos, setPhotos] = useState<UserPhoto[]>(() => readCache<CachedProfileData>(profileCacheKey)?.photos || []);
  const [avatarRaw, setAvatarRaw] = useState<string | null>(() =>
    readCachedAvatarRaw(readCache<CachedProfileData>(profileCacheKey))
  );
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

  const parsedAvatar = parseAvatarUrlAndCrop(avatarRaw);
  const avatarUrl = parsedAvatar.url;
  const avatarCrop = parsedAvatar.crop;

  const persistProfileCache = useCallback(
    (patch: Partial<CachedProfileData>) => {
      const prev = readCache<CachedProfileData>(profileCacheKey);
      const nextRaw = patch.avatarRaw !== undefined ? patch.avatarRaw : readCachedAvatarRaw(prev) ?? avatarRaw;
      const next: CachedProfileData = {
        photos: patch.photos !== undefined ? patch.photos : prev?.photos || photos,
        avatarRaw: nextRaw,
        avatarUrl: stripAvatarCropHash(nextRaw),
        city: patch.city !== undefined ? patch.city : prev?.city ?? city,
        gender: patch.gender !== undefined ? patch.gender : prev?.gender ?? gender,
        birthDate: patch.birthDate !== undefined ? patch.birthDate : prev?.birthDate ?? birthDate,
        lastSeenAt: patch.lastSeenAt !== undefined ? patch.lastSeenAt : prev?.lastSeenAt ?? lastSeenAt,
        bios: patch.bios !== undefined ? patch.bios : prev?.bios || bios,
        ownerTheme: patch.ownerTheme !== undefined ? patch.ownerTheme : prev?.ownerTheme || ownerTheme,
      };
      writeCache(profileCacheKey, next);
    },
    [profileCacheKey, photos, avatarRaw, city, gender, birthDate, lastSeenAt, bios, ownerTheme]
  );

  const loadPhotos = useCallback(async () => {
    if (!profileAuthor) return;
    const cached = readCache<CachedProfileData>(profileCacheKey);
    if (cached) {
      setPhotos(cached.photos);
      setAvatarRaw(readCachedAvatarRaw(cached));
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
        .select('url, city, gender, birth_date, last_seen_at, bios, profile_theme')
        .ilike('author', profileAuthor)
        .maybeSingle(),
    ]);

    const nextPhotos =
      !photosRes.error && photosRes.data
        ? photosRes.data.map((row: any) => ({ ...row, sort_order: row.sort_order ?? 0 }))
        : cached?.photos || [];

    const nextAvatarRaw = avatarRes.data?.url ? String(avatarRes.data.url).trim() : null;
    const nextCity = avatarRes.data?.city || null;
    const nextGender = parseGender(avatarRes.data?.gender);
    const nextBirthDate = parseBirthDate(avatarRes.data?.birth_date);
    const nextLastSeen = avatarRes.data?.last_seen_at || null;
    const nextBios = parseBios(avatarRes.data?.bios);
    const loadedTheme = parseThemeId(avatarRes.data?.profile_theme) || 'malachite';

    setPhotos(nextPhotos);
    setAvatarRaw(nextAvatarRaw);
    setCity(nextCity);
    setGender(nextGender);
    setBirthDate(nextBirthDate);
    setLastSeenAt(nextLastSeen);
    setBios(nextBios);
    setOwnerTheme(loadedTheme);
    onOwnerThemeLoaded?.(loadedTheme);

    writeCache<CachedProfileData>(profileCacheKey, {
      photos: nextPhotos,
      avatarRaw: nextAvatarRaw,
      avatarUrl: stripAvatarCropHash(nextAvatarRaw),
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
    nextAvatarRaw: string | null,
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
        url: nextAvatarRaw || '',
        city: nextCity || null,
        gender: nextGender || null,
        birth_date: nextBirthDate || null,
        bios: nextBios,
        profile_theme: nextTheme,
        last_seen_at: nowIso,
        updated_at: nowIso,
      },
    ]);
    if (!error) {
      setLastSeenAt(nowIso);
      persistProfileCache({
        avatarRaw: nextAvatarRaw,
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
      avatarRaw,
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
      avatarRaw,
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
      avatarRaw,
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
      avatarRaw,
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
      avatarRaw,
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

  const removeAvatar = async (silent = false): Promise<boolean> => {
    if (!isOwner || (settingAvatar && !silent) || !avatarRaw) return false;
    if (!silent && !confirm('Убрать аватарку?')) return false;

    const prevRaw = avatarRaw;
    setAvatarRaw(null);
    persistProfileCache({ avatarRaw: null });
    onAvatarUpdated?.(null);

    setSettingAvatar(true);
    const { error } = await syncProfileRow(
      null,
      city,
      gender,
      birthDate,
      bios,
      ownerTheme
    );
    setSettingAvatar(false);

    if (error) {
      setAvatarRaw(prevRaw);
      persistProfileCache({ avatarRaw: prevRaw });
      onAvatarUpdated?.(prevRaw);
      alert('Ошибка: ' + error.message);
      return false;
    }
    return true;
  };

  const saveCroppedAvatar = async (photo: UserPhoto, crop: AvatarCropData): Promise<boolean> => {
    if (!isOwner || settingAvatar) return false;

    const nextRaw = formatAvatarUrlWithCrop(photo.url, crop);
    const prevRaw = avatarRaw;

    setAvatarRaw(nextRaw);
    persistProfileCache({ avatarRaw: nextRaw });
    onAvatarUpdated?.(nextRaw);

    setSettingAvatar(true);
    const { error } = await syncProfileRow(
      nextRaw,
      city,
      gender,
      birthDate,
      bios,
      ownerTheme
    );
    setSettingAvatar(false);

    if (error) {
      setAvatarRaw(prevRaw);
      persistProfileCache({ avatarRaw: prevRaw });
      onAvatarUpdated?.(prevRaw);
      alert('Не удалось сохранить аватар: ' + error.message);
      return false;
    }

    return true;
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

  const deletePhoto = async (photo: UserPhoto, silent = false): Promise<boolean> => {
    if (!isOwner || (deletingId && !silent)) return false;
    if (!silent && !confirm('Удалить эту фотографию?')) return false;

    setDeletingId(photo.id);
    if (!silent) {
      await new Promise((r) => window.setTimeout(r, 230));
    }

    const { error } = await supabase.from('user_photos').delete().eq('id', photo.id);

    if (error) {
      alert('Ошибка удаления: ' + error.message);
      setDeletingId(null);
      return false;
    }

    setPhotos((prev) => {
      const next = prev.filter((p) => p.id !== photo.id);
      persistProfileCache({ photos: next });
      return next;
    });
    if (isSamePhotoUrl(avatarUrl, photo.url)) {
      await syncProfileRow(null, city, gender, birthDate, bios, ownerTheme);
      setAvatarRaw(null);
      onAvatarUpdated?.(null);
    }
    if (photo.storage_path) await deleteChatFiles([photo.storage_path]);
    setDeletingId(null);
    return true;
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

      if (avatarUrl && deletedPhotos.some((p) => isSamePhotoUrl(avatarUrl, p.url))) {
        await syncProfileRow(null, city, gender, birthDate, bios, ownerTheme);
        setAvatarRaw(null);
        onAvatarUpdated?.(null);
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
    avatarCrop,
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
