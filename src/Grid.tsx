import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { type UserPhoto } from './ProfileHook';
import { useGridDrag, type DropZoneAction } from './Drag';
import Tile from './Tile';

interface Props {
  isOwner: boolean;
  photos: UserPhoto[];
  avatarUrl: string | null;
  deletingId: string | null;
  savingOrder: boolean;
  onSelectPhoto: (idx: number) => void;
  onSetAvatar: (photo: UserPhoto) => void;
  onDelete: (photo: UserPhoto) => void;
  onQuickSaveOrder: (ordered: UserPhoto[]) => Promise<boolean>;
  onDragStateChange?: (isDragging: boolean, hoverZone: DropZoneAction) => void;
}

export default function Grid({
  isOwner,
  photos,
  avatarUrl,
  deletingId,
  savingOrder,
  onSelectPhoto,
  onSetAvatar,
  onDelete,
  onQuickSaveOrder,
  onDragStateChange,
}: Props) {
  const [localOrderedPhotos, setLocalOrderedPhotos] = useState<UserPhoto[] | null>(null);

  useEffect(() => {
    setLocalOrderedPhotos(null);
  }, [photos]);

  const canLongPress = isOwner && !savingOrder;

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
      if (dropAction === 'avatar' && draggedPhoto) {
        setLocalOrderedPhotos(null);
        window.setTimeout(() => {
          onSetAvatar(draggedPhoto);
        }, 20);
        return;
      }

      if (dropAction === 'delete' && draggedPhoto) {
        setLocalOrderedPhotos(null);
        window.setTimeout(() => {
          onDelete(draggedPhoto);
        }, 20);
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

  useEffect(() => {
    onDragStateChange?.(Boolean(draggingId), hoverZone);
  }, [draggingId, hoverZone, onDragStateChange]);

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
            isAvatar={avatarUrl === photo.url}
            isDeleting={deletingId === photo.id}
            canLongPressDrag={canLongPress}
            isDragging={draggingId === photo.id}
            onTouchStart={(e) => handleTileTouchStart(e, photo)}
            onMouseDown={(e) => handleTileMouseDown(e, photo)}
            onClick={() => {
              if (suppressClickRef.current || draggingId) return;
              onSelectPhoto(idx);
            }}
          />
        ))}
      </div>

      {floating &&
        createPortal(
          <div
            className={`photo-floating-tile ${isFloatingAvatar ? 'is-avatar' : ''} ${
              hoverZone ? `over-${hoverZone}` : ''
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
