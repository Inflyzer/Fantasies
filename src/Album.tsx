import React, { useState, useEffect, useRef } from 'react';
import { type UserPhoto } from './ProfileHook';
import AlbumGrid from './AlbumGrid';
import AlbumBar from './AlbumBar';

interface Props {
  isOwner: boolean;
  profileAuthor: string;
  photos: UserPhoto[];
  avatarUrl: string | null;
  viewMode: 'grid' | 'carousel';
  currentIndex: number;
  cameFromGrid: boolean;
  loading: boolean;
  uploadingPct: number | null;
  deletingId: string | null;
  savingOrder: boolean;
  settingAvatar: boolean;
  onSetAvatar: (photo: UserPhoto) => void;
  onUpload: (files: File[], onSuccess?: () => void) => void;
  onDelete: (photo: UserPhoto) => void;
  onSaveOrder: (ordered: UserPhoto[]) => Promise<boolean>;
  onStateChange: (mode: 'grid' | 'carousel' | null, idx: number, fromGrid: boolean) => void;
}

export default function Album({
  isOwner,
  profileAuthor,
  photos,
  avatarUrl,
  viewMode,
  currentIndex,
  cameFromGrid,
  loading,
  uploadingPct,
  deletingId,
  savingOrder,
  settingAvatar,
  onSetAvatar,
  onUpload,
  onDelete,
  onSaveOrder,
  onStateChange,
}: Props) {
  const sortActiveKey = `album_sort_active_${profileAuthor}`;
  const draftStorageKey = `album_sort_draft_${profileAuthor}`;

  const [toolsActive, setToolsActive] = useState(false);
  const [reordering, setReordering] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem(sortActiveKey) === '1';
    } catch {
      return false;
    }
  });
  const [draftPhotos, setDraftPhotos] = useState<UserPhoto[]>([]);

  const touchStartX = useRef<number | null>(null);
  const reorderingRef = useRef(reordering);
  reorderingRef.current = reordering;

  // После загрузки фоток восстанавливаем черновик порядка, если открыта сортировка
  useEffect(() => {
    if (!reordering || loading) return;

    if (photos.length <= 1) {
      try {
        sessionStorage.removeItem(sortActiveKey);
        sessionStorage.removeItem(draftStorageKey);
      } catch {}
      setReordering(false);
      setDraftPhotos([]);
      return;
    }

    if (draftPhotos.length > 0) return;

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
          return;
        }
      }
    } catch {}

    setDraftPhotos([...photos]);
  }, [reordering, loading, photos, draftPhotos.length, sortActiveKey, draftStorageKey]);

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
      window.history.pushState(
        { __inApp: true, __albumSort: true },
        '',
        window.location.href
      );
    }

    const handlePop = async (e: PopStateEvent) => {
      if (!reorderingRef.current) return;
      e.stopImmediatePropagation();
      if (hasOrderChangedRef.current) {
        if (confirm('Сохранить изменения?')) {
          const ok = await onSaveOrderRef.current(draftPhotosRef.current);
          if (!ok) {
            window.history.pushState(
              { __inApp: true, __albumSort: true },
              '',
              window.location.href
            );
            return;
          }
        }
      }
      try {
        sessionStorage.removeItem(sortActiveKey);
        sessionStorage.removeItem(draftStorageKey);
      } catch {}
      setReordering(false);
      setDraftPhotos([]);
    };

    window.addEventListener('popstate', handlePop, true);
    return () => window.removeEventListener('popstate', handlePop, true);
  }, [reordering, sortActiveKey, draftStorageKey]);

  useEffect(() => {
    if (loading) return;
    if (photos.length === 0 && currentIndex !== 0) {
      onStateChange(viewMode, 0, cameFromGrid);
    } else if (photos.length > 0 && currentIndex >= photos.length) {
      onStateChange(viewMode, photos.length - 1, cameFromGrid);
    }
  }, [loading, photos.length, currentIndex, viewMode, cameFromGrid, onStateChange]);

  const startReordering = () => {
    if (photos.length <= 1 || reordering) return;
    try {
      sessionStorage.setItem(sortActiveKey, '1');
      sessionStorage.removeItem(draftStorageKey);
    } catch {}
    setToolsActive(false);
    setDraftPhotos([...photos]);
    setReordering(true);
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
    setReordering(false);
    setDraftPhotos([]);
    if (window.history.state?.__albumSort) {
      window.history.back();
    }
  };

  const confirmReordering = async () => {
    const ok = await onSaveOrder(draftPhotos);
    if (ok) {
      closeReordering();
    }
  };

  const goPrev = () => {
    if (photos.length <= 1) return;
    const nextIdx = currentIndex === 0 ? photos.length - 1 : currentIndex - 1;
    onStateChange('carousel', nextIdx, cameFromGrid);
  };

  const goNext = () => {
    if (photos.length <= 1) return;
    const nextIdx = currentIndex === photos.length - 1 ? 0 : currentIndex + 1;
    onStateChange('carousel', nextIdx, cameFromGrid);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const diff = touchStartX.current - e.changedTouches[0].clientX;
    touchStartX.current = null;
    if (Math.abs(diff) > 40) {
      if (diff > 0) goNext();
      else goPrev();
    }
  };

  const activePhoto = photos[currentIndex] || null;
  const isActiveAvatar = activePhoto ? avatarUrl === activePhoto.url : false;

  return (
    <div className="album-overlay">
      <div className="album-inner">
        {!reordering && (
          <div className="album-top-bar">
            <div className="breadcrumbs" style={{ flex: 1 }}>
              {photos.length === 0
                ? isOwner
                  ? 'Мои фото'
                  : 'Фото'
                : viewMode === 'carousel'
                ? `${currentIndex + 1} / ${photos.length}`
                : `${photos.length}`}
            </div>
          </div>
        )}

        {loading ? (
          <div className="album-empty-box">
            <p className="empty-text">Загружаем...</p>
          </div>
        ) : photos.length === 0 ? (
          <div className="album-empty-box">
            <p className="empty-text">
              {isOwner ? 'Нажми +, чтобы добавить фото' : 'Фотографий пока нет'}
            </p>
          </div>
        ) : !reordering && viewMode === 'carousel' && activePhoto ? (
          <div
            className="album-carousel-stage"
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
          >
            <img src={activePhoto.url} alt="" className="album-carousel-img" />
          </div>
        ) : (
          <AlbumGrid
            isOwner={isOwner}
            profileAuthor={profileAuthor}
            photos={photos}
            avatarUrl={avatarUrl}
            toolsActive={toolsActive}
            reordering={reordering}
            draftPhotos={draftPhotos}
            deletingId={deletingId}
            settingAvatar={settingAvatar}
            onSelectPhoto={(idx) => onStateChange('carousel', idx, true)}
            onStartReorder={startReordering}
            onSetAvatar={onSetAvatar}
            onDeletePhoto={onDelete}
            onDraftChange={updateDraftPhotos}
          />
        )}

        <AlbumBar
          isOwner={isOwner}
          profileAuthor={profileAuthor}
          reordering={reordering}
          hasOrderChanged={hasOrderChanged}
          viewMode={viewMode}
          currentIndex={currentIndex}
          toolsActive={toolsActive}
          photosCount={photos.length}
          activePhoto={activePhoto}
          isActiveAvatar={isActiveAvatar}
          uploadingPct={uploadingPct}
          deletingId={deletingId}
          savingOrder={savingOrder}
          settingAvatar={settingAvatar}
          onPrev={goPrev}
          onNext={goNext}
          onGoFirst={() => onStateChange('carousel', 0, cameFromGrid)}
          onShowGrid={() => onStateChange('grid', 0, false)}
          onToggleTools={() => setToolsActive((v) => !v)}
          onStartReorder={startReordering}
          onResetReorder={resetReordering}
          onCancelReorder={closeReordering}
          onConfirmReorder={confirmReordering}
          onSetAvatar={onSetAvatar}
          onUploadFiles={(files) => onUpload(files, () => onStateChange(viewMode, 0, cameFromGrid))}
          onDelete={onDelete}
        />
      </div>
    </div>
  );
}
