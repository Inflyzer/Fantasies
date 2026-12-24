import React, { useCallback, useRef, useState } from 'react';
import { type UserPhoto } from './ProfileHook';
import { type SortMode } from './Sort';
import { type DropZoneAction } from './Drag';
import { buildAlbumShareUrl, useShareCopy } from './Link';
import { downloadPhotosZip } from './Zip';
import {
  IconCheck,
  IconDownload,
  IconPlus,
  IconReset,
  IconShare,
  IconSort,
  IconTrash,
  IconUndo,
} from './Icons';
import Top from './Top';
import Grid from './Grid';
import Sortlist from './Sortlist';

interface Props {
  isOwner: boolean;
  profileAuthor: string;
  photos: UserPhoto[];
  avatarUrl: string | null;
  loading: boolean;
  currentIndex: number;
  displayedCount: number;
  sortMode: SortMode;
  reordering: boolean;
  dragEnabled: boolean;
  draftPhotos: UserPhoto[];
  focusPhotoId: string | null;
  hasOrderChanged: boolean;
  canUndo: boolean;
  uploadingPct: number | null;
  deletingId: string | null;
  deletingAll: boolean;
  savingOrder: boolean;
  onStartEdit: () => void;
  onCancelEdit: () => void;
  onToggleSortView: () => void;
  onSelectPhoto: (idx: number) => void;
  onMarkDelete: (photo: UserPhoto) => void;
  onSetAvatar: (photo: UserPhoto) => void;
  onDelete: (photo: UserPhoto) => void;
  onRecordStep: () => void;
  onDraftChange: (next: UserPhoto[], skipHistory?: boolean) => void;
  onQuickSaveOrder: (ordered: UserPhoto[]) => Promise<boolean>;
  onToggleDrag: () => void;
  onUndoReorder: () => void;
  onResetReorder: () => void;
  onConfirmReorder: () => void;
  onUploadFiles: (files: File[]) => void;
  onDeleteAll: () => void;
}

export default function Gallery(props: Props) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { copiedKey, triggerShare } = useShareCopy();
  const [zipPct, setZipPct] = useState<number | null>(null);
  const [isDraggingTile, setIsDraggingTile] = useState(false);
  const [hoverZone, setHoverZone] = useState<DropZoneAction>(null);

  const handleDragStateChange = useCallback((dragging: boolean, zone: DropZoneAction) => {
    setIsDraggingTile(dragging);
    setHoverZone(zone);
  }, []);

  const handleFilesPick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = Array.from(e.target.files || []);
    e.target.value = '';
    props.onUploadFiles(raw);
  };

  const handleShareAlbum = () => {
    triggerShare(
      'album',
      buildAlbumShareUrl(props.profileAuthor, 'grid'),
      `Альбом пользователя ${props.profileAuthor}`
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

  const addBtn = props.isOwner && (
    <button
      type="button"
      className="btn-pink album-bar-btn"
      disabled={props.uploadingPct !== null || props.deletingAll || props.savingOrder}
      onClick={() => fileInputRef.current?.click()}
      aria-label="Добавить"
    >
      {props.uploadingPct !== null ? (
        <span className="album-pct-label">{props.uploadingPct}%</span>
      ) : (
        <IconPlus />
      )}
    </button>
  );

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
        isDraggingTile={isDraggingTile}
        hoverZone={hoverZone}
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
          photos={props.photos}
          avatarUrl={props.avatarUrl}
          editMode={props.sortMode === 'edit'}
          dragEnabled={props.dragEnabled}
          draftPhotos={props.draftPhotos}
          deletingId={props.deletingId}
          savingOrder={props.savingOrder}
          onSelectPhoto={props.onSelectPhoto}
          onMarkDelete={props.onMarkDelete}
          onSetAvatar={props.onSetAvatar}
          onDelete={props.onDelete}
          onRecordStep={props.onRecordStep}
          onDraftChange={props.onDraftChange}
          onQuickSaveOrder={props.onQuickSaveOrder}
          onDragStateChange={handleDragStateChange}
        />
      )}

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        style={{ display: 'none' }}
        onChange={handleFilesPick}
      />

      <div className="album-bottom-bar">
        {props.reordering ? (
          <div className="album-bar-row">
            {props.sortMode !== 'list' && (
              <button
                type="button"
                className={`btn-pink album-bar-btn album-drag-toggle ${
                  props.dragEnabled ? 'is-pressed' : ''
                }`}
                disabled={props.savingOrder || props.displayedCount <= 1}
                onClick={props.onToggleDrag}
                aria-label="Перемещение фото"
              >
                <IconSort />
              </button>
            )}
            {addBtn}
            <button
              type="button"
              className="btn-ghost album-bar-btn"
              disabled={props.savingOrder || !props.canUndo}
              onClick={props.onUndoReorder}
              aria-label="Шаг назад"
            >
              <IconUndo />
            </button>
            <button
              type="button"
              className="btn-ghost album-bar-btn"
              disabled={props.savingOrder || !props.hasOrderChanged}
              onClick={props.onResetReorder}
              aria-label="Сброс"
            >
              <IconReset />
            </button>
            <button
              type="button"
              className="btn-pink album-bar-btn"
              disabled={props.savingOrder || !props.hasOrderChanged}
              onClick={props.onConfirmReorder}
              aria-label="Сохранить"
            >
              <IconCheck />
            </button>
          </div>
        ) : (
          <div className="album-bar-row">
            {props.displayedCount > 0 && (
              <button
                type="button"
                className="btn-ghost album-bar-btn"
                disabled={zipPct !== null || props.deletingAll}
                onClick={handleDownloadZip}
                aria-label="Скачать архив"
              >
                {zipPct !== null ? (
                  <span className="album-pct-label">{zipPct}%</span>
                ) : (
                  <IconDownload />
                )}
              </button>
            )}
            {addBtn}
            {props.isOwner && props.displayedCount > 0 && (
              <button
                type="button"
                className="btn-ghost album-bar-btn album-del-btn"
                disabled={
                  props.deletingAll ||
                  props.uploadingPct !== null ||
                  Boolean(props.deletingId)
                }
                onClick={props.onDeleteAll}
                aria-label="Удалить все фото"
              >
                {props.deletingAll ? (
                  <span className="album-pct-label">...</span>
                ) : (
                  <IconTrash />
                )}
              </button>
            )}
            <button
              type="button"
              className={`btn-ghost album-bar-btn ${
                copiedKey === 'album' ? 'album-copied-active' : ''
              }`}
              disabled={props.deletingAll}
              onClick={handleShareAlbum}
              aria-label="Поделиться альбомом"
            >
              {copiedKey === 'album' ? <IconCheck /> : <IconShare />}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
