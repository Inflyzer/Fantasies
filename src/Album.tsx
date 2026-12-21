import React, { useState, useEffect, useRef } from 'react';
import { type UserPhoto } from './ProfileHook';
import { useAlbumSort } from './Sort';
import Grid from './Grid';
import Sortlist from './Sortlist';
import AlbumBar from './AlbumBar';
import { IconTrash } from './Icons';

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
  const [gridDeleteMode, setGridDeleteMode] = useState(false);
  const [focusPhotoId, setFocusPhotoId] = useState<string | null>(null);
  const touchStartX = useRef<number | null>(null);

  const sort = useAlbumSort(profileAuthor, photos, loading, onSaveOrder);

  useEffect(() => {
    if (sort.sortMode !== 'grid') setGridDeleteMode(false);
  }, [sort.sortMode]);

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
    setGridDeleteMode(false);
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
            {photos.length === 0
              ? isOwner
                ? 'Мои фото'
                : 'Фото'
              : !sort.reordering && viewMode === 'carousel'
              ? `${currentIndex + 1} / ${photos.length}`
              : `${photos.length}`}
          </div>

          {sort.sortMode === 'grid' && isOwner && (
            <button
              type="button"
              className={`btn-ghost album-top-back album-del-btn ${
                gridDeleteMode ? 'album-top-del-active' : ''
              }`}
              onClick={() => setGridDeleteMode((v) => !v)}
              aria-label="Удалить фото"
              title="Нажми и тапни по фото для удаления"
            >
              <IconTrash />
            </button>
          )}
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
            draftPhotos={sort.draftPhotos.length > 0 ? sort.draftPhotos : photos}
            avatarUrl={avatarUrl}
            focusPhotoId={focusPhotoId}
            deletingId={deletingId}
            settingAvatar={settingAvatar}
            onDraftChange={sort.updateDraftPhotos}
            onSetAvatar={onSetAvatar}
            onDeletePhoto={onDelete}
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
            deleteMode={gridDeleteMode}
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
