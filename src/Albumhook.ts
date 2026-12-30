import { useState, useEffect, useCallback } from 'react';
import {
  type NickDisplayMode,
  type ProfileBios,
  type ProfileNicks,
  type ProfileThemeId,
  type UserGender,
  type UserPhoto,
} from './Types';
import { deleteChatFiles } from './Upload';
import {
  isPhotoAvatarSource,
  extractAvatarCropStoragePath,
  type NormalizedCrop,
} from './Avacrop';
import {
  type CachedProfileData,
  readProfileCache,
  writeProfileCache,
  parseBirthDate,
  fetchProfileBundle,
  saveProfileRow,
} from './Profiledata';
import {
  uploadUserPhotoList,
  prepareNextAvatarUrl,
  removeUserPhotoRow,
  updatePhotosSortOrder,
  deletePhotoBatch,
} from './Photostore';
import { putCachedIdentity } from './Identity';

export function useProfilePhotos(
  profileAuthor: string,
  currentAuthor: string,
  onAvatarUpdated?: (url: string | null) => void,
  onOwnerThemeLoaded?: (theme: ProfileThemeId) => void
) {
  const isOwner = profileAuthor.toLowerCase() === currentAuthor.toLowerCase();

  const [photos, setPhotos] = useState<UserPhoto[]>(() => readProfileCache(profileAuthor)?.photos || []);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(() => readProfileCache(profileAuthor)?.avatarUrl ?? null);
  const [login, setLogin] = useState<string | null>(() => readProfileCache(profileAuthor)?.login ?? null);
  const [city, setCity] = useState<string | null>(() => readProfileCache(profileAuthor)?.city ?? null);
  const [gender, setGender] = useState<UserGender | null>(() => readProfileCache(profileAuthor)?.gender ?? null);
  const [birthDate, setBirthDate] = useState<string | null>(() => readProfileCache(profileAuthor)?.birthDate ?? null);
  const [lastSeenAt, setLastSeenAt] = useState<string | null>(() => readProfileCache(profileAuthor)?.lastSeenAt ?? null);
  const [bios, setBios] = useState<ProfileBios>(() => readProfileCache(profileAuthor)?.bios || {});
  const [nicks, setNicks] = useState<ProfileNicks>(() => readProfileCache(profileAuthor)?.nicks || {});
  const [nickMode, setNickMode] = useState<NickDisplayMode>(() => readProfileCache(profileAuthor)?.nickMode || 'category');
  const [ownerTheme, setOwnerTheme] = useState<ProfileThemeId>(() => readProfileCache(profileAuthor)?.ownerTheme || 'malachite');
  const [loading, setLoading] = useState(() => readProfileCache(profileAuthor) === null);
  const [uploadingPct, setUploadingPct] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [savingOrder, setSavingOrder] = useState(false);
  const [settingAvatar, setSettingAvatar] = useState(false);
  const [savingLogin, setSavingLogin] = useState(false);
  const [savingCity, setSavingCity] = useState(false);
  const [savingGender, setSavingGender] = useState(false);
  const [savingBirthDate, setSavingBirthDate] = useState(false);
  const [savingBio, setSavingBio] = useState(false);
  const [savingNick, setSavingNick] = useState(false);
  const [savingNickMode, setSavingNickMode] = useState(false);

  const persistProfileCache = useCallback(
    (patch: Partial<CachedProfileData>) => {
      const prev = readProfileCache(profileAuthor);
      const next: CachedProfileData = {
        photos: patch.photos !== undefined ? patch.photos : prev?.photos || photos,
        avatarUrl: patch.avatarUrl !== undefined ? patch.avatarUrl : prev?.avatarUrl ?? avatarUrl,
        login: patch.login !== undefined ? patch.login : prev?.login ?? login,
        city: patch.city !== undefined ? patch.city : prev?.city ?? city,
        gender: patch.gender !== undefined ? patch.gender : prev?.gender ?? gender,
        birthDate: patch.birthDate !== undefined ? patch.birthDate : prev?.birthDate ?? birthDate,
        lastSeenAt: patch.lastSeenAt !== undefined ? patch.lastSeenAt : prev?.lastSeenAt ?? lastSeenAt,
        bios: patch.bios !== undefined ? patch.bios : prev?.bios || bios,
        nicks: patch.nicks !== undefined ? patch.nicks : prev?.nicks || nicks,
        nickMode: patch.nickMode !== undefined ? patch.nickMode : prev?.nickMode || nickMode,
        ownerTheme: patch.ownerTheme !== undefined ? patch.ownerTheme : prev?.ownerTheme || ownerTheme,
      };
      writeProfileCache(profileAuthor, next);
      putCachedIdentity({
        author: profileAuthor,
        avatarUrl: next.avatarUrl,
        nicks: next.nicks,
        nickMode: next.nickMode,
        ownerTheme: next.ownerTheme,
      });
    },
    [profileAuthor, photos, avatarUrl, login, city, gender, birthDate, lastSeenAt, bios, nicks, nickMode, ownerTheme]
  );

  const loadPhotos = useCallback(async () => {
    if (!profileAuthor) return;
    const cached = readProfileCache(profileAuthor);
    if (cached) {
      setPhotos(cached.photos);
      setAvatarUrl(cached.avatarUrl);
      setLogin(cached.login ?? null);
      setCity(cached.city);
      setGender(cached.gender);
      setBirthDate(cached.birthDate);
      setLastSeenAt(cached.lastSeenAt);
      setBios(cached.bios);
      setNicks(cached.nicks || {});
      setNickMode(cached.nickMode || 'category');
      setOwnerTheme(cached.ownerTheme);
      onOwnerThemeLoaded?.(cached.ownerTheme);
      setLoading(false);
    } else {
      setLoading(true);
    }

    const fresh = await fetchProfileBundle(profileAuthor, cached?.photos || []);
    setPhotos(fresh.photos);
    setAvatarUrl(fresh.avatarUrl);
    setLogin(fresh.login);
    setCity(fresh.city);
    setGender(fresh.gender);
    setBirthDate(fresh.birthDate);
    setLastSeenAt(fresh.lastSeenAt);
    setBios(fresh.bios);
    setNicks(fresh.nicks);
    setNickMode(fresh.nickMode);
    setOwnerTheme(fresh.ownerTheme);
    onOwnerThemeLoaded?.(fresh.ownerTheme);
    writeProfileCache(profileAuthor, fresh);
    putCachedIdentity({
      author: profileAuthor,
      avatarUrl: fresh.avatarUrl,
      nicks: fresh.nicks,
      nickMode: fresh.nickMode,
      ownerTheme: fresh.ownerTheme,
    });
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
    nextNicks: ProfileNicks,
    nextNickMode: NickDisplayMode,
    nextTheme: ProfileThemeId,
    nextLogin: string | null = login
  ) => {
    const { error, nowIso } = await saveProfileRow({
      author: currentAuthor,
      avatarUrl: nextAvatar,
      login: nextLogin,
      city: nextCity,
      gender: nextGender,
      birthDate: nextBirthDate,
      bios: nextBios,
      nicks: nextNicks,
      nickMode: nextNickMode,
      ownerTheme: nextTheme,
    });
    if (!error) {
      setLastSeenAt(nowIso);
      persistProfileCache({
        avatarUrl: nextAvatar,
        login: nextLogin,
        city: nextCity,
        gender: nextGender,
        birthDate: nextBirthDate,
        bios: nextBios,
        nicks: nextNicks,
        nickMode: nextNickMode,
        ownerTheme: nextTheme,
        lastSeenAt: nowIso,
      });
    }
    return { error };
  };

  const updateLogin = async (rawLogin: string | null): Promise<{ ok: boolean; error?: string }> => {
    if (!isOwner || savingLogin) return { ok: false };
    const clean = rawLogin && rawLogin.trim() ? rawLogin.trim() : null;

    if (clean) {
      if (clean.includes('@')) {
        return { ok: false, error: 'Логин не должен содержать символ @' };
      }
      if (!/^[a-zA-Z0-9._-]{3,20}$/.test(clean)) {
        return {
          ok: false,
          error: 'Логин: от 3 до 20 символов (латиница, цифры, точка, дефис или _)',
        };
      }
    }

    setSavingLogin(true);
    const { error } = await syncProfileRow(
      avatarUrl,
      city,
      gender,
      birthDate,
      bios,
      nicks,
      nickMode,
      ownerTheme,
      clean
    );
    setSavingLogin(false);

    if (error) {
      const msg = (error.message || '').toLowerCase();
      if (msg.includes('unique') || msg.includes('duplicate')) {
        return { ok: false, error: 'Этот логин уже занят' };
      }
      return { ok: false, error: 'Не удалось сохранить логин: ' + error.message };
    }

    setLogin(clean);
    return { ok: true };
  };

  const updateOwnerTheme = async (nextTheme: ProfileThemeId) => {
    setOwnerTheme(nextTheme);
    persistProfileCache({ ownerTheme: nextTheme });
    if (!isOwner) return true;
    const { error } = await syncProfileRow(
      avatarUrl,
      city,
      gender,
      birthDate,
      bios,
      nicks,
      nickMode,
      nextTheme
    );
    return !error;
  };

  const updateNick = async (theme: ProfileThemeId, rawText: string) => {
    if (!isOwner || savingNick) return false;
    const clean = rawText.trim().slice(0, 32);
    const nextNicks: ProfileNicks = { ...nicks };
    if (clean) nextNicks[theme] = clean;
    else delete nextNicks[theme];

    setSavingNick(true);
    const { error } = await syncProfileRow(
      avatarUrl,
      city,
      gender,
      birthDate,
      bios,
      nextNicks,
      nickMode,
      ownerTheme
    );
    setSavingNick(false);

    if (error) {
      alert('Не удалось сохранить ник: ' + error.message);
      return false;
    }
    setNicks(nextNicks);
    return true;
  };

  const updateNickMode = async (nextMode: NickDisplayMode) => {
    if (!isOwner || savingNickMode) return false;
    setSavingNickMode(true);
    const { error } = await syncProfileRow(
      avatarUrl,
      city,
      gender,
      birthDate,
      bios,
      nicks,
      nextMode,
      ownerTheme
    );
    setSavingNickMode(false);

    if (error) {
      alert('Не удалось сохранить настройку: ' + error.message);
      return false;
    }
    setNickMode(nextMode);
    return true;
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
      nicks,
      nickMode,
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
      nicks,
      nickMode,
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
      nicks,
      nickMode,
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
      nicks,
      nickMode,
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

  const setAsAvatar = async (
    photo: UserPhoto,
    silent = false,
    croppedFile?: File,
    cropMeta?: NormalizedCrop
  ) => {
    if (!isOwner || (settingAvatar && !silent)) return;

    const isAlready = isPhotoAvatarSource(avatarUrl, photo);
    if (isAlready && !croppedFile && !silent && !confirm('Удалить аватарку?')) return;

    setSettingAvatar(true);
    const prep = await prepareNextAvatarUrl({
      photo,
      currentAvatarUrl: avatarUrl,
      croppedFile,
      cropMeta,
    });

    if (!prep.ok) {
      setSettingAvatar(false);
      return;
    }

    const { error } = await syncProfileRow(
      prep.nextAvatarUrl,
      city,
      gender,
      birthDate,
      bios,
      nicks,
      nickMode,
      ownerTheme
    );
    setSettingAvatar(false);

    if (error) {
      alert('Не удалось обновить аватар: ' + error.message);
      if (prep.newlyUploadedPath) await deleteChatFiles([prep.newlyUploadedPath]);
    } else {
      setAvatarUrl(prep.nextAvatarUrl);
      onAvatarUpdated?.(prep.nextAvatarUrl);
      if (prep.oldCropPath && prep.oldCropPath !== prep.newlyUploadedPath) {
        await deleteChatFiles([prep.oldCropPath]);
      }
    }
  };

  const uploadPhotos = async (rawFiles: File[], onSuccess?: () => void) => {
    if (rawFiles.length === 0 || !isOwner) return;
    await uploadUserPhotoList({
      rawFiles,
      currentAuthor,
      existingPhotos: photos,
      onProgress: setUploadingPct,
      onPhotoInserted: (newPhoto) => {
        setPhotos((prev) => {
          const next = [newPhoto, ...prev];
          persistProfileCache({ photos: next });
          return next;
        });
        onSuccess?.();
      },
    });
  };

  const deletePhoto = async (photo: UserPhoto, silent = false) => {
    if (!isOwner || (deletingId && !silent)) return;
    if (!silent && !confirm('Удалить эту фотографию?')) return;

    setDeletingId(photo.id);
    const fadeDelay = silent ? Promise.resolve() : new Promise((r) => window.setTimeout(r, 240));
    const [{ error }] = await Promise.all([removeUserPhotoRow(photo), fadeDelay]);

    if (error) {
      alert('Ошибка удаления: ' + error.message);
    } else {
      setPhotos((prev) => {
        const next = prev.filter((p) => p.id !== photo.id);
        persistProfileCache({ photos: next });
        return next;
      });
      if (isPhotoAvatarSource(avatarUrl, photo)) {
        const oldCropPath = extractAvatarCropStoragePath(avatarUrl);
        await syncProfileRow(
          null,
          city,
          gender,
          birthDate,
          bios,
          nicks,
          nickMode,
          ownerTheme
        );
        setAvatarUrl(null);
        onAvatarUpdated?.(null);
        if (oldCropPath) await deleteChatFiles([oldCropPath]);
      }
    }
    setDeletingId(null);
  };

  const savePhotosOrder = async (orderedList: UserPhoto[]) => {
    if (!isOwner) return false;
    setSavingOrder(true);
    const optimistic = orderedList.map((item, index) => ({ ...item, sort_order: index }));
    setPhotos(optimistic);
    persistProfileCache({ photos: optimistic });

    const { error } = await updatePhotosSortOrder(orderedList);
    setSavingOrder(false);
    if (error) {
      alert('Не удалось сохранить порядок: ' + error.message);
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

    const { error: delErr } = await deletePhotoBatch(deletedPhotos);
    if (delErr) {
      setSavingOrder(false);
      alert('Ошибка удаления: ' + delErr.message);
      await loadPhotos();
      return false;
    }

    if (avatarUrl && deletedPhotos.some((p) => isPhotoAvatarSource(avatarUrl, p))) {
      const oldCropPath = extractAvatarCropStoragePath(avatarUrl);
      await syncProfileRow(
        null,
        city,
        gender,
        birthDate,
        bios,
        nicks,
        nickMode,
        ownerTheme
      );
      setAvatarUrl(null);
      onAvatarUpdated?.(null);
      if (oldCropPath) await deleteChatFiles([oldCropPath]);
    }

    const { updated, error: ordErr } = await updatePhotosSortOrder(nextPhotos);
    setPhotos(updated);
    persistProfileCache({ photos: updated });
    setSavingOrder(false);

    if (ordErr) {
      alert('Не удалось сохранить порядок: ' + ordErr.message);
      await loadPhotos();
      return false;
    }
    return true;
  };

  return {
    isOwner,
    photos,
    avatarUrl,
    login,
    city,
    gender,
    birthDate,
    lastSeenAt,
    bios,
    nicks,
    nickMode,
    savingLogin,
    savingCity,
    savingGender,
    savingBirthDate,
    savingBio,
    savingNick,
    savingNickMode,
    updateLogin,
    updateCity,
    updateGender,
    updateBirthDate,
    updateBio,
    updateNick,
    updateNickMode,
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
    commitDraftChanges,
  };
}
