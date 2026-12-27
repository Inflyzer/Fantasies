import React, { useRef, useState } from 'react';
import { type UserPhoto } from './Types';
import { type NormalizedCrop } from './Avacrop';
import { useAlbumDraft } from './Albumdraft';
import { buildAlbumShareUrl } from './Routes';
import { useShareCopy } from './Share';
import { downloadPhotosZip } from './Zip';
import TopBar from './Topbar';
import Grid from './Grid';

interface Props {
  isOwner: boolean;
  profileAuthor: string;
  photos: UserPhoto[];
  avatarUrl: string | null;
  loading: boolean;
  currentIndex: number;
  focusPhotoId: string | null;
  onFocusHandled: () => void;
  displayedCount: number;
  uploadingPct: number | null;
  deletingId: string | null;
  deletingAll: boolean;
  savingOrder: boolean;
  settingAvatar: boolean;
  quickActionsEnabled: boolean;
  onToggleQuickActions: () => void;
  onSelectPhoto: (idx: number) => void;
  onSetAvatar: (
    photo: UserPhoto,
    silent?: boolean,
    croppedFile?: File,
    cropMeta?: NormalizedCrop
  ) => Promise<void> | void;
  onDelete: (photo: UserPhoto, silent?: boolean) => Promise<void> | void;
  onQuickSaveOrder: (ordered: UserPhoto[]) => Promise<boolean>;
  onCommitDraft: (nextPhotos: UserPhoto[], deletedPhotos: UserPhoto[]) => Promise<boolean>;
  onUploadFiles: (files: File[]) => void;
  onDeleteAll: () => void;
}

export default function Gallery(props: Props) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { copiedKey, triggerShare } = useShareCopy();
  const [zipPct, setZipPct] = useState<number | null>(null);
  const [isDraggingTile, setIsDraggingTile] = useState(false);

  const draft = useAlbumDraft({
    isOwner: props.isOwner,
    photos: props.photos,
    onCommit: props.onCommitDraft,
  });

  const handleFilesPick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = Array.from(e.target.files || []);
    e.target.value = '';
    props.onUploadFiles(raw);
  };

  const handleShareAlbum = () => {
    triggerShare(
      buildAlbumShareUrl(props.profileAuthor, 'grid'),
      `Альбом пользователя ${props.profileAuthor}`,
      'album'
    );
  };

  const handleDownloadZip = async () => {
    if (zipPct !== null || props.photos.length === 0) return;
    if (!confirm(`Скачать все фото (${props.photos.length} шт.) в архив?`)) return;

    setZipPct(0);
    await downloadPhotosZip(
      props.photos.map((p) => p.url),
      `${props.profileAuthor}_photos.zip`,
      (pct) => setZipPct(pct)
    );
    setZipPct(null);
  };

  const activePhotos = draft.editMode ? draft.draftPhotos : props.photos;
  const activeCount = activePhotos.length;
  const showQuickActions = props.quickActionsEnabled && !isDraggingTile;

  return (
    <div className="album-inner">
      <TopBar
        isOwner={props.isOwner}
        loading={props.loading}
        photosCount={activeCount}
        displayedCount={activeCount}
        viewMode="grid"
        currentIndex={props.currentIndex}
        savingOrder={props.savingOrder || props.deletingAll || draft.applying}
        editMode={draft.editMode}
        canUndo={draft.canUndo}
        canReset={draft.canReset}
        isDraggingTile={isDraggingTile}
        uploadingPct={props.uploadingPct}
        zipPct={zipPct}
        deletingAll={props.deletingAll}
        albumCopied={copiedKey === 'album'}
        onBack={() => window.history.back()}
        onCounterClick={props.onToggleQuickActions}
        onCounterLongPress={draft.enterEditMode}
        onCancelEdit={draft.cancelEditMode}
        onResetEdit={draft.resetDraft}
        onUndoEdit={draft.undoStep}
        onConfirmEdit={draft.applyDraft}
        onAddPhotos={() => fileInputRef.current?.click()}
        onDownloadZip={handleDownloadZip}
        onShareAlbum={handleShareAlbum}
        onDeleteAll={props.onDeleteAll}
      />

      {props.loading ? (
        <div className="album-empty-box">
          <p className="empty-text">Загружаем...</p>
        </div>
      ) : activePhotos.length === 0 ? (
        <div className="album-empty-box">
          <p className="empty-text">
            {draft.editMode
              ? 'Все фото убраны. Нажми галочку для сохранения или отмени.'
              : props.isOwner
              ? 'Нажми на меню сверху, чтобы добавить фото'
              : 'Фотографий пока нет'}
          </p>
        </div>
      ) : (
        <Grid
          isOwner={props.isOwner}
          profileAuthor={props.profileAuthor}
          photos={activePhotos}
          avatarUrl={props.avatarUrl}
          focusPhotoId={props.focusPhotoId}
          onFocusHandled={props.onFocusHandled}
          deletingId={draft.editMode ? draft.pendingDeleteId : props.deletingId}
          savingOrder={props.savingOrder || draft.applying}
          settingAvatar={props.settingAvatar}
          showQuickActions={showQuickActions}
          editMode={draft.editMode}
          onSelectPhoto={props.onSelectPhoto}
          onEditTapPhoto={draft.removePhotoFromDraft}
          onEditCommitOrder={draft.recordOrder}
          onSetAvatar={props.onSetAvatar}
          onDelete={props.onDelete}
          onQuickSaveOrder={props.onQuickSaveOrder}
          onDragStateChange={setIsDraggingTile}
        />
      )}

      {draft.promptOpen && (
        <div className="exit-modal-backdrop" onClick={draft.handlePromptCancel}>
          <div className="glass-box exit-modal-box" onClick={(e) => e.stopPropagation()}>
            <h3 className="box-title" style={{ marginBottom: 16, fontSize: 17 }}>
              Сохранить изменения?
            </h3>
            <div className="draft-modal-actions">
              <button
                type="button"
                className="btn-pink"
                disabled={draft.applying}
                onClick={draft.handlePromptSave}
              >
                {draft.applying ? 'Сохраняем...' : 'Да'}
              </button>
              <button
                type="button"
                className="btn-ghost"
                disabled={draft.applying}
                onClick={draft.handlePromptDiscard}
              >
                Нет
              </button>
              <button
                type="button"
                className="btn-ghost"
                disabled={draft.applying}
                onClick={draft.handlePromptCancel}
              >
                Отмена
              </button>
            </div>
          </div>
        </div>
      )}

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        style={{ display: 'none' }}
        onChange={handleFilesPick}
      />
    </div>
  );
}
