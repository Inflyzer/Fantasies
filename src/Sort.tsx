import { useState, useEffect, useRef } from 'react';
import { type UserPhoto } from './ProfileHook';

export type SortMode = 'list' | 'delete' | 'quick-delete' | null;

export interface AlbumDraftPayload {
  ordered: UserPhoto[];
  nextAvatarUrl: string | null;
  deletedPhotos: UserPhoto[];
}

interface DraftSnapshot {
  photos: UserPhoto[];
  avatarUrl: string | null;
  deletedIds: string[];
}

export function useAlbumSort(
  profileAuthor: string,
  photos: UserPhoto[],
  avatarUrl: string | null,
  loading: boolean,
  onApplyDraft: (payload: AlbumDraftPayload) => Promise<boolean>
) {
  const sortActiveKey = `album_sort_active_${profileAuthor}`;
  const draftStorageKey = `album_sort_draft_${profileAuthor}`;

  const [sortMode, setSortMode] = useState<SortMode>(() => {
    try {
      const raw = sessionStorage.getItem(sortActiveKey);
      if (raw === 'list' || raw === 'delete' || raw === 'quick-delete') {
        return raw;
      }
      return null;
    } catch {
      return null;
    }
  });
  const [draftPhotos, setDraftPhotos] = useState<UserPhoto[]>([]);
  const [draftAvatarUrl, setDraftAvatarUrl] = useState<string | null>(avatarUrl);
  const [deletedIds, setDeletedIds] = useState<string[]>([]);
  const [historyStack, setHistoryStack] = useState<DraftSnapshot[]>([]);

  const reordering = sortMode !== null;
  const reorderingRef = useRef(reordering);
  reorderingRef.current = reordering;

  useEffect(() => {
    if (!reordering) {
      setDraftAvatarUrl(avatarUrl);
      setDeletedIds([]);
      setHistoryStack([]);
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
      setHistoryStack([]);
      return;
    }

    const validIds = new Set(photos.map((p) => p.id));

    if (draftPhotos.length > 0 || deletedIds.length > 0) {
      setDeletedIds((prev) => {
        const next = prev.filter((id) => validIds.has(id));
        return next.length === prev.length ? prev : next;
      });
      setDraftPhotos((prev) => {
        const next = prev.filter((p) => validIds.has(p.id));
        return next.length === prev.length ? prev : next;
      });
      setHistoryStack((prev) =>
        prev.map((snap) => ({
          ...snap,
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
          setDraftAvatarUrl(avatarUrl);
          return;
        }
      }
    } catch {}

    setDraftPhotos([...photos]);
    setDraftAvatarUrl(avatarUrl);
  }, [reordering, loading, photos, avatarUrl, draftPhotos.length, deletedIds.length, sortActiveKey, draftStorageKey]);

  const pushHistory = () => {
    const curPhotos = draftPhotos.length > 0 ? [...draftPhotos] : [...photos];
    setHistoryStack((prev) => [
      ...prev,
      {
        photos: curPhotos,
        avatarUrl: draftAvatarUrl,
        deletedIds: [...deletedIds],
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

  const toggleDraftAvatar = (photo: UserPhoto) => {
    pushHistory();
    setDraftAvatarUrl((prev) => (prev === photo.url ? null : photo.url));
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
    setDraftAvatarUrl((prev) => (prev === photo.url ? null : prev));
  };

  const toggleSelectForDelete = (photo: UserPhoto) => {
    pushHistory();
    setDeletedIds((prev) =>
      prev.includes(photo.id) ? prev.filter((id) => id !== photo.id) : [...prev, photo.id]
    );
  };

  const undoReordering = () => {
    if (historyStack.length === 0) return;
    const last = historyStack[historyStack.length - 1];
    setHistoryStack((prev) => prev.slice(0, -1));
    setDraftPhotos(last.photos);
    setDraftAvatarUrl(last.avatarUrl);
    setDeletedIds(last.deletedIds);
    try {
      sessionStorage.setItem(draftStorageKey, JSON.stringify(last.photos.map((p) => p.id)));
    } catch {}
  };

  const hasOrderChanged =
    reordering &&
    (deletedIds.length > 0 ||
      (sortMode === 'list' && draftAvatarUrl !== avatarUrl) ||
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
    const effectiveAvatar = sortMode === 'list' ? draftAvatarUrl : avatarUrl;
    const nextAvatarUrl =
      effectiveAvatar && deletedPhotos.some((p) => p.url === effectiveAvatar)
        ? null
        : effectiveAvatar;
    return { ordered, nextAvatarUrl, deletedPhotos };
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
      setHistoryStack([]);
      setDraftAvatarUrl(avatarUrl);
    };

    window.addEventListener('popstate', handlePop, true);
    return () => window.removeEventListener('popstate', handlePop, true);
  }, [reordering, avatarUrl, sortActiveKey, draftStorageKey]);

  const startReordering = (mode: 'list' | 'delete' | 'quick-delete') => {
    if (photos.length === 0) return;
    if (mode === 'list' && photos.length <= 1) return;

    const isSwitchingGridModes =
      (sortMode === 'delete' || sortMode === 'quick-delete') &&
      (mode === 'delete' || mode === 'quick-delete');

    try {
      sessionStorage.setItem(sortActiveKey, mode);
      if (!isSwitchingGridModes) {
        sessionStorage.removeItem(draftStorageKey);
      }
    } catch {}

    if (isSwitchingGridModes) {
      // Переключаем красный <-> жёлтый: сохраняем черновик, но при переходе в жёлтый снимаем красное выделение
      if (mode === 'quick-delete') {
        const curDraft = draftPhotos.length > 0 ? draftPhotos : photos;
        const draftIdSet = new Set(curDraft.map((p) => p.id));
        const hasRedSelection = deletedIds.some((id) => draftIdSet.has(id));
        if (hasRedSelection) {
          pushHistory();
          setDeletedIds((prev) => prev.filter((id) => !draftIdSet.has(id)));
        }
      }
      setSortMode(mode);
      return;
    }

    setDraftPhotos([...photos]);
    setDraftAvatarUrl(avatarUrl);
    setDeletedIds([]);
    setHistoryStack([]);
    setSortMode(mode);
  };

  const resetReordering = () => {
    try {
      sessionStorage.removeItem(draftStorageKey);
    } catch {}
    setDraftPhotos([...photos]);
    setDraftAvatarUrl(avatarUrl);
    setDeletedIds([]);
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
    setHistoryStack([]);
    setDraftAvatarUrl(avatarUrl);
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
    draftAvatarUrl,
    deletedIds,
    hasOrderChanged,
    canUndo,
    updateDraftPhotos,
    toggleDraftAvatar,
    markDraftDeleted,
    toggleSelectForDelete,
    undoReordering,
    startReordering,
    resetReordering,
    closeReordering,
    confirmReordering,
  };
}
