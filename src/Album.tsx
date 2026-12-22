import React, { useState, useEffect, useRef } from 'react';
import { type UserPhoto } from './ProfileHook';
import { useAlbumSort, type AlbumDraftPayload } from './Sort';
import { useAlbumFlow } from './Flow';
import Top from './Top';
import Deck from './Deck';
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

export default function Album(props: Props) {
  const [focusPhotoId, setFocusPhotoId] = useState<string | null>(null);
  const [tileButtonsVisible, setTileButtonsVisible] = useState(false);
  const [dragEnabled, setDragEnabled] = useState(true);
  const overlayRef = useRef<HTMLDivElement>(null);

  const handleApplyDraft = async (payload: AlbumDraftPayload) => {
    for (const delPhoto of payload.deletedPhotos) {
      await props.onDelete(delPhoto, true);
    }
    return props.onSaveOrder(payload.ordered);
  };

  const sort = useAlbumSort(props.profileAuthor, props.photos, props.loading, handleApplyDraft);
  const flow = useAlbumFlow({ ...props, overlayRef });

  useEffect(() => {
    if (sort.sortMode === 'edit') setDragEnabled(true);
  }, [sort.sortMode]);

  const handleStartEdit = () => {
    if (props.viewMode === 'carousel') {
      const cur = props.photos[props.currentIndex] || null;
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
      const cur = props.viewMode === 'carousel' ? props.photos[props.currentIndex] : null;
      setFocusPhotoId(cur ? cur.id : null);
      sort.switchSortView('list');
    }
  };

  const handleBackgroundClick = (e: React.MouseEvent) => {
    const target = e.target as HTMLElement;
    if (target.closest('button, input, [data-photo-id], .album-carousel-stage')) return;
    setTileButtonsVisible((v) => !v);
  };

  const activePhoto = props.photos[props.currentIndex] || null;
  const isActiveAvatar = activePhoto ? props.avatarUrl === activePhoto.url : false;
  const displayedCount = sort.reordering ? sort.draftPhotos.length : props.photos.length;
  const isCarouselActive = !sort.reordering && props.viewMode === 'carousel' && Boolean(activePhoto);

  return (
    <div ref={overlayRef} className="album-overlay" onClick={handleBackgroundClick}>
      <div className={`album-inner ${!isCarouselActive ? 'is-floating-bars' : ''}`}>
        <Top
          isOwner={props.isOwner}
          loading={props.loading}
          photosCount={props.photos.length}
          displayedCount={displayedCount}
          viewMode={props.viewMode}
          currentIndex={props.currentIndex}
          sortMode={sort.sortMode}
          reordering={sort.reordering}
          savingOrder={props.savingOrder || flow.deletingAll}
          onStartEdit={handleStartEdit}
          onCancelEdit={sort.closeReordering}
          onToggleSortView={handleToggleSortView}
        />

        {props.loading ? (
          <div className="album-empty-box">
            <p className="empty-text">Загружаем...</p>
          </div>
        ) : props.photos.length === 0 ? (
          <div className="album-empty-box">
            <p className="empty-text">
              {props.isOwner ? 'Нажми +, чтобы добавить фото' : 'Фотографий пока нет'}
            </p>
          </div>
        ) : sort.sortMode === 'list' ? (
          <Sortlist
            draftPhotos={sort.draftPhotos}
            avatarUrl={props.avatarUrl}
            focusPhotoId={focusPhotoId}
            onDraftChange={(next) => sort.updateDraftPhotos(next)}
            onToggleAvatar={(photo) => props.onSetAvatar(photo, false)}
            onMarkDelete={sort.markDraftDeleted}
          />
        ) : isCarouselActive && activePhoto ? (
          <Deck
            photos={props.photos}
            currentIndex={props.currentIndex}
            originRect={flow.originRect}
            closingRect={flow.closingRect}
            navSignal={flow.navSignal}
            onPrev={flow.goPrev}
            onNext={flow.goNext}
          />
        ) : (
          <Grid
            isOwner={props.isOwner}
            profileAuthor={props.profileAuthor}
            photos={props.photos}
            avatarUrl={props.avatarUrl}
            editMode={sort.sortMode === 'edit'}
            dragEnabled={dragEnabled}
            buttonsVisible={tileButtonsVisible}
            draftPhotos={sort.draftPhotos}
            deletingId={props.deletingId}
            settingAvatar={props.settingAvatar}
            onSelectPhoto={flow.openFromTile}
            onMarkDelete={sort.markDraftDeleted}
            onSetAvatar={(photo) => props.onSetAvatar(photo, false)}
            onDelete={(photo) => props.onDelete(photo, false)}
            onRecordStep={sort.recordStep}
            onDraftChange={(next, skipHistory) => sort.updateDraftPhotos(next, skipHistory)}
          />
        )}

        <div
          className={
            isCarouselActive && flow.closingRect
              ? 'album-dock-closing'
              : isCarouselActive && flow.originRect
              ? 'album-dock-opening'
              : ''
          }
        >
          <AlbumBar
            isOwner={props.isOwner}
            profileAuthor={props.profileAuthor}
            photos={props.photos}
            reordering={sort.reordering}
            isListView={sort.sortMode === 'list'}
            dragEnabled={dragEnabled}
            hasOrderChanged={sort.hasOrderChanged}
            canUndo={sort.canUndo}
            viewMode={props.viewMode}
            currentIndex={props.currentIndex}
            photosCount={displayedCount}
            activePhoto={activePhoto}
            isActiveAvatar={isActiveAvatar}
            uploadingPct={props.uploadingPct}
            deletingId={props.deletingId}
            deletingAll={flow.deletingAll}
            savingOrder={props.savingOrder}
            settingAvatar={props.settingAvatar}
            onPrev={() => {
              flow.triggerNav('prev');
              flow.goPrev();
            }}
            onNext={() => {
              flow.triggerNav('next');
              flow.goNext();
            }}
            onGoFirst={() => {
              flow.triggerNav('prev');
              props.onStateChange('carousel', 0, props.cameFromGrid);
            }}
            onMakeFirst={flow.makeFirst}
            onShowGrid={flow.closeToGrid}
            onToggleDrag={() => setDragEnabled((v) => !v)}
            onUndoReorder={sort.undoReordering}
            onResetReorder={sort.resetReordering}
            onConfirmReorder={sort.confirmReordering}
            onSetAvatar={props.onSetAvatar}
            onUploadFiles={(files) =>
              props.onUpload(files, () => {
                if (!sort.reordering) props.onStateChange(props.viewMode, 0, props.cameFromGrid);
              })
            }
            onDelete={props.onDelete}
            onDeleteAll={flow.deleteAll}
          />
        </div>
      </div>
    </div>
  );
}
