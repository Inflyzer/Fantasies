import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { type UserPhoto } from './Types';
import { useGridDrag, type DropZoneAction } from './Gridrag';
import { buildAlbumShareUrl } from './Routes';
import { useShareCopy } from './Share';
import { copyPhotoToClipboard, downloadPhotoFile } from './Zip';
import Tile from './Tile';

interface Props {
  isOwner: boolean;
  profileAuthor: string;
  photos: UserPhoto[];
  avatarUrl: string | null;
  deletingId: string | null;
  savingOrder: boolean;
  showQuickActions: boolean;
  editMode?: boolean;
  onSelectPhoto: (idx: number) => void;
  onEditTapPhoto?: (photo: UserPhoto) => void;
  onEditCommitOrder?: (ordered: UserPhoto[]) => void;
  onSetAvatar: (photo: UserPhoto) => void;
  onDelete: (photo: UserPhoto) => void;
  onQuickSaveOrder: (ordered: UserPhoto[]) => Promise<boolean>;
  onDragStateChange?: (isDragging: boolean, hoverZone: DropZoneAction) => void;
}

export default function Grid({
  isOwner,
  profileAuthor,
  photos,
  avatarUrl,
  deletingId,
  savingOrder,
  showQuickActions,
  editMode = false,
  onSelectPhoto,
  onEditTapPhoto,
  onEditCommitOrder,
  onSetAvatar,
  onDelete,
  onQuickSaveOrder,
  onDragStateChange,
}: Props) {
  const [localOrderedPhotos, setLocalOrderedPhotos] = useState<UserPhoto[] | null>(null);
  const [copiedImgId, setCopiedImgId] = useState<string | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const copyImgTimerRef = useRef<number | null>(null);
  const { copiedKey, triggerShare } = useShareCopy();

  useEffect(() => {
    setLocalOrderedPhotos(null);
  }, [photos]);

  useEffect(() => {
    return () => {
      if (copyImgTimerRef.current !== null) window.clearTimeout(copyImgTimerRef.current);
    };
  }, []);

  const canLongPress = isOwner && !savingOrder && !deletingId;

  const {
    draggingId,
    floating,
    hoverZone,
    suppressClickRef,
    handleTileTouchStart,
    handleTileMouseDown,
  } = useGridDrag({
    canDrag: canLongPress,
    longPressDelay: 320,
    photos,
    draftPhotos: localOrderedPhotos || photos,
    onDragStart: () => {
      setLocalOrderedPhotos([...photos]);
    },
    onDraftChange: (next) => {
      setLocalOrderedPhotos(next);
    },
    onDragCommit: async (finalList, changed, dropAction, draggedPhoto) => {
      if (editMode) {
        setLocalOrderedPhotos(null);
        if (changed) {
          onEditCommitOrder?.(finalList);
        }
        return;
      }

      if (dropAction === 'avatar' && draggedPhoto) {
        setLocalOrderedPhotos(null);
        window.setTimeout(() => onSetAvatar(draggedPhoto), 20);
        return;
      }

      if (dropAction === 'delete' && draggedPhoto) {
        setLocalOrderedPhotos(null);
        window.setTimeout(() => onDelete(draggedPhoto), 20);
        return;
      }

      if (!changed) {
        setLocalOrderedPhotos(null);
        return;
      }
      setLocalOrderedPhotos(finalList);
      await onQuickSaveOrder(finalList);
    },
  });

  const effectiveHoverZone = editMode ? null : hoverZone;

  useEffect(() => {
    onDragStateChange?.(Boolean(draggingId), effectiveHoverZone);
  }, [draggingId, effectiveHoverZone, onDragStateChange]);

  const handleQuickCopy = async (photo: UserPhoto) => {
    if (suppressClickRef.current || draggingId) return;
    const ok = await copyPhotoToClipboard(photo.url);
    if (ok) {
      setCopiedImgId(photo.id);
      if (copyImgTimerRef.current !== null) window.clearTimeout(copyImgTimerRef.current);
      copyImgTimerRef.current = window.setTimeout(() => {
        setCopiedImgId((prev) => (prev === photo.id ? null : prev));
      }, 1500);
    } else {
      alert('Браузер не разрешил скопировать картинку в буфер обмена');
    }
  };

  const handleQuickDownload = async (photo: UserPhoto) => {
    if (suppressClickRef.current || draggingId || downloadingId) return;
    setDownloadingId(photo.id);
    await downloadPhotoFile(photo.url);
    setDownloadingId((prev) => (prev === photo.id ? null : prev));
  };

  const handleQuickShare = (photo: UserPhoto, idx: number) => {
    if (suppressClickRef.current || draggingId) return;
    triggerShare(
      buildAlbumShareUrl(profileAuthor, 'carousel', idx),
      `Фото пользователя ${profileAuthor}`,
      `photo_${photo.id}`
    );
  };

  const displayedPhotos = localOrderedPhotos || photos;
  const isFloatingAvatar = floating ? avatarUrl === floating.photo.url : false;
  const portalTarget = document.querySelector('.album-overlay') || document.body;

  return (
    <div className={`album-grid-scroll ${draggingId ? 'is-dragging' : ''}`}>
      <div className="photo-grid">
        {displayedPhotos.map((photo, idx) => (
          <Tile
            key={photo.id}
            photo={photo}
            index={idx}
            isAvatar={avatarUrl === photo.url}
            isDeleting={deletingId === photo.id}
            showQuickActions={showQuickActions}
            isOwner={isOwner}
            isCopiedImg={copiedImgId === photo.id}
            isCopiedLink={copiedKey === `photo_${photo.id}`}
            isDownloading={downloadingId === photo.id}
            canLongPressDrag={canLongPress}
            isDragging={draggingId === photo.id}
            onTouchStart={(e) => handleTileTouchStart(e, photo)}
            onMouseDown={(e) => handleTileMouseDown(e, photo)}
            onClick={() => {
              if (suppressClickRef.current || draggingId) return;
              if (editMode) {
                onEditTapPhoto?.(photo);
              } else {
                onSelectPhoto(idx);
              }
            }}
            onQuickAvatar={() => {
              if (suppressClickRef.current || draggingId) return;
              onSetAvatar(photo);
            }}
            onQuickCopy={() => handleQuickCopy(photo)}
            onQuickDownload={() => handleQuickDownload(photo)}
            onQuickShare={() => handleQuickShare(photo, idx)}
          />
        ))}
      </div>

      {floating &&
        createPortal(
          <div
            className={`photo-floating-tile ${isFloatingAvatar ? 'is-avatar' : ''} ${
              effectiveHoverZone ? `over-${effectiveHoverZone}` : ''
            }`}
            style={{
              width: floating.width,
              height: floating.height,
              left: floating.left,
              top: floating.top,
              transform: `translate3d(${floating.dx}px, ${floating.dy}px, 0) scale(1.24)`,
            }}
          >
            <img src={floating.photo.url} alt="" draggable={false} />
          </div>,
          portalTarget
        )}
    </div>
  );
}
