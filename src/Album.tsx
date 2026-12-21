import React, { useState, useEffect, useRef } from 'react';
import { type UserPhoto } from './ProfileHook';
import { useAlbumSort, type AlbumDraftPayload } from './Sort';
import Top from './Top';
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
  onSetAvatar: (photo: UserPhoto, silent?: boolean) => Promise<void> | void;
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
  onUpload,
  onDelete,
  onSaveOrder,
  onStateChange,
}: Props) {
  const [focusPhotoId, setFocusPhotoId] = useState<string | null>(null);
  const [tileButtonsVisible, setTileButtonsVisible] = useState(false);
  const [deletingAll, setDeletingAll] = useState(false);
  const touchStartX = useRef<number | null>(null);

  const handleApplyDraft = async (payload: AlbumDraftPayload) => {
    const deletedSet = new Set(payload.deletedPhotos.map((p) => p.id));

    for (const delPhoto of payload.deletedPhotos) {
      await onDelete(delPhoto, true);
    }

    if (payload.nextAvatarUrl !== avatarUrl) {
      if (payload.nextAvatarUrl === null) {
        const curAvatar = photos.find((p) => p.url === avatarUrl && !deletedSet.has(p.id));
        if (curAvatar) await onSetAvatar(curAvatar, true);
      } else {
        const nextPhoto = payload.ordered.find((p) => p.url === payload.nextAvatarUrl);
        if (nextPhoto) await onSetAvatar(nextPhoto, true);
      }
    }

    return onSaveOrder(payload.ordered);
  };

  const sort = useAlbumSort(profileAuthor, photos, avatarUrl, loading, handleApplyDraft);

  useEffect(() => {
    if (loading) return;
    if (photos.length === 0 && currentIndex !== 0) {
      onStateChange(viewMode, 0, cameFromGrid);
    } else if (photos.length > 0 && currentIndex >= photos.length) {
      onStateChange(viewMode, photos.length - 1, cameFromGrid);
    }
  }, [loading, photos.length, currentIndex, viewMode, cameFromGrid, onStateChange]);

  const handleStartReorder = (mode: 'list' | 'delete' | 'quick-delete') => {
    const cur = viewMode === 'carousel' ? photos[currentIndex] : null;
    setFocusPhotoId(cur ? cur.id : null);
    sort.startReordering(mode);
  };

  const handleDeleteAll = async () => {
    if (deletingAll || photos.length === 0) return;
    if (!confirm('Удалить все фото?')) return;

    setDeletingAll(true);
    const snapshot = [...photos];
    for (const item of snapshot) {
      await onDelete(item, true);
    }
    setDeletingAll(false);
  };

  const handleOverlayBackgroundClick = (e: React.MouseEvent) => {
    const target = e.target as HTMLElement;
    if (target.closest('button, input, [data-photo-id], .album-carousel-stage')) {
      return;
    }
    setTileButtonsVisible((v) => !v);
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
    <div className="album-overlay" onClick={handleOverlayBackgroundClick}>
      <div className="album-inner">
        <Top
          isOwner={isOwner}
          loading={loading}
          photosCount={photos.length}
          displayedCount={displayedCount}
          selectedDeleteCount={sort.deletedIds.length}
          viewMode={viewMode}
          currentIndex={currentIndex}
          sortMode={sort.sortMode}
          reordering={sort.reordering}
          savingOrder={savingOrder || deletingAll}
          onStartMode={(mode) => handleStartReorder(mode)}
          onCloseMode={sort.closeReordering}
        />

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
            deleteMode={sort.sortMode === 'delete'}
            quickDeleteMode={sort.sortMode === 'quick-delete'}
            selectedDeleteIds={sort.deletedIds}
            buttonsVisible={tileButtonsVisible}
            draftPhotos={sort.draftPhotos}
            deletingId={deletingId}
            settingAvatar={settingAvatar}
            onSelectPhoto={(idx) => onStateChange('carousel', idx, true)}
            onToggleDeleteSelect={sort.toggleSelectForDelete}
            onSetAvatar={(photo) => onSetAvatar(photo, false)}
            onDelete={(photo) => onDelete(photo, false)}
            onMarkDelete={sort.markDraftDeleted}
            onDraftChange={sort.updateDraftPhotos}
          />
        )}

        <AlbumBar
          isOwner={isOwner}
          profileAuthor={profileAuthor}
          photos={photos}
          reordering={sort.reordering}
          hasOrderChanged={sort.hasOrderChanged}
          canUndo={sort.canUndo}
          viewMode={viewMode}
          currentIndex={currentIndex}
          photosCount={photos.length}
          activePhoto={activePhoto}
          isActiveAvatar={isActiveAvatar}
          uploadingPct={uploadingPct}
          deletingId={deletingId}
          deletingAll={deletingAll}
          savingOrder={savingOrder}
          settingAvatar={settingAvatar}
          onPrev={goPrev}
          onNext={goNext}
          onGoFirst={() => onStateChange('carousel', 0, cameFromGrid)}
          onShowGrid={() => onStateChange('grid', 0, false)}
          onStartReorder={() => handleStartReorder('list')}
          onUndoReorder={sort.undoReordering}
          onResetReorder={sort.resetReordering}
          onCancelReorder={sort.closeReordering}
          onConfirmReorder={sort.confirmReordering}
          onSetAvatar={onSetAvatar}
          onUploadFiles={(files) => onUpload(files, () => onStateChange(viewMode, 0, cameFromGrid))}
          onDelete={onDelete}
          onDeleteAll={handleDeleteAll}
        />
      </div>
    </div>
  );
}
