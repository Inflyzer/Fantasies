import React, { useState, useEffect, useLayoutEffect, useRef } from 'react';
import { type UserPhoto } from './ProfileHook';
import { useAlbumSort, type AlbumDraftPayload } from './Sort';
import { useAlbumFlow } from './Flow';
import { consumePhotoFlight, findPhotoRectOnScreen, savePhotoFlight } from './Flight';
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

export function UniversalFlightOverlay({ triggerKey }: { triggerKey: string }) {
  const ghostRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const flight = consumePhotoFlight();
    const el = ghostRef.current;
    if (!flight || !el) return;

    const to = findPhotoRectOnScreen(flight.photoId);
    if (!to) return;

    const targetEl = Array.from(
      document.querySelectorAll(`[data-flight-id="${flight.photoId}"]`)
    ).pop() as HTMLElement | undefined;

    if (targetEl) {
      targetEl.style.opacity = '0';
    }

    el.innerHTML = `<img src="${flight.url}" alt="" />`;
    el.style.display = 'block';
    el.style.transition = 'none';
    el.style.left = `${flight.from.left}px`;
    el.style.top = `${flight.from.top}px`;
    el.style.width = `${flight.from.width}px`;
    el.style.height = `${flight.from.height}px`;
    el.style.borderRadius = flight.from.isCircle ? '50%' : '14px';

    void el.offsetWidth;

    el.style.transition =
      'left 260ms cubic-bezier(0.22, 1, 0.36, 1), top 260ms cubic-bezier(0.22, 1, 0.36, 1), width 260ms cubic-bezier(0.22, 1, 0.36, 1), height 260ms cubic-bezier(0.22, 1, 0.36, 1), border-radius 260ms cubic-bezier(0.22, 1, 0.36, 1)';
    el.style.left = `${to.left}px`;
    el.style.top = `${to.top}px`;
    el.style.width = `${to.width}px`;
    el.style.height = `${to.height}px`;
    el.style.borderRadius = to.isCircle ? '50%' : '14px';

    const timer = window.setTimeout(() => {
      if (targetEl) {
        targetEl.style.opacity = '';
      }
      if (ghostRef.current) {
        ghostRef.current.style.display = 'none';
        ghostRef.current.innerHTML = '';
      }
    }, 265);

    return () => {
      window.clearTimeout(timer);
      if (targetEl) {
        targetEl.style.opacity = '';
      }
    };
  }, [triggerKey]);

  return <div ref={ghostRef} className="album-closing-ghost" style={{ display: 'none' }} />;
}

export default function Album(props: Props) {
  const [focusPhotoId, setFocusPhotoId] = useState<string | null>(null);
  const [tileButtonsVisible, setTileButtonsVisible] = useState(false);
  const [dragEnabled, setDragEnabled] = useState(true);

  const handleApplyDraft = async (payload: AlbumDraftPayload) => {
    for (const delPhoto of payload.deletedPhotos) {
      await props.onDelete(delPhoto, true);
    }
    return props.onSaveOrder(payload.ordered);
  };

  const sort = useAlbumSort(props.profileAuthor, props.photos, props.loading, handleApplyDraft);
  const flow = useAlbumFlow(props);

  useEffect(() => {
    if (sort.sortMode === 'edit') setDragEnabled(true);
  }, [sort.sortMode]);

  const handleStartEdit = () => {
    if (props.viewMode === 'carousel') {
      const cur = props.photos[props.currentIndex] || null;
      if (cur) savePhotoFlight(cur.id, cur.url);
      setFocusPhotoId(cur ? cur.id : null);
      sort.startEditing('list');
      return;
    }
    setFocusPhotoId(null);
    setDragEnabled(true);
    sort.startEditing('edit');
  };

  const handleCancelEdit = () => {
    if (props.viewMode === 'carousel') {
      const cur = props.photos[props.currentIndex] || null;
      if (cur) savePhotoFlight(cur.id, cur.url);
    }
    sort.closeReordering();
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
    <div className="album-overlay" onClick={handleBackgroundClick}>
      <div className="album-inner">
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
          onCancelEdit={handleCancelEdit}
          onToggleSortView={handleToggleSortView}
          onBack={() => window.history.back()}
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
            slideAnim={flow.slideAnim}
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
            onSelectPhoto={(idx) => flow.openFromTile(idx)}
            onMarkDelete={sort.markDraftDeleted}
            onSetAvatar={(photo) => props.onSetAvatar(photo, false)}
            onDelete={(photo) => props.onDelete(photo, false)}
            onRecordStep={sort.recordStep}
            onDraftChange={(next, skipHistory) => sort.updateDraftPhotos(next, skipHistory)}
          />
        )}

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
          onPrev={flow.goPrev}
          onNext={flow.goNext}
          onGoFirst={flow.goFirst}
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
  );
}
