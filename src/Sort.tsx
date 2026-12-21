import { useState, useEffect, useRef } from 'react';
import { type UserPhoto } from './ProfileHook';

export type SortMode = 'edit' | 'list' | null;

export interface AlbumDraftPayload {
  ordered: UserPhoto[];
  deletedPhotos: UserPhoto[];
}

interface DraftSnapshot {
  photos: UserPhoto[];
  deletedIds: string[];
  selectedIds: string[];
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
      if (raw === 'edit' || raw === 'list') return raw;
      return null;
    } catch {
      return null;
    }
  });
  const [draftPhotos, setDraftPhotos] = useState<UserPhoto[]>([]);
  const [deletedIds, setDeletedIds] = useState<string[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [historyStack, setHistoryStack] = useState<DraftSnapshot[]>([]);

  const reordering = sortMode !== null;
  const reorderingRef = useRef(reordering);
  reorderingRef.current = reordering;

  useEffect(() => {
    if (!reordering) {
      setDeletedIds([]);
      setSelectedIds([]);
      setHistoryStack([]);
    }
  }, [reordering]);

  // Синхронизируем черновик, если фото удалили напрямую кнопкой на плитке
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
      setSelectedIds([]);
      setHistoryStack([]);
      return;
    }

    const validIds = new Set(photos.map((p) => p.id));

    if (draftPhotos.length > 0 || deletedIds.length > 0) {
      setDeletedIds((prev) => {
        const next = prev.filter((id) => validIds.has(id));
        return next.length === prev.length ? prev : next;
      });
      setSelectedIds((prev) => {
        const next = prev.filter((id) => validIds.has(id));
        return next.length === prev.length ? prev : next;
      });
      setDraftPhotos((prev) => {
        const next = prev.filter((p) => validIds.has(p.id));
        return next.length === prev.length ? prev : next;
      });
      setHistoryStack((prev) =>
        prev.map((snap) => ({
          photos: snap.photos.filter((p) => validIds.has(p.id)),
          deletedIds: snap.deletedIds.filter((id) => validIds.has(id)),
          selectedIds: snap.selectedIds.filter((id) => validIds.has(id)),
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
  }, [reordering, loading, photos, draftPhotos.length, deletedIds.length, sortActiveKey, draftStorageKey]);

  const pushHistory = () => {
    const curPhotos = draftPhotos.length > 0 ? [...draftPhotos] : [...photos];
    setHistoryStack((prev) => [
      ...prev,
      {
        photos: curPhotos,
        deletedIds: [...deletedIds],
        selectedIds: [...selectedIds],
      },
    ]);
  };

  const updateDraftPhotos = (next: UserPhoto[]) => {
    pushHistory();
    setDraftPhotos(next);
    try {
      sessionStorage.setItem(draftStorageKey, JSON.stringify(next.map((p) => p.id)));
    } catch {}
  };

  const markDraftDeleted = (photo: UserPhoto) => {
    pushHistory();
    const base = draftPhotos.length > 0 ? draftPhotos : photos;
    const next = base.filter((p) => p.id !== photo.id);
    setDraftPhotos(next);
    try {
      sessionStorage.setItem(draftStorageKey, JSON.stringify(next.map((p) => p.id)));
    } catch {}
    setDeletedIds((prev) => (prev.includes(photo.id) ? prev : [...prev, photo.id]));
    setSelectedIds((prev) => prev.filter((id) => id !== photo.id));
  };

  const toggleSelectPhoto = (photo: UserPhoto) => {
    pushHistory();
    setSelectedIds((prev) =>
      prev.includes(photo.id) ? prev.filter((id) => id !== photo.id) : [...prev, photo.id]
    );
  };

  const deleteSelectedInDraft = () => {
    if (selectedIds.length === 0) return;
    pushHistory();
    const selSet = new Set(selectedIds);
    const base = draftPhotos.length > 0 ? draftPhotos : photos;
    const next = base.filter((p) => !selSet.has(p.id));
    setDraftPhotos(next);
    try {
      sessionStorage.setItem(draftStorageKey, JSON.stringify(next.map((p) => p.id)));
    } catch {}
    setDeletedIds((prev) => Array.from(new Set([...prev, ...selectedIds])));
    setSelectedIds([]);
  };

  const undoReordering = () => {
    if (historyStack.length === 0) return;
    const last = historyStack[historyStack.length - 1];
    setHistoryStack((prev) => prev.slice(0, -1));
    setDraftPhotos(last.photos);
    setDeletedIds(last.deletedIds);
    setSelectedIds(last.selectedIds);
    try {
      sessionStorage.setItem(draftStorageKey, JSON.stringify(last.photos.map((p) => p.id)));
    } catch {}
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
    const delSet = new Set(deletedIds);
    const deletedPhotos = photos.filter((p) => delSet.has(p.id));
    const base = draftPhotos.length > 0 || deletedIds.length > 0 ? draftPhotos : photos;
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
      try {
        sessionStorage.removeItem(sortActiveKey);
        sessionStorage.removeItem(draftStorageKey);
      } catch {}
      setSortMode(null);
      setDraftPhotos([]);
      setDeletedIds([]);
      setSelectedIds([]);
      setHistoryStack([]);
    };

    window.addEventListener('popstate', handlePop, true);
    return () => window.removeEventListener('popstate', handlePop, true);
  }, [reordering, sortActiveKey, draftStorageKey]);

  const startEditing = () => {
    if (photos.length === 0) return;
    try {
      sessionStorage.setItem(sortActiveKey, 'edit');
      sessionStorage.removeItem(draftStorageKey);
    } catch {}
    setDraftPhotos([...photos]);
    setDeletedIds([]);
    setSelectedIds([]);
    setHistoryStack([]);
    setSortMode('edit');
  };

  const switchSortView = (nextMode: 'edit' | 'list') => {
    if (!reordering) return;
    if (nextMode === 'list') {
      const base = draftPhotos.length > 0 ? draftPhotos : photos;
      if (base.length <= 1) return;
      // При переходе в список снимаем выделение в сетке
      if (selectedIds.length > 0) {
        pushHistory();
        setSelectedIds([]);
      }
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
    setSelectedIds([]);
    setHistoryStack([]);
  };

  const closeReordering = () => {
    try {
      sessionStorage.removeItem(sortActiveKey);
      sessionStorage.removeItem(draftStorageKey);
    } catch {}
    setSortMode(null);
    setDraftPhotos([]);
    setDeletedIds([]);
    setSelectedIds([]);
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
    selectedIds,
    hasOrderChanged,
    canUndo,
    updateDraftPhotos,
    markDraftDeleted,
    toggleSelectPhoto,
    deleteSelectedInDraft,
    undoReordering,
    startEditing,
    switchSortView,
    resetReordering,
    closeReordering,
    confirmReordering,
  };
}
