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
  const [toolsActive, setToolsActive] = useState(false);
  const [reordering, setReordering] = useState(false);
  const [reorderFrom, setReorderFrom] = useState<'grid' | 'carousel'>('grid');
  const [draftPhotos, setDraftPhotos] = useState<UserPhoto[]>([]);

  const touchStartX = useRef<number | null>(null);
  const reorderingRef = useRef(reordering);
  reorderingRef.current = reordering;

  const reorderFromRef = useRef(reorderFrom);
  reorderFromRef.current = reorderFrom;

  const currentIndexRef = useRef(currentIndex);
  currentIndexRef.current = currentIndex;

  const cameFromGridRef = useRef(cameFromGrid);
  cameFromGridRef.current = cameFromGrid;

  const hasOrderChanged =
    reordering &&
    (draftPhotos.length !== photos.length ||
      draftPhotos.some((p, i) => p.id !== photos[i]?.id));

  const hasOrderChangedRef = useRef(hasOrderChanged);
  hasOrderChangedRef.current = hasOrderChanged;

  useEffect(() => {
    if (!reordering) return;

    const handlePop = (e: PopStateEvent) => {
      if (!reorderingRef.current) return;
      e.stopImmediatePropagation();

      const curUrl =
        window.location.pathname + window.location.search + window.location.hash;
      window.history.pushState({ __inAppGuard: true }, '', curUrl);

      if (hasOrderChangedRef.current && !confirm('Изменения не сохранятся. Выйти без сохранения?')) {
        return;
      }

      const targetMode = reorderFromRef.current;
      setReordering(false);
      setDraftPhotos([]);
      onStateChange(
        targetMode,
        targetMode === 'carousel' ? currentIndexRef.current : 0,
        targetMode === 'carousel' ? cameFromGridRef.current : false
      );
    };

    window.addEventListener('popstate', handlePop, true);
    return () => window.removeEventListener('popstate', handlePop, true);
  }, [reordering, onStateChange]);

  useEffect(() => {
    if (loading) return;
    if (photos.length === 0 && currentIndex !== 0) {
      onStateChange(viewMode, 0, cameFromGrid);
    } else if (photos.length > 0 && currentIndex >= photos.length) {
      onStateChange(viewMode, photos.length - 1, cameFromGrid);
    }
  }, [loading, photos.length, currentIndex, viewMode, cameFromGrid, onStateChange]);

  const handleTopBack = () => {
    if (reordering) {
      cancelReordering();
      return;
    }
    if (viewMode === 'carousel') {
      onStateChange('grid', 0, false);
      return;
    }
    onStateChange(null, 0, false);
  };

  const startReordering = () => {
    setReorderFrom(viewMode);
    setDraftPhotos([...photos]);
    setReordering(true);
  };

  const finishReordering = () => {
    const targetMode = reorderFrom;
    setReordering(false);
    setDraftPhotos([]);
    onStateChange(
      targetMode,
      targetMode === 'carousel' ? currentIndex : 0,
      targetMode === 'carousel' ? cameFromGrid : false
    );
  };

  const cancelReordering = () => {
    if (hasOrderChanged && !confirm('Изменения не сохранятся. Выйти без сохранения?')) {
      return;
    }
    finishReordering();
  };

  const confirmReordering = async () => {
    const ok = await onSaveOrder(draftPhotos);
    if (ok) {
      finishReordering();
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
        <div className="album-top-bar">
          <button
            type="button"
            className="btn-ghost chat-back-btn"
            onClick={handleTopBack}
          >
            ←
          </button>
          <div className="breadcrumbs" style={{ flex: 1 }}>
            {reordering
              ? 'Порядок фото'
              : photos.length === 0
              ? isOwner
                ? 'Мои фото'
                : 'Фото'
              : viewMode === 'carousel'
              ? `${currentIndex + 1} / ${photos.length}`
              : `${photos.length}`}
          </div>
        </div>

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
            {photos.length > 1 && (
              <button
                type="button"
                className="carousel-nav-btn carousel-prev"
                onClick={goPrev}
                aria-label="Предыдущее"
              >
                ‹
              </button>
            )}

            <img src={activePhoto.url} alt="" className="album-carousel-img" />

            {photos.length > 1 && (
              <button
                type="button"
                className="carousel-nav-btn carousel-next"
                onClick={goNext}
                aria-label="Следующее"
              >
                ›
              </button>
            )}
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
            onSetAvatar={onSetAvatar}
            onDeletePhoto={onDelete}
            onDraftChange={setDraftPhotos}
          />
        )}

        <AlbumBar
          isOwner={isOwner}
          reordering={reordering}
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
          onGoFirst={() => onStateChange('carousel', 0, cameFromGrid)}
          onShowGrid={() => onStateChange('grid', 0, false)}
          onToggleTools={() => setToolsActive((v) => !v)}
          onStartReorder={startReordering}
          onCancelReorder={cancelReordering}
          onConfirmReorder={confirmReordering}
          onSetAvatar={onSetAvatar}
          onUploadFiles={(files) => onUpload(files, () => onStateChange(viewMode, 0, cameFromGrid))}
          onDelete={onDelete}
        />
      </div>
    </div>
  );
}
