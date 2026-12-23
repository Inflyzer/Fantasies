import { useState, useEffect, useRef } from 'react';
import { type UserPhoto } from './ProfileHook';
import { savePhotoFlight } from './Flight';

export type SortMode = 'edit' | 'list' | null;

export interface AlbumDraftPayload {
  ordered: UserPhoto[];
  deletedPhotos: UserPhoto[];
}

interface DraftSnapshot {
  photos: UserPhoto[];
  deletedIds: string[];
}

export function useAlbumSort(
  profileAuthor: string,
  photos: UserPhoto[],
  loading: boolean,
  onApplyDraft: (payload: AlbumDraftPayload) => Promise<boolean>,
  onBeforeExitSort?: () => void
) {
  const sortActiveKey = `album_sort_active_${profileAuthor}`;
  const draftStorageKey = `album_sort_draft_${profileAuthor}`;

  const [sortMode, setSortMode] = useState<SortMode>(() => {
    try {
      const raw = sessionStorage.getItem(sortActiveKey);
      if (raw === 'edit' || raw === 'list') return raw;
      return null;
    } catch {
      return null;
    }
  });
  const [draftPhotos, setDraftPhotos] = useState<UserPhoto[]>([]);
  const [deletedIds, setDeletedIds] = useState<string[]>([]);
  const [historyStack, setHistoryStack] = useState<DraftSnapshot[]>([]);

  const reordering = sortMode !== null;
  const reorderingRef = useRef(reordering);
  reorderingRef.current = reordering;

  const draftRef = useRef(draftPhotos);
  draftRef.current = draftPhotos;
  const deletedRef = useRef(deletedIds);
  deletedRef.current = deletedIds;

  const onBeforeExitRef = useRef(onBeforeExitSort);
  onBeforeExitRef.current = onBeforeExitSort;

  useEffect(() => {
    if (!reordering) {
      setDeletedIds([]);
      setHistoryStack([]);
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
      setHistoryStack([]);
      return;
    }

    const validIds = new Set(photos.map((p) => p.id));
    const curDraft = draftRef.current;
    const curDeleted = deletedRef.current;

    if (curDraft.length > 0 || curDeleted.length > 0) {
      const delSet = new Set(curDeleted);
      const knownIds = new Set([...curDraft.map((p) => p.id), ...curDeleted]);
      const newlyAdded = photos.filter((p) => !knownIds.has(p.id));

      setDeletedIds((prev) => {
        const next = prev.filter((id) => validIds.has(id));
        return next.length === prev.length ? prev : next;
      });
      setDraftPhotos((prev) => {
        const filtered = prev.filter((p) => validIds.has(p.id) && !delSet.has(p.id));
        if (newlyAdded.length === 0 && filtered.length === prev.length) return prev;
        return [...newlyAdded, ...filtered];
      });
      setHistoryStack((prev) =>
        prev.map((snap) => ({
          photos: snap.photos.filter((p) => validIds.has(p.id)),
          deletedIds: snap.deletedIds.filter((id) => validIds.has(id)),
        }))
      );
      return;
    }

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
  }, [reordering, loading, photos, sortActiveKey, draftStorageKey]);

  const recordStep = (basePhotos?: UserPhoto[]) => {
    const snapPhotos = basePhotos
      ? [...basePhotos]
      : draftRef.current.length > 0
      ? [...draftRef.current]
      : [...photos];
    const snapDeleted = [...deletedRef.current];
    setHistoryStack((prev) => [...prev, { photos: snapPhotos, deletedIds: snapDeleted }]);
  };

  const updateDraftPhotos = (next: UserPhoto[], skipHistory = false) => {
    if (!skipHistory) recordStep();
    setDraftPhotos(next);
    try {
      sessionStorage.setItem(draftStorageKey, JSON.stringify(next.map((p) => p.id)));
    } catch {}
  };

  const markDraftDeleted = (photo: UserPhoto) => {
    recordStep();
    const base = draftRef.current.length > 0 ? draftRef.current : photos;
    const next = base.filter((p) => p.id !== photo.id);
    setDraftPhotos(next);
    try {
      sessionStorage.setItem(draftStorageKey, JSON.stringify(next.map((p) => p.id)));
    } catch {}
    setDeletedIds((prev) => (prev.includes(photo.id) ? prev : [...prev, photo.id]));
  };

  const undoReordering = () => {
    setHistoryStack((prev) => {
      if (prev.length === 0) return prev;
      const last = prev[prev.length - 1];
      setDraftPhotos(last.photos);
      setDeletedIds(last.deletedIds);
      try {
        sessionStorage.setItem(draftStorageKey, JSON.stringify(last.photos.map((p) => p.id)));
      } catch {}
      return prev.slice(0, -1);
    });
  };

  const hasOrderChanged =
    reordering &&
    (deletedIds.length > 0 ||
      (draftPhotos.length > 0 &&
        (draftPhotos.length !== photos.length ||
          draftPhotos.some((p, i) => p.id !== photos[i]?.id))));

  const canUndo = reordering && historyStack.length > 0;

  const hasOrderChangedRef = useRef(hasOrderChanged);
  hasOrderChangedRef.current = hasOrderChanged;

  const getPayload = (): AlbumDraftPayload => {
    const delSet = new Set(deletedRef.current);
    const deletedPhotos = photos.filter((p) => delSet.has(p.id));
    const base =
      draftRef.current.length > 0 || deletedRef.current.length > 0 ? draftRef.current : photos;
    const ordered = base.filter((p) => !delSet.has(p.id));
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
      onBeforeExitRef.current?.();
      try {
        sessionStorage.removeItem(sortActiveKey);
        sessionStorage.removeItem(draftStorageKey);
      } catch {}
      setSortMode(null);
      setDraftPhotos([]);
      setDeletedIds([]);
      setHistoryStack([]);
    };

    window.addEventListener('popstate', handlePop, true);
    return () => window.removeEventListener('popstate', handlePop, true);
  }, [reordering, sortActiveKey, draftStorageKey]);

  const startEditing = (initialMode: 'edit' | 'list' = 'edit') => {
    if (photos.length === 0) return;
    if (initialMode === 'list' && photos.length <= 1) return;
    try {
      sessionStorage.setItem(sortActiveKey, initialMode);
      sessionStorage.removeItem(draftStorageKey);
    } catch {}
    setDraftPhotos([...photos]);
    setDeletedIds([]);
    setHistoryStack([]);
    setSortMode(initialMode);
  };

  const switchSortView = (nextMode: 'edit' | 'list') => {
    if (!reordering) return;
    if (nextMode === 'list') {
      const base = draftRef.current.length > 0 ? draftRef.current : photos;
      if (base.length <= 1) return;
      const first = base[0];
      if (first) savePhotoFlight(first.id, first.url);
    } else {
      const base = draftRef.current.length > 0 ? draftRef.current : photos;
      const first = base[0];
      if (first) savePhotoFlight(first.id, first.url);
    }
    try {
      sessionStorage.setItem(sortActiveKey, nextMode);
    } catch {}
    setSortMode(nextMode);
  };

  const resetReordering = () => {
    try {
      sessionStorage.removeItem(draftStorageKey);
    } catch {}
    setDraftPhotos([...photos]);
    setDeletedIds([]);
    setHistoryStack([]);
  };

  const closeReordering = () => {
    onBeforeExitRef.current?.();
    try {
      sessionStorage.removeItem(sortActiveKey);
      sessionStorage.removeItem(draftStorageKey);
    } catch {}
    setSortMode(null);
    setDraftPhotos([]);
    setDeletedIds([]);
    setHistoryStack([]);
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
    deletedIds,
    hasOrderChanged,
    canUndo,
    recordStep,
    updateDraftPhotos,
    markDraftDeleted,
    undoReordering,
    startEditing,
    switchSortView,
    resetReordering,
    closeReordering,
    confirmReordering,
  };
}
