import React, { useState, useEffect, useLayoutEffect, useRef } from 'react';
import { type UserPhoto } from './ProfileHook';
import { useAlbumSort, type AlbumDraftPayload } from './Sort';
import { useAlbumFlow, type ClosingFlight } from './Flow';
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
  closingFlight?: ClosingFlight | null;
  onClearClosingFlight?: () => void;
  onSetAvatar: (photo: UserPhoto, silent?: boolean) => Promise<void> | void;
  onUpload: (files: File[], onSuccess?: () => void) => void;
  onDelete: (photo: UserPhoto, silent?: boolean) => Promise<void> | void;
  onSaveOrder: (ordered: UserPhoto[]) => Promise<boolean>;
  onStateChange: (mode: 'grid' | 'carousel' | null, idx: number, fromGrid: boolean) => void;
}

function ClosingGhost({
  flight,
  onDone,
}: {
  flight: ClosingFlight;
  onDone: () => void;
}) {
  const ghostRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const el = ghostRef.current;
    if (!el) return;

    const { from, to } = flight;
    el.style.transition = 'none';
    el.style.left = `${from.left}px`;
    el.style.top = `${from.top}px`;
    el.style.width = `${from.width}px`;
    el.style.height = `${from.height}px`;
    el.style.borderRadius = from.isCircle ? '50%' : '18px';
    el.style.opacity = '1';

    void el.offsetWidth;

    el.style.transition =
      'left 240ms cubic-bezier(0.22, 1, 0.36, 1), top 240ms cubic-bezier(0.22, 1, 0.36, 1), width 240ms cubic-bezier(0.22, 1, 0.36, 1), height 240ms cubic-bezier(0.22, 1, 0.36, 1), border-radius 240ms cubic-bezier(0.22, 1, 0.36, 1), opacity 240ms ease';
    el.style.left = `${to.left}px`;
    el.style.top = `${to.top}px`;
    el.style.width = `${to.width}px`;
    el.style.height = `${to.height}px`;
    el.style.borderRadius = to.isCircle ? '50%' : '12px';

    const timer = window.setTimeout(onDone, 250);
    return () => window.clearTimeout(timer);
  }, [flight, onDone]);

  return (
    <div ref={ghostRef} className="album-closing-ghost">
      <img src={flight.url} alt="" />
    </div>
  );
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
  const flow = useAlbumFlow({
    ...props,
    externalClosingFlight: props.closingFlight,
    onClearExternalClosing: props.onClearClosingFlight,
  });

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
  const isHeroClosing = Boolean(flow.closingFlight && isCarouselActive);

  return (
    <>
      <div
        className={`album-overlay ${isHeroClosing ? 'is-hero-closing' : ''}`}
        onClick={handleBackgroundClick}
      >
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
            onCancelEdit={sort.closeReordering}
            onToggleSortView={handleToggleSortView}
            onBack={flow.closeWithAnimation}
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
              openingOrigin={flow.openingOrigin}
              hiddenForClose={isHeroClosing}
              slideAnim={flow.slideAnim}
              onStageRef={flow.setStageRef}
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
              onSelectPhoto={(idx, originRect) => flow.openFromTile(idx, originRect)}
              onMarkDelete={sort.markDraftDeleted}
              onSetAvatar={(photo) => props.onSetAvatar(photo, false)}
              onDelete={(photo) => props.onDelete(photo, false)}
              onRecordStep={sort.recordStep}
              onDraftChange={(next, skipHistory) => sort.updateDraftPhotos(next, skipHistory)}
            />
          )}

          <div className={isCarouselActive && flow.openingOrigin ? 'album-dock-opening' : ''}>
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
      </div>

      {flow.closingFlight && (
        <ClosingGhost
          flight={flow.closingFlight}
          onDone={flow.clearClosingFlight}
        />
      )}
    </>
  );
}
