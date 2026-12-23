import React from 'react';
import { type UserPhoto } from './ProfileHook';
import { type SortMode } from './Sort';
import Top from './Top';
import Deck from './Deck';
import AlbumBar from './AlbumBar';

interface Props {
  isOwner: boolean;
  profileAuthor: string;
  photos: UserPhoto[];
  currentIndex: number;
  cameFromGrid: boolean;
  displayedCount: number;
  activePhoto: UserPhoto | null;
  isActiveAvatar: boolean;
  sortMode: SortMode;
  reordering: boolean;
  dragEnabled: boolean;
  hasOrderChanged: boolean;
  canUndo: boolean;
  uploadingPct: number | null;
  deletingId: string | null;
  deletingAll: boolean;
  savingOrder: boolean;
  settingAvatar: boolean;
  slideAnim: 'none' | 'next' | 'prev';
  onStartEdit: () => void;
  onCancelEdit: () => void;
  onToggleSortView: () => void;
  onPrev: () => void;
  onNext: () => void;
  onGoFirst: () => void;
  onMakeFirst: () => void;
  onShowGrid: () => void;
  onToggleDrag: () => void;
  onUndoReorder: () => void;
  onResetReorder: () => void;
  onConfirmReorder: () => void;
  onSetAvatar: (photo: UserPhoto) => void;
  onUploadFiles: (files: File[]) => void;
  onDelete: (photo: UserPhoto) => void;
  onDeleteAll: () => void;
}

export default function Pane(props: Props) {
  if (!props.activePhoto) return null;

  return (
    <div className="album-carousel-layer">
      <div className="album-inner">
        <Top
          isOwner={props.isOwner}
          loading={false}
          photosCount={props.photos.length}
          displayedCount={props.displayedCount}
          viewMode="carousel"
          currentIndex={props.currentIndex}
          sortMode={props.sortMode}
          reordering={props.reordering}
          savingOrder={props.savingOrder || props.deletingAll}
          onStartEdit={props.onStartEdit}
          onCancelEdit={props.onCancelEdit}
          onToggleSortView={props.onToggleSortView}
          onBack={() => window.history.back()}
        />

        <Deck
          photos={props.photos}
          currentIndex={props.currentIndex}
          slideAnim={props.slideAnim}
          onPrev={props.onPrev}
          onNext={props.onNext}
        />

        <AlbumBar
          isOwner={props.isOwner}
          profileAuthor={props.profileAuthor}
          photos={props.photos}
          reordering={props.reordering}
          isListView={props.sortMode === 'list'}
          dragEnabled={props.dragEnabled}
          hasOrderChanged={props.hasOrderChanged}
          canUndo={props.canUndo}
          viewMode="carousel"
          currentIndex={props.currentIndex}
          photosCount={props.displayedCount}
          activePhoto={props.activePhoto}
          isActiveAvatar={props.isActiveAvatar}
          uploadingPct={props.uploadingPct}
          deletingId={props.deletingId}
          deletingAll={props.deletingAll}
          savingOrder={props.savingOrder}
          settingAvatar={props.settingAvatar}
          onPrev={props.onPrev}
          onNext={props.onNext}
          onGoFirst={props.onGoFirst}
          onMakeFirst={props.onMakeFirst}
          onShowGrid={props.onShowGrid}
          onToggleDrag={props.onToggleDrag}
          onUndoReorder={props.onUndoReorder}
          onResetReorder={props.onResetReorder}
          onConfirmReorder={props.onConfirmReorder}
          onSetAvatar={props.onSetAvatar}
          onUploadFiles={props.onUploadFiles}
          onDelete={props.onDelete}
          onDeleteAll={props.onDeleteAll}
        />
      </div>
    </div>
  );
}
