import React, { useEffect, useRef, useState } from 'react';
import { type UserPhoto } from './ProfileHook';
import { buildAlbumShareUrl, useShareCopy } from './Link';
import { downloadPhotoFile } from './AlbumBar';
import { useGridDrag } from './Drag';
import Tile from './Tile';

interface Props {
  isOwner: boolean;
  profileAuthor: string;
  photos: UserPhoto[];
  avatarUrl: string | null;
  editMode: boolean;
  dragEnabled: boolean;
  buttonsVisible: boolean;
  draftPhotos: UserPhoto[];
  deletingId: string | null;
  settingAvatar: boolean;
  onSelectPhoto: (idx: number) => void;
  onMarkDelete: (photo: UserPhoto) => void;
  onSetAvatar: (photo: UserPhoto) => void;
  onDelete: (photo: UserPhoto) => void;
  onRecordStep: () => void;
  onDraftChange: (next: UserPhoto[], skipHistory?: boolean) => void;
}

export default function Grid({
  isOwner,
  profileAuthor,
  photos,
  avatarUrl,
  editMode,
  dragEnabled,
  buttonsVisible,
  draftPhotos,
  deletingId,
  settingAvatar,
  onSelectPhoto,
  onMarkDelete,
  onSetAvatar,
  onDelete,
  onRecordStep,
  onDraftChange,
}: Props) {
  const { isCopied, triggerShare } = useShareCopy();
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [removingIds, setRemovingIds] = useState<Set<string>>(new Set());
  const dragRecordedRef = useRef(false);

  useEffect(() => {
    if (editMode) {
      setRemovingIds(new Set());
    }
  }, [editMode]);

  const {
    draggingId,
    floating,
    suppressClickRef,
    captureRects,
    handleTileTouchStart,
    handleTileMouseDown,
  } = useGridDrag({
    canDrag: isOwner && editMode && dragEnabled,
    photos,
    draftPhotos,
    onDraftChange: (next) => {
      const curList = draftPhotos.length > 0 ? draftPhotos : photos;
      const isActuallyChanged =
        next.length !== curList.length || next.some((p, i) => p.id !== curList[i]?.id);
      if (!isActuallyChanged) return;

      if (!dragRecordedRef.current) {
        dragRecordedRef.current = true;
        onRecordStep();
      }
      onDraftChange(next, true);
    },
  });

  useEffect(() => {
    if (!draggingId) {
      dragRecordedRef.current = false;
    }
  }, [draggingId]);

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
    triggerShare(
      buildAlbumShareUrl(profileAuthor, 'carousel', idx),
      `Фото пользователя ${profileAuthor}`,
      photo.id
    );
  };

  const displayedPhotos = editMode ? draftPhotos : photos;
  const isFloatingAvatar = floating ? avatarUrl === floating.photo.url : false;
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
            isCopied={isCopied(photo.id)}
            isDownloading={downloadingId === photo.id}
            isDeleting={deletingId === photo.id || removingIds.has(photo.id)}
            settingAvatar={settingAvatar}
            editMode={editMode}
            quickDeleteMode={editMode && dragEnabled}
            showButtons={buttonsVisible}
            isDragging={draggingId === photo.id}
            onTouchStart={(e) => handleTileTouchStart(e, photo)}
            onMouseDown={(e) => handleTileMouseDown(e, photo)}
            onClick={() => {
              if (suppressClickRef.current) return;
              if (editMode) {
                handleAnimatedQuickDelete(photo);
                return;
              }
              onSelectPhoto(idx);
            }}
            onSetAvatar={() => {
              if (suppressClickRef.current) return;
              onSetAvatar(photo);
            }}
            onDelete={() => {
              if (suppressClickRef.current) return;
              onDelete(photo);
            }}
            onDownload={() => {
              if (suppressClickRef.current) return;
              handleDownload(photo);
            }}
            onShare={() => {
              if (suppressClickRef.current) return;
              handleShare(photo, idx);
            }}
          />
        ))}
      </div>

      {floating && (
        <div
          className={`photo-floating-tile ${isFloatingAvatar ? 'is-avatar' : ''}`}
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
