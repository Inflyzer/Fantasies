import React, { useState, useEffect } from 'react';
import { type UserPhoto } from './ProfileHook';
import { useAlbumSort, type AlbumDraftPayload } from './Sort';
import { useAlbumFlow } from './Flow';
import { savePhotoFlight } from './Flight';
import { FLIGHT_MS } from './Glide';
import Gallery from './Gallery';
import Pane from './Pane';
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
  const [keepGridUnderneath, setKeepGridUnderneath] = useState(false);

  const captureExitSortFlight = () => {
    const cur = props.photos[props.currentIndex] || null;
    if (cur && props.viewMode === 'carousel') {
      savePhotoFlight(cur.id, cur.url);
      return;
    }
    const first = props.photos[0] || null;
    if (first) {
      savePhotoFlight(first.id, first.url);
    }
  };

  const handleApplyDraft = async (payload: AlbumDraftPayload) => {
    for (const delPhoto of payload.deletedPhotos) {
      await props.onDelete(delPhoto, true);
    }
    return props.onSaveOrder(payload.ordered);
  };

  const sort = useAlbumSort(
    props.profileAuthor,
    props.photos,
    props.loading,
    handleApplyDraft,
    captureExitSortFlight
  );
  const flow = useAlbumFlow(props);

  useEffect(() => {
    if (sort.sortMode === 'edit') setDragEnabled(true);
  }, [sort.sortMode]);

  useEffect(() => {
    if (props.viewMode === 'carousel' && props.cameFromGrid) {
      setKeepGridUnderneath(true);
      const t = window.setTimeout(() => setKeepGridUnderneath(false), FLIGHT_MS + 30);
      return () => window.clearTimeout(t);
    }
    setKeepGridUnderneath(false);
  }, [props.viewMode, props.cameFromGrid]);

  const handleStartEdit = () => {
    if (props.viewMode === 'carousel') {
      const cur = props.photos[props.currentIndex] || null;
      if (cur) savePhotoFlight(cur.id, cur.url);
      setFocusPhotoId(cur ? cur.id : null);
      sort.startEditing('list');
      return;
    }
    const first = props.photos[0] || null;
    if (first) savePhotoFlight(first.id, first.url);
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

  const showGallery = !isCarouselActive || keepGridUnderneath;

  const handleUpload = (files: File[]) =>
    props.onUpload(files, () => {
      if (!sort.reordering) props.onStateChange(props.viewMode, 0, props.cameFromGrid);
    });

  return (
    <div className="album-overlay" onClick={handleBackgroundClick}>
      {showGallery && (
        <Gallery
          isOwner={props.isOwner}
          profileAuthor={props.profileAuthor}
          photos={props.photos}
          avatarUrl={props.avatarUrl}
          loading={props.loading}
          currentIndex={props.currentIndex}
          displayedCount={displayedCount}
          activePhoto={activePhoto}
          isActiveAvatar={isActiveAvatar}
          sortMode={sort.sortMode}
          reordering={sort.reordering}
          dragEnabled={dragEnabled}
          buttonsVisible={tileButtonsVisible}
          draftPhotos={sort.draftPhotos}
          focusPhotoId={focusPhotoId}
          hasOrderChanged={sort.hasOrderChanged}
          canUndo={sort.canUndo}
          uploadingPct={props.uploadingPct}
          deletingId={props.deletingId}
          deletingAll={flow.deletingAll}
          savingOrder={props.savingOrder}
          settingAvatar={props.settingAvatar}
          onStartEdit={handleStartEdit}
          onCancelEdit={sort.closeReordering}
          onToggleSortView={handleToggleSortView}
          onSelectPhoto={(idx) => flow.openFromTile(idx)}
          onMarkDelete={sort.markDraftDeleted}
          onSetAvatar={(photo) => props.onSetAvatar(photo, false)}
          onDelete={(photo) => props.onDelete(photo, false)}
          onRecordStep={sort.recordStep}
          onDraftChange={(next, skipHistory) => sort.updateDraftPhotos(next, skipHistory)}
          onPrev={flow.goPrev}
          onNext={flow.goNext}
          onGoFirst={flow.goFirst}
          onMakeFirst={flow.makeFirst}
          onShowGrid={flow.closeToGrid}
          onToggleDrag={() => setDragEnabled((v) => !v)}
          onUndoReorder={sort.undoReordering}
          onResetReorder={sort.resetReordering}
          onConfirmReorder={sort.confirmReordering}
          onUploadFiles={handleUpload}
          onDeleteAll={flow.deleteAll}
        />
      )}

      {isCarouselActive && (
        <Pane
          isOwner={props.isOwner}
          profileAuthor={props.profileAuthor}
          photos={props.photos}
          currentIndex={props.currentIndex}
          cameFromGrid={props.cameFromGrid}
          displayedCount={displayedCount}
          activePhoto={activePhoto}
          isActiveAvatar={isActiveAvatar}
          sortMode={sort.sortMode}
          reordering={sort.reordering}
          dragEnabled={dragEnabled}
          hasOrderChanged={sort.hasOrderChanged}
          canUndo={sort.canUndo}
          uploadingPct={props.uploadingPct}
          deletingId={props.deletingId}
          deletingAll={flow.deletingAll}
          savingOrder={props.savingOrder}
          settingAvatar={props.settingAvatar}
          slideAnim={flow.slideAnim}
          onStartEdit={handleStartEdit}
          onCancelEdit={sort.closeReordering}
          onToggleSortView={handleToggleSortView}
          onPrev={flow.goPrev}
          onNext={flow.goNext}
          onGoFirst={flow.goFirst}
          onMakeFirst={flow.makeFirst}
          onShowGrid={flow.closeToGrid}
          onToggleDrag={() => setDragEnabled((v) => !v)}
          onUndoReorder={sort.undoReordering}
          onResetReorder={sort.resetReordering}
          onConfirmReorder={sort.confirmReordering}
          onSetAvatar={(photo) => props.onSetAvatar(photo, false)}
          onUploadFiles={handleUpload}
          onDelete={props.onDelete}
          onDeleteAll={flow.deleteAll}
        />
      )}
    </div>
  );
}
