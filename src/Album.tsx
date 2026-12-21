import React, { useState, useEffect, useRef } from 'react';
import { type UserPhoto } from './ProfileHook';
import { useAlbumSort, type AlbumChangesPayload } from './Sort';
import Grid from './Grid';
import Sortlist from './Sortlist';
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
  onSetAvatar: (photo: UserPhoto, silent?: boolean) => void;
  onClearAvatar?: () => Promise<void> | void;
  onUpload: (files: File[], onSuccess?: () => void) => void;
  onDelete: (photo: UserPhoto, silent?: boolean) => Promise<void> | void;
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
  onClearAvatar,
  onUpload,
  onDelete,
  onSaveOrder,
  onStateChange,
}: Props) {
  const [toolsActive, setToolsActive] = useState(false);
  const [focusPhotoId, setFocusPhotoId] = useState<string | null>(null);
  const touchStartX = useRef<number | null>(null);

  const handleApplySortChanges = async (payload: AlbumChangesPayload) => {
    for (const delPhoto of payload.deletedPhotos) {
      await onDelete(delPhoto, true);
    }

    if (payload.nextAvatarUrl !== avatarUrl) {
      if (payload.nextAvatarUrl === null) {
        if (onClearAvatar) {
          await onClearAvatar();
        } else {
          const curAvatar = photos.find((p) => p.url === avatarUrl);
          if (curAvatar) onSetAvatar(curAvatar, true);
        }
      } else {
        const nextPhoto = payload.ordered.find((p) => p.url === payload.nextAvatarUrl);
        if (nextPhoto) onSetAvatar(nextPhoto, true);
      }
    }

    return onSaveOrder(payload.ordered);
  };

  const sort = useAlbumSort(profileAuthor, photos, avatarUrl, loading, handleApplySortChanges);

  useEffect(() => {
    if (loading) return;
    if (photos.length === 0 && currentIndex !== 0) {
      onStateChange(viewMode, 0, cameFromGrid);
    } else if (photos.length > 0 && currentIndex >= photos.length) {
      onStateChange(viewMode, photos.length - 1, cameFromGrid);
    }
  }, [loading, photos.length, currentIndex, viewMode, cameFromGrid, onStateChange]);

  const handleStartReorder = (mode: 'grid' | 'list') => {
    setToolsActive(false);
    const cur = viewMode === 'carousel' ? photos[currentIndex] : null;
    setFocusPhotoId(cur ? cur.id : null);
    sort.startReordering(mode);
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
  const displayedCount = sort.reordering ? sort.draftPhotos.length : photos.length;

  return (
    <div className="album-overlay">
      <div className="album-inner">
        <div className="album-top-bar">
          <button
            type="button"
            className="btn-ghost album-top-back"
            onClick={() => window.history.back()}
            aria-label="Назад"
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <line x1="19" y1="12" x2="5" y2="12" />
              <polyline points="12 19 5 12 12 5" />
            </svg>
          </button>

          <div className="breadcrumbs album-top-counter">
            {displayedCount === 0
              ? isOwner
                ? 'Мои фото'
                : 'Фото'
              : !sort.reordering && viewMode === 'carousel'
              ? `${currentIndex + 1} / ${photos.length}`
              : `${displayedCount}`}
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
        ) : sort.sortMode === 'list' ? (
          <Sortlist
            draftPhotos={sort.draftPhotos}
            avatarUrl={sort.draftAvatarUrl}
            focusPhotoId={focusPhotoId}
            onDraftChange={sort.updateDraftPhotos}
            onToggleAvatar={sort.toggleDraftAvatar}
            onMarkDelete={sort.markDraftDeleted}
          />
        ) : !sort.reordering && viewMode === 'carousel' && activePhoto ? (
          <div
            className="album-carousel-stage"
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
          >
            <img src={activePhoto.url} alt="" className="album-carousel-img" />
          </div>
        ) : (
          <Grid
            isOwner={isOwner}
            profileAuthor={profileAuthor}
            photos={photos}
            avatarUrl={avatarUrl}
            toolsActive={toolsActive}
            reordering={sort.sortMode === 'grid'}
            draftPhotos={sort.draftPhotos}
            deletingId={deletingId}
            settingAvatar={settingAvatar}
            onSelectPhoto={(idx) => onStateChange('carousel', idx, true)}
            onStartReorder={() => handleStartReorder('grid')}
            onSetAvatar={onSetAvatar}
            onDeletePhoto={onDelete}
            onDraftChange={sort.updateDraftPhotos}
          />
        )}

        <AlbumBar
          isOwner={isOwner}
          profileAuthor={profileAuthor}
          reordering={sort.reordering}
          hasOrderChanged={sort.hasOrderChanged}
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
          onStartReorder={() => handleStartReorder('list')}
          onResetReorder={sort.resetReordering}
          onCancelReorder={sort.closeReordering}
          onConfirmReorder={sort.confirmReordering}
          onSetAvatar={onSetAvatar}
          onUploadFiles={(files) => onUpload(files, () => onStateChange(viewMode, 0, cameFromGrid))}
          onDelete={onDelete}
        />
      </div>
    </div>
  );
}
