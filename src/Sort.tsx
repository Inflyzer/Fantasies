import { useState, useEffect, useRef } from 'react';
import { type UserPhoto } from './ProfileHook';

export type SortMode = 'grid' | 'list' | null;

export function useAlbumSort(
  profileAuthor: string,
  photos: UserPhoto[],
  loading: boolean,
  onSaveOrder: (ordered: UserPhoto[]) => Promise<boolean>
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

  const reordering = sortMode !== null;
  const reorderingRef = useRef(reordering);
  reorderingRef.current = reordering;

  useEffect(() => {
    if (!reordering || loading) return;

    if (photos.length === 0) {
      try {
        sessionStorage.removeItem(sortActiveKey);
        sessionStorage.removeItem(draftStorageKey);
      } catch {}
      setSortMode(null);
      setDraftPhotos([]);
      return;
    }

    const photoMap = new Map(photos.map((p) => [p.id, p]));

    if (draftPhotos.length > 0) {
      const filtered = draftPhotos.filter((p) => photoMap.has(p.id));
      const existingIds = new Set(filtered.map((p) => p.id));
      const added = photos.filter((p) => !existingIds.has(p.id));
      if (filtered.length !== draftPhotos.length || added.length > 0) {
        const synced = [...added, ...filtered];
        setDraftPhotos(synced);
        try {
          sessionStorage.setItem(draftStorageKey, JSON.stringify(synced.map((p) => p.id)));
        } catch {}
      }
      return;
    }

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
  }, [reordering, loading, photos, draftPhotos, sortActiveKey, draftStorageKey]);

  const updateDraftPhotos = (next: UserPhoto[]) => {
    setDraftPhotos(next);
    try {
      sessionStorage.setItem(draftStorageKey, JSON.stringify(next.map((p) => p.id)));
    } catch {}
  };

  const hasOrderChanged =
    reordering &&
    draftPhotos.length > 0 &&
    (draftPhotos.length !== photos.length ||
      draftPhotos.some((p, i) => p.id !== photos[i]?.id));

  const hasOrderChangedRef = useRef(hasOrderChanged);
  hasOrderChangedRef.current = hasOrderChanged;

  const draftPhotosRef = useRef(draftPhotos);
  draftPhotosRef.current = draftPhotos;

  const onSaveOrderRef = useRef(onSaveOrder);
  onSaveOrderRef.current = onSaveOrder;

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
          const ok = await onSaveOrderRef.current(draftPhotosRef.current);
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
    setSortMode(mode);
  };

  const resetReordering = () => {
    try {
      sessionStorage.removeItem(draftStorageKey);
    } catch {}
    setDraftPhotos([...photos]);
  };

  const closeReordering = () => {
    try {
      sessionStorage.removeItem(sortActiveKey);
      sessionStorage.removeItem(draftStorageKey);
    } catch {}
    setSortMode(null);
    setDraftPhotos([]);
    if (window.history.state?.__albumSort) {
      window.history.back();
    }
  };

  const confirmReordering = async () => {
    const ok = await onSaveOrder(draftPhotos);
    if (ok) closeReordering();
  };

  return {
    sortMode,
    reordering,
    draftPhotos,
    hasOrderChanged,
    updateDraftPhotos,
    startReordering,
    resetReordering,
    closeReordering,
    confirmReordering,
  };
}
