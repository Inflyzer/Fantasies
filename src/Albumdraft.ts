import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { type UserPhoto } from './Types';
import { triggerPhotoDragHaptic } from './Gridrag';
import { useHistoryGuard } from './History';

interface UseAlbumDraftParams {
  isOwner: boolean;
  photos: UserPhoto[];
  onCommit: (nextPhotos: UserPhoto[], deletedPhotos: UserPhoto[]) => Promise<boolean>;
}

export function useAlbumDraft({ isOwner, photos, onCommit }: UseAlbumDraftParams) {
  const [editMode, setEditMode] = useState(false);
  const [history, setHistory] = useState<UserPhoto[][]>([]);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [applying, setApplying] = useState(false);
  const [promptOpen, setPromptOpen] = useState(false);

  const pendingActionRef = useRef<(() => void) | null>(null);
  const removeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (removeTimerRef.current !== null) window.clearTimeout(removeTimerRef.current);
    };
  }, []);

  const currentList = editMode && history.length > 0 ? history[history.length - 1] : photos;

  const hasChanges = useMemo(() => {
    if (!editMode || history.length <= 1) return false;
    const base = history[0];
    if (base.length !== currentList.length) return true;
    for (let i = 0; i < base.length; i++) {
      if (base[i].id !== currentList[i].id) return true;
    }
    return false;
  }, [editMode, history, currentList]);

  const canUndo = editMode && history.length > 1 && !applying && !pendingDeleteId;
  const canReset = editMode && hasChanges && !applying && !pendingDeleteId;

  const closeImmediately = useCallback(() => {
    if (removeTimerRef.current !== null) {
      window.clearTimeout(removeTimerRef.current);
      removeTimerRef.current = null;
    }
    setPendingDeleteId(null);
    setPromptOpen(false);
    setEditMode(false);
    setHistory([]);
    if (window.history.state?.__albumEdit) {
      window.history.back();
    }
  }, []);

  const enterEditMode = useCallback(() => {
    if (!isOwner || photos.length === 0 || editMode) return;
    triggerPhotoDragHaptic();
    setHistory([[...photos]]);
    setPendingDeleteId(null);
    setPromptOpen(false);
    setEditMode(true);
  }, [isOwner, photos, editMode]);

  const cancelEditMode = useCallback(() => {
    if (applying) return;
    pendingActionRef.current = null;
    closeImmediately();
  }, [applying, closeImmediately]);

  const resetDraft = useCallback(() => {
    if (!canReset) return;
    setHistory((prev) => (prev.length > 0 ? [[...prev[0]]] : []));
  }, [canReset]);

  const undoStep = useCallback(() => {
    if (!canUndo) return;
    setHistory((prev) => (prev.length > 1 ? prev.slice(0, -1) : prev));
  }, [canUndo]);

  const recordOrder = useCallback(
    (nextList: UserPhoto[]) => {
      if (!editMode) return;
      setHistory((prev) => {
        const base = prev.length > 0 ? prev : [[...photos]];
        const top = base[base.length - 1];
        const same =
          top.length === nextList.length && top.every((item, idx) => item.id === nextList[idx].id);
        if (same) return prev;
        return [...base, [...nextList]];
      });
    },
    [editMode, photos]
  );

  const removePhotoFromDraft = useCallback(
    (photo: UserPhoto) => {
      if (!editMode || applying || pendingDeleteId) return;
      setPendingDeleteId(photo.id);
      removeTimerRef.current = window.setTimeout(() => {
        removeTimerRef.current = null;
        setHistory((prev) => {
          const base = prev.length > 0 ? prev : [[...photos]];
          const top = base[base.length - 1];
          const next = top.filter((p) => p.id !== photo.id);
          return [...base, next];
        });
        setPendingDeleteId(null);
      }, 250);
    },
    [editMode, applying, pendingDeleteId, photos]
  );

  const applyDraft = useCallback(async () => {
    if (!editMode || applying || pendingDeleteId) return false;
    if (!hasChanges) {
      closeImmediately();
      return true;
    }

    const base = history[0] || photos;
    const keptIds = new Set(currentList.map((p) => p.id));
    const deletedPhotos = base.filter((p) => !keptIds.has(p.id));

    setApplying(true);
    const ok = await onCommit(currentList, deletedPhotos);
    setApplying(false);

    if (ok) {
      closeImmediately();
    }
    return ok;
  }, [editMode, applying, pendingDeleteId, hasChanges, history, photos, currentList, onCommit, closeImmediately]);

  useHistoryGuard(editMode, '__albumEdit', () => {
    if (applying) return false;
    if (!hasChanges) {
      setEditMode(false);
      setHistory([]);
      setPendingDeleteId(null);
      setPromptOpen(false);
      return true;
    }
    pendingActionRef.current = null;
    setPromptOpen(true);
    return false;
  });

  useEffect(() => {
    if (!editMode) return;
    const handleNavAttempt = (e: Event) => {
      const detail = (e as CustomEvent<{ proceed?: () => void }>).detail;
      if (!hasChanges) {
        if (removeTimerRef.current !== null) {
          window.clearTimeout(removeTimerRef.current);
          removeTimerRef.current = null;
        }
        setPendingDeleteId(null);
        setPromptOpen(false);
        setEditMode(false);
        setHistory([]);
        detail?.proceed?.();
        return;
      }
      e.preventDefault();
      pendingActionRef.current = detail?.proceed || null;
      setPromptOpen(true);
    };

    window.addEventListener('app:before-tab-change', handleNavAttempt);
    return () => window.removeEventListener('app:before-tab-change', handleNavAttempt);
  }, [editMode, hasChanges]);

  const handlePromptSave = async () => {
    const proceed = pendingActionRef.current;
    pendingActionRef.current = null;
    setPromptOpen(false);

    const base = history[0] || photos;
    const keptIds = new Set(currentList.map((p) => p.id));
    const deletedPhotos = base.filter((p) => !keptIds.has(p.id));

    setApplying(true);
    const ok = await onCommit(currentList, deletedPhotos);
    setApplying(false);

    if (!ok) return;

    if (proceed) {
      setEditMode(false);
      setHistory([]);
      setPendingDeleteId(null);
      proceed();
    } else {
      closeImmediately();
    }
  };

  const handlePromptDiscard = () => {
    const proceed = pendingActionRef.current;
    pendingActionRef.current = null;
    if (proceed) {
      setPromptOpen(false);
      setEditMode(false);
      setHistory([]);
      setPendingDeleteId(null);
      proceed();
    } else {
      closeImmediately();
    }
  };

  const handlePromptCancel = () => {
    pendingActionRef.current = null;
    setPromptOpen(false);
  };

  return {
    editMode,
    draftPhotos: currentList,
    hasChanges,
    canUndo,
    canReset,
    pendingDeleteId,
    applying,
    promptOpen,
    enterEditMode,
    cancelEditMode,
    resetDraft,
    undoStep,
    recordOrder,
    removePhotoFromDraft,
    applyDraft,
    handlePromptSave,
    handlePromptDiscard,
    handlePromptCancel,
  };
}
