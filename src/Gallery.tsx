import React from 'react';
import { type UserPhoto } from './ProfileHook';
import { type SortMode } from './Sort';
import Top from './Top';
import Grid from './Grid';
import Sortlist from './Sortlist';
import AlbumBar from './AlbumBar';

interface Props {
  isOwner: boolean;
  profileAuthor: string;
  photos: UserPhoto[];
  avatarUrl: string | null;
  loading: boolean;
  currentIndex: number;
  displayedCount: number;
  activePhoto: UserPhoto | null;
  isActiveAvatar: boolean;
  sortMode: SortMode;
  reordering: boolean;
  dragEnabled: boolean;
  buttonsVisible: boolean;
  draftPhotos: UserPhoto[];
  focusPhotoId: string | null;
  hasOrderChanged: boolean;
  canUndo: boolean;
  uploadingPct: number | null;
  deletingId: string | null;
  deletingAll: boolean;
  savingOrder: boolean;
  settingAvatar: boolean;
  onStartEdit: () => void;
  onCancelEdit: () => void;
  onToggleSortView: () => void;
  onSelectPhoto: (idx: number) => void;
  onMarkDelete: (photo: UserPhoto) => void;
  onSetAvatar: (photo: UserPhoto) => void;
  onDelete: (photo: UserPhoto) => void;
  onRecordStep: () => void;
  onDraftChange: (next: UserPhoto[], skipHistory?: boolean) => void;
  onPrev: () => void;
  onNext: () => void;
  onGoFirst: () => void;
  onMakeFirst: () => void;
  onShowGrid: () => void;
  onToggleDrag: () => void;
  onUndoReorder: () => void;
  onResetReorder: () => void;
  onConfirmReorder: () => void;
  onUploadFiles: (files: File[]) => void;
  onDeleteAll: () => void;
}

export default function Gallery(props: Props) {
  return (
    <div className="album-inner">
      <Top
        isOwner={props.isOwner}
        loading={props.loading}
        photosCount={props.photos.length}
        displayedCount={props.displayedCount}
        viewMode="grid"
        currentIndex={props.currentIndex}
        sortMode={props.sortMode}
        reordering={props.reordering}
        savingOrder={props.savingOrder || props.deletingAll}
        onStartEdit={props.onStartEdit}
        onCancelEdit={props.onCancelEdit}
        onToggleSortView={props.onToggleSortView}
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
      ) : props.sortMode === 'list' ? (
        <Sortlist
          draftPhotos={props.draftPhotos}
          avatarUrl={props.avatarUrl}
          focusPhotoId={props.focusPhotoId}
          onDraftChange={(next) => props.onDraftChange(next)}
          onToggleAvatar={props.onSetAvatar}
          onMarkDelete={props.onMarkDelete}
        />
      ) : (
        <Grid
          isOwner={props.isOwner}
          profileAuthor={props.profileAuthor}
          photos={props.photos}
          avatarUrl={props.avatarUrl}
          editMode={props.sortMode === 'edit'}
          dragEnabled={props.dragEnabled}
          buttonsVisible={props.buttonsVisible}
          draftPhotos={props.draftPhotos}
          deletingId={props.deletingId}
          settingAvatar={props.settingAvatar}
          onSelectPhoto={props.onSelectPhoto}
          onMarkDelete={props.onMarkDelete}
          onSetAvatar={props.onSetAvatar}
          onDelete={props.onDelete}
          onRecordStep={props.onRecordStep}
          onDraftChange={props.onDraftChange}
        />
      )}

      <AlbumBar
        isOwner={props.isOwner}
        profileAuthor={props.profileAuthor}
        photos={props.photos}
        reordering={props.reordering}
        isListView={props.sortMode === 'list'}
        dragEnabled={props.dragEnabled}
        hasOrderChanged={props.hasOrderChanged}
        canUndo={props.canUndo}
        viewMode="grid"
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
  );
}
