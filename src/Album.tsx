import React, { useState, useEffect, useRef } from 'react';
import { type UserPhoto } from './ProfileHook';
import { useAlbumSort, type AlbumDraftPayload } from './Sort';
import Top from './Top';
import Deck, { type OriginRect } from './Deck';
import Grid from './Grid';
import Sortlist from './Sortlist';
import AlbumBar from './AlbumBar';
import './Trash.css';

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
  const [dragEnabled, setDragEnabled] = useState(true);
  const [deletingAll, setDeletingAll] = useState(false);
  const [originRect, setOriginRect] = useState<OriginRect | null>(null);
  const [navSignal, setNavSignal] = useState<{ dir: 'prev' | 'next'; seq: number } | null>(null);
  const seqRef = useRef(0);

  const handleApplyDraft = async (payload: AlbumDraftPayload) => {
    for (const delPhoto of payload.deletedPhotos) {
      await onDelete(delPhoto, true);
    }
    return onSaveOrder(payload.ordered);
  };

  const sort = useAlbumSort(profileAuthor, photos, loading, handleApplyDraft);

  useEffect(() => {
    if (sort.sortMode === 'edit') setDragEnabled(true);
  }, [sort.sortMode]);

  useEffect(() => {
    if (viewMode !== 'carousel') {
      setOriginRect(null);
      setNavSignal(null);
    }
  }, [viewMode]);

  useEffect(() => {
    if (loading) return;
    if (photos.length === 0 && currentIndex !== 0) {
      onStateChange(viewMode, 0, cameFromGrid);
    } else if (photos.length > 0 && currentIndex >= photos.length) {
      onStateChange(viewMode, photos.length - 1, cameFromGrid);
    }
  }, [loading, photos.length, currentIndex, viewMode, cameFromGrid, onStateChange]);

  const handleStartEdit = () => {
    if (viewMode === 'carousel') {
      const cur = photos[currentIndex] || null;
      setFocusPhotoId(cur ? cur.id : null);
      sort.startEditing('list');
      return;
    }
    setFocusPhotoId(null);
    setDragEnabled(true);
    sort.startEditing('edit');
  };

  const handleToggleSortView = () => {
    if (sort.sortMode === 'list') {
      sort.switchSortView('edit');
    } else {
      const cur = viewMode === 'carousel' ? photos[currentIndex] : null;
      setFocusPhotoId(cur ? cur.id : null);
      sort.switchSortView('list');
    }
  };

  const triggerNav = (dir: 'prev' | 'next') => {
    seqRef.current += 1;
    setOriginRect(null);
    setNavSignal({ dir, seq: seqRef.current });
  };

  const handleMakeFirst = async () => {
    if (!isOwner || savingOrder || photos.length <= 1 || currentIndex === 0) return;
    if (!confirm('Сделать это фото первым?')) return;

    const next = [...photos];
    const [picked] = next.splice(currentIndex, 1);
    next.unshift(picked);
    const ok = await onSaveOrder(next);
    if (ok) {
      triggerNav('prev');
      onStateChange('carousel', 0, cameFromGrid);
    }
  };

  const handleDeleteAll = async () => {
    if (deletingAll || photos.length === 0) return;
    if (!confirm('Удалить все фото?')) return;

    setDeletingAll(true);
    for (const item of [...photos]) {
      await onDelete(item, true);
    }
    setDeletingAll(false);
  };

  const handleBackgroundClick = (e: React.MouseEvent) => {
    const target = e.target as HTMLElement;
    if (target.closest('button, input, [data-photo-id], .album-carousel-stage')) return;
    setTileButtonsVisible((v) => !v);
  };

  const goPrev = () => {
    if (photos.length <= 1) return;
    onStateChange('carousel', currentIndex === 0 ? photos.length - 1 : currentIndex - 1, cameFromGrid);
  };

  const goNext = () => {
    if (photos.length <= 1) return;
    onStateChange('carousel', currentIndex === photos.length - 1 ? 0 : currentIndex + 1, cameFromGrid);
  };

  const activePhoto = photos[currentIndex] || null;
  const isActiveAvatar = activePhoto ? avatarUrl === activePhoto.url : false;
  const displayedCount = sort.reordering ? sort.draftPhotos.length : photos.length;
  const isCarouselActive = !sort.reordering && viewMode === 'carousel' && Boolean(activePhoto);

  return (
    <div className="album-overlay" onClick={handleBackgroundClick}>
      <div className={`album-inner ${!isCarouselActive ? 'is-floating-bars' : ''}`}>
        <Top
          isOwner={isOwner}
          loading={loading}
          photosCount={photos.length}
          displayedCount={displayedCount}
          viewMode={viewMode}
          currentIndex={currentIndex}
          sortMode={sort.sortMode}
          reordering={sort.reordering}
          savingOrder={savingOrder || deletingAll}
          onStartEdit={handleStartEdit}
          onCancelEdit={sort.closeReordering}
          onToggleSortView={handleToggleSortView}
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
            avatarUrl={avatarUrl}
            focusPhotoId={focusPhotoId}
            onDraftChange={(next) => sort.updateDraftPhotos(next)}
            onToggleAvatar={(photo) => onSetAvatar(photo, false)}
            onMarkDelete={sort.markDraftDeleted}
          />
        ) : isCarouselActive && activePhoto ? (
          <Deck
            photos={photos}
            currentIndex={currentIndex}
            originRect={originRect}
            navSignal={navSignal}
            onPrev={goPrev}
            onNext={goNext}
          />
        ) : (
          <Grid
            isOwner={isOwner}
            profileAuthor={profileAuthor}
            photos={photos}
            avatarUrl={avatarUrl}
            editMode={sort.sortMode === 'edit'}
            dragEnabled={dragEnabled}
            buttonsVisible={tileButtonsVisible}
            draftPhotos={sort.draftPhotos}
            deletingId={deletingId}
            settingAvatar={settingAvatar}
            onSelectPhoto={(idx, rect) => {
              setNavSignal(null);
              setOriginRect(rect);
              onStateChange('carousel', idx, true);
            }}
            onMarkDelete={sort.markDraftDeleted}
            onSetAvatar={(photo) => onSetAvatar(photo, false)}
            onDelete={(photo) => onDelete(photo, false)}
            onRecordStep={sort.recordStep}
            onDraftChange={(next, skipHistory) => sort.updateDraftPhotos(next, skipHistory)}
          />
        )}

        <div className={isCarouselActive && originRect ? 'album-dock-opening' : ''}>
          <AlbumBar
            isOwner={isOwner}
            profileAuthor={profileAuthor}
            photos={photos}
            reordering={sort.reordering}
            isListView={sort.sortMode === 'list'}
            dragEnabled={dragEnabled}
            hasOrderChanged={sort.hasOrderChanged}
            canUndo={sort.canUndo}
            viewMode={viewMode}
            currentIndex={currentIndex}
            photosCount={displayedCount}
            activePhoto={activePhoto}
            isActiveAvatar={isActiveAvatar}
            uploadingPct={uploadingPct}
            deletingId={deletingId}
            deletingAll={deletingAll}
            savingOrder={savingOrder}
            settingAvatar={settingAvatar}
            onPrev={() => {
              triggerNav('prev');
              goPrev();
            }}
            onNext={() => {
              triggerNav('next');
              goNext();
            }}
            onGoFirst={() => {
              triggerNav('prev');
              onStateChange('carousel', 0, cameFromGrid);
            }}
            onMakeFirst={handleMakeFirst}
            onShowGrid={() => onStateChange('grid', 0, false)}
            onToggleDrag={() => setDragEnabled((v) => !v)}
            onUndoReorder={sort.undoReordering}
            onResetReorder={sort.resetReordering}
            onConfirmReorder={sort.confirmReordering}
            onSetAvatar={onSetAvatar}
            onUploadFiles={(files) =>
              onUpload(files, () => {
                if (!sort.reordering) onStateChange(viewMode, 0, cameFromGrid);
              })
            }
            onDelete={onDelete}
            onDeleteAll={handleDeleteAll}
          />
        </div>
      </div>
    </div>
  );
}
