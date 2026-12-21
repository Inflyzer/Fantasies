import { useState, useEffect, useRef } from 'react';
import { type UserPhoto } from './ProfileHook';

export type SortMode = 'grid' | 'list' | null;

export interface AlbumChangesPayload {
  ordered: UserPhoto[];
  nextAvatarUrl: string | null;
  deletedPhotos: UserPhoto[];
}

export function useAlbumSort(
  profileAuthor: string,
  photos: UserPhoto[],
  avatarUrl: string | null,
  loading: boolean,
  onApplyChanges: (payload: AlbumChangesPayload) => Promise<boolean>
) {
  const sortActiveKey = `album_sort_active_${profileAuthor}`;
  const draftStorageKey = `album_sort_draft_${profileAuthor}`;

  const [sortMode, setSortMode] = useState<SortMode>(() => {
    try {
      const raw = sessionStorage.getItem(sortActiveKey);
      if (raw === 'list' || raw === 'grid') return raw;
      if (raw === '1') return 'list';
      return null;
    } catch {
      return null;
    }
  });
  const [draftPhotos, setDraftPhotos] = useState<UserPhoto[]>([]);
  const [draftAvatarUrl, setDraftAvatarUrl] = useState<string | null>(avatarUrl);
  const [deletedIds, setDeletedIds] = useState<string[]>([]);

  const reordering = sortMode !== null;
  const reorderingRef = useRef(reordering);
  reorderingRef.current = reordering;

  useEffect(() => {
    if (!reordering) {
      setDraftAvatarUrl(avatarUrl);
      setDeletedIds([]);
    }
  }, [reordering, avatarUrl]);

  useEffect(() => {
    if (!reordering || loading) return;

    if (photos.length === 0) {
      try {
        sessionStorage.removeItem(sortActiveKey);
        sessionStorage.removeItem(draftStorageKey);
      } catch {}
      setSortMode(null);
      setDraftPhotos([]);
      setDeletedIds([]);
      return;
    }

    if (draftPhotos.length > 0 || deletedIds.length > 0) return;

    try {
      const raw = sessionStorage.getItem(draftStorageKey);
      if (raw) {
        const savedIds: string[] = JSON.parse(raw);
        const map = new Map(photos.map((p) => [p.id, p]));
        const restored: UserPhoto[] = [];
        for (const id of savedIds) {
          const item = map.get(id);
          if (item) {
            restored.push(item);
            map.delete(id);
          }
        }
        map.forEach((item) => restored.push(item));
        if (restored.length > 0) {
          setDraftPhotos(restored);
          setDraftAvatarUrl(avatarUrl);
          return;
        }
      }
    } catch {}

    setDraftPhotos([...photos]);
    setDraftAvatarUrl(avatarUrl);
  }, [reordering, loading, photos, avatarUrl, draftPhotos.length, deletedIds.length, sortActiveKey, draftStorageKey]);

  const updateDraftPhotos = (next: UserPhoto[]) => {
    setDraftPhotos(next);
    try {
      sessionStorage.setItem(draftStorageKey, JSON.stringify(next.map((p) => p.id)));
    } catch {}
  };

  const toggleDraftAvatar = (photo: UserPhoto) => {
    setDraftAvatarUrl((prev) => (prev === photo.url ? null : photo.url));
  };

  const markDraftDeleted = (photo: UserPhoto) => {
    const base = draftPhotos.length > 0 ? draftPhotos : photos;
    const next = base.filter((p) => p.id !== photo.id);
    updateDraftPhotos(next);
    setDeletedIds((prev) => (prev.includes(photo.id) ? prev : [...prev, photo.id]));
    setDraftAvatarUrl((prev) => (prev === photo.url ? null : prev));
  };

  const hasOrderChanged =
    reordering &&
    (deletedIds.length > 0 ||
      draftAvatarUrl !== avatarUrl ||
      (draftPhotos.length > 0 &&
        (draftPhotos.length !== photos.length ||
          draftPhotos.some((p, i) => p.id !== photos[i]?.id))));

  const hasOrderChangedRef = useRef(hasOrderChanged);
  hasOrderChangedRef.current = hasOrderChanged;

  const getPayload = (): AlbumChangesPayload => {
    const ordered = draftPhotos.length > 0 || deletedIds.length > 0 ? draftPhotos : photos;
    const delSet = new Set(deletedIds);
    const deletedPhotos = photos.filter((p) => delSet.has(p.id));
    return { ordered, nextAvatarUrl: draftAvatarUrl, deletedPhotos };
  };

  const getPayloadRef = useRef(getPayload);
  getPayloadRef.current = getPayload;

  const onApplyRef = useRef(onApplyChanges);
  onApplyRef.current = onApplyChanges;

  useEffect(() => {
    if (!reordering) return;

    if (!window.history.state?.__albumSort) {
      window.history.pushState({ __inApp: true, __albumSort: true }, '', window.location.href);
    }

    const handlePop = async (e: PopStateEvent) => {
      if (!reorderingRef.current) return;
      e.stopImmediatePropagation();
      if (hasOrderChangedRef.current) {
        if (confirm('Сохранить изменения?')) {
          const ok = await onApplyRef.current(getPayloadRef.current());
          if (!ok) {
            window.history.pushState({ __inApp: true, __albumSort: true }, '', window.location.href);
            return;
          }
        }
      }
      try {
        sessionStorage.removeItem(sortActiveKey);
        sessionStorage.removeItem(draftStorageKey);
      } catch {}
      setSortMode(null);
      setDraftPhotos([]);
      setDeletedIds([]);
      setDraftAvatarUrl(avatarUrl);
    };

    window.addEventListener('popstate', handlePop, true);
    return () => window.removeEventListener('popstate', handlePop, true);
  }, [reordering, avatarUrl, sortActiveKey, draftStorageKey]);

  const startReordering = (mode: 'grid' | 'list' = 'list') => {
    if (photos.length === 0 || reordering) return;
    if (mode === 'list' && photos.length <= 1) return;
    try {
      sessionStorage.setItem(sortActiveKey, mode);
      sessionStorage.removeItem(draftStorageKey);
    } catch {}
    setDraftPhotos([...photos]);
    setDraftAvatarUrl(avatarUrl);
    setDeletedIds([]);
    setSortMode(mode);
  };

  const resetReordering = () => {
    try {
      sessionStorage.removeItem(draftStorageKey);
    } catch {}
    setDraftPhotos([...photos]);
    setDraftAvatarUrl(avatarUrl);
    setDeletedIds([]);
  };

  const closeReordering = () => {
    try {
      sessionStorage.removeItem(sortActiveKey);
      sessionStorage.removeItem(draftStorageKey);
    } catch {}
    setSortMode(null);
    setDraftPhotos([]);
    setDeletedIds([]);
    setDraftAvatarUrl(avatarUrl);
    if (window.history.state?.__albumSort) {
      window.history.back();
    }
  };

  const confirmReordering = async () => {
    const ok = await onApplyChanges(getPayload());
    if (ok) closeReordering();
  };

  return {
    sortMode,
    reordering,
    draftPhotos,
    draftAvatarUrl,
    deletedIds,
    hasOrderChanged,
    updateDraftPhotos,
    toggleDraftAvatar,
    markDraftDeleted,
    startReordering,
    resetReordering,
    closeReordering,
    confirmReordering,
  };
}
