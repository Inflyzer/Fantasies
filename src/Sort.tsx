import { useState, useEffect, useRef } from 'react';
import { type UserPhoto } from './ProfileHook';

export type SortMode = 'grid' | 'list' | null;

export interface AlbumDraftPayload {
  ordered: UserPhoto[];
  deletedPhotos: UserPhoto[];
}

export function useAlbumSort(
  profileAuthor: string,
  photos: UserPhoto[],
  loading: boolean,
  onApplyDraft: (payload: AlbumDraftPayload) => Promise<boolean>
) {
  const sortActiveKey = `album_sort_active_${profileAuthor}`;
  const draftStorageKey = `album_sort_draft_${profileAuthor}`;

  const [sortMode, setSortMode] = useState<SortMode>(() => {
    try {
      const raw = sessionStorage.getItem(sortActiveKey);
      if (raw === 'list' || raw === 'grid') return raw;
      return null;
    } catch {
      return null;
    }
  });
  const [draftPhotos, setDraftPhotos] = useState<UserPhoto[]>([]);
  const [deletedIds, setDeletedIds] = useState<string[]>([]);

  const reordering = sortMode !== null;
  const reorderingRef = useRef(reordering);
  reorderingRef.current = reordering;

  useEffect(() => {
    if (!reordering) {
      setDeletedIds([]);
    }
  }, [reordering]);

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

    const photoMap = new Map(photos.map((p) => [p.id, p]));

    try {
      const raw = sessionStorage.getItem(draftStorageKey);
      if (raw) {
        const savedIds: string[] = JSON.parse(raw);
        const restored: UserPhoto[] = [];
        for (const id of savedIds) {
          const item = photoMap.get(id);
          if (item) {
            restored.push(item);
            photoMap.delete(id);
          }
        }
        photoMap.forEach((item) => restored.push(item));
        if (restored.length > 0) {
          setDraftPhotos(restored);
          return;
        }
      }
    } catch {}

    setDraftPhotos([...photos]);
  }, [reordering, loading, photos, draftPhotos.length, deletedIds.length, sortActiveKey, draftStorageKey]);

  const updateDraftPhotos = (next: UserPhoto[]) => {
    setDraftPhotos(next);
    try {
      sessionStorage.setItem(draftStorageKey, JSON.stringify(next.map((p) => p.id)));
    } catch {}
  };

  const markDraftDeleted = (photo: UserPhoto) => {
    const base = draftPhotos.length > 0 ? draftPhotos : photos;
    const next = base.filter((p) => p.id !== photo.id);
    updateDraftPhotos(next);
    setDeletedIds((prev) => (prev.includes(photo.id) ? prev : [...prev, photo.id]));
  };

  const hasOrderChanged =
    reordering &&
    (deletedIds.length > 0 ||
      (draftPhotos.length > 0 &&
        (draftPhotos.length !== photos.length ||
          draftPhotos.some((p, i) => p.id !== photos[i]?.id))));

  const hasOrderChangedRef = useRef(hasOrderChanged);
  hasOrderChangedRef.current = hasOrderChanged;

  const getPayload = (): AlbumDraftPayload => {
    const ordered = draftPhotos.length > 0 || deletedIds.length > 0 ? draftPhotos : photos;
    const delSet = new Set(deletedIds);
    const deletedPhotos = photos.filter((p) => delSet.has(p.id));
    return { ordered, deletedPhotos };
  };

  const getPayloadRef = useRef(getPayload);
  getPayloadRef.current = getPayload;

  const onApplyRef = useRef(onApplyDraft);
  onApplyRef.current = onApplyDraft;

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
    };

    window.addEventListener('popstate', handlePop, true);
    return () => window.removeEventListener('popstate', handlePop, true);
  }, [reordering, sortActiveKey, draftStorageKey]);

  const startReordering = (mode: 'grid' | 'list') => {
    if (photos.length === 0) return;
    if (mode === 'list' && photos.length <= 1) return;
    try {
      sessionStorage.setItem(sortActiveKey, mode);
      sessionStorage.removeItem(draftStorageKey);
    } catch {}
    setDraftPhotos([...photos]);
    setDeletedIds([]);
    setSortMode(mode);
  };

  const resetReordering = () => {
    try {
      sessionStorage.removeItem(draftStorageKey);
    } catch {}
    setDraftPhotos([...photos]);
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
    if (window.history.state?.__albumSort) {
      window.history.back();
    }
  };

  const confirmReordering = async () => {
    const ok = await onApplyDraft(getPayload());
    if (ok) closeReordering();
  };

  return {
    sortMode,
    reordering,
    draftPhotos,
    hasOrderChanged,
    updateDraftPhotos,
    markDraftDeleted,
    startReordering,
    resetReordering,
    closeReordering,
    confirmReordering,
  };
}
