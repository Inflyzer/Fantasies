import React, { useEffect, useState } from 'react';
import { type UserPhoto } from './ProfileHook';
import { shareLink } from './Link';
import { downloadPhotoFile } from './AlbumBar';
import { useGridDrag } from './Drag';
import Tile from './Tile';

interface Props {
  isOwner: boolean;
  profileAuthor: string;
  photos: UserPhoto[];
  avatarUrl: string | null;
  deleteMode?: boolean;
  quickDeleteMode?: boolean;
  selectedDeleteIds?: string[];
  buttonsVisible: boolean;
  draftPhotos: UserPhoto[];
  deletingId: string | null;
  settingAvatar: boolean;
  onSelectPhoto: (idx: number) => void;
  onToggleDeleteSelect?: (photo: UserPhoto) => void;
  onSetAvatar: (photo: UserPhoto) => void;
  onDelete: (photo: UserPhoto) => void;
  onMarkDelete: (photo: UserPhoto) => void;
  onDraftChange: (next: UserPhoto[]) => void;
}

export default function Grid({
  isOwner,
  profileAuthor,
  photos,
  avatarUrl,
  deleteMode = false,
  quickDeleteMode = false,
  selectedDeleteIds = [],
  buttonsVisible,
  draftPhotos,
  deletingId,
  settingAvatar,
  onSelectPhoto,
  onToggleDeleteSelect,
  onSetAvatar,
  onDelete,
  onMarkDelete,
  onDraftChange,
}: Props) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [removingIds, setRemovingIds] = useState<Set<string>>(new Set());

  const isAnyDeleteMode = deleteMode || quickDeleteMode;

  useEffect(() => {
    if (isAnyDeleteMode) {
      setRemovingIds(new Set());
    }
  }, [isAnyDeleteMode]);

  const {
    draggingId,
    floating,
    suppressClickRef,
    captureRects,
    handleTileTouchStart,
    handleTileMouseDown,
  } = useGridDrag({
    canDrag: isOwner && isAnyDeleteMode,
    photos,
    draftPhotos,
    onDraftChange,
  });

  const handleAnimatedQuickDelete = (photo: UserPhoto) => {
    if (removingIds.has(photo.id)) return;
    setRemovingIds((prev) => new Set(prev).add(photo.id));

    window.setTimeout(() => {
      captureRects();
      onMarkDelete(photo);
      setRemovingIds((prev) => {
        const next = new Set(prev);
        next.delete(photo.id);
        return next;
      });
    }, 180);
  };

  const handleDownload = async (photo: UserPhoto) => {
    if (downloadingId) return;
    setDownloadingId(photo.id);
    await downloadPhotoFile(photo.url);
    setDownloadingId(null);
  };

  const handleShare = (photo: UserPhoto, idx: number) => {
    const base = window.location.origin + window.location.pathname;
    const params = new URLSearchParams();
    params.set('u', profileAuthor);
    params.set('album', 'carousel');
    if (idx > 0) params.set('idx', String(idx));
    const url = `${base}#${params.toString()}`;

    shareLink(url, `Фото пользователя ${profileAuthor}`, () => {
      setCopiedId(photo.id);
      setTimeout(() => setCopiedId((prev) => (prev === photo.id ? null : prev)), 2000);
    });
  };

  const displayedPhotos = isAnyDeleteMode ? draftPhotos : photos;
  const selectedDeleteSet = new Set(selectedDeleteIds);
  const isFloatingAvatar = floating ? avatarUrl === floating.photo.url : false;
  const isFloatingSelectedDelete =
    floating && deleteMode ? selectedDeleteSet.has(floating.photo.id) : false;
  const floatingIndex = floating
    ? displayedPhotos.findIndex((p) => p.id === floating.photo.id)
    : -1;

  return (
    <div className={`album-grid-scroll ${draggingId ? 'is-dragging' : ''}`}>
      <div className="photo-grid">
        {displayedPhotos.map((photo, idx) => (
          <Tile
            key={photo.id}
            photo={photo}
            index={idx}
            isOwner={isOwner}
            isAvatar={avatarUrl === photo.url}
            isCopied={copiedId === photo.id}
            isDownloading={downloadingId === photo.id}
            isDeleting={deletingId === photo.id || removingIds.has(photo.id)}
            settingAvatar={settingAvatar}
            deleteMode={deleteMode}
            quickDeleteMode={quickDeleteMode}
            isSelectedForDelete={deleteMode && selectedDeleteSet.has(photo.id)}
            showButtons={buttonsVisible}
            isDragging={draggingId === photo.id}
            onTouchStart={(e) => handleTileTouchStart(e, photo)}
            onMouseDown={(e) => handleTileMouseDown(e, photo)}
            onClick={() => {
              if (suppressClickRef.current) return;
              if (deleteMode) {
                onToggleDeleteSelect?.(photo);
                return;
              }
              if (quickDeleteMode) {
                handleAnimatedQuickDelete(photo);
                return;
              }
              onSelectPhoto(idx);
            }}
            onSetAvatar={() => onSetAvatar(photo)}
            onDelete={() => onDelete(photo)}
            onDownload={() => handleDownload(photo)}
            onShare={() => handleShare(photo, idx)}
          />
        ))}
      </div>

      {floating && (
        <div
          className={`photo-floating-tile ${
            isFloatingAvatar && !isFloatingSelectedDelete ? 'is-avatar' : ''
          } ${isFloatingSelectedDelete ? 'is-selected-delete' : ''}`}
          style={{
            width: floating.width,
            height: floating.height,
            left: floating.left,
            top: floating.top,
            transform: `translate3d(${floating.dx}px, ${floating.dy}px, 0) scale(1.18)`,
          }}
        >
          <img src={floating.photo.url} alt="" draggable={false} />
          {buttonsVisible && floatingIndex !== -1 && (
            <span
              className={`photo-tile-btn pos-tl photo-tile-num ${
                isFloatingAvatar ? 'avatar-active' : ''
              }`}
            >
              {floatingIndex + 1}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
