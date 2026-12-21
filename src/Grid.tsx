import React from 'react';
import { type UserPhoto } from './ProfileHook';
import { useGridDrag } from './Drag';
import Tile from './Tile';

interface Props {
  isOwner: boolean;
  photos: UserPhoto[];
  avatarUrl: string | null;
  reordering: boolean;
  draftPhotos: UserPhoto[];
  onSelectPhoto: (idx: number) => void;
  onToggleDraftAvatar?: (photo: UserPhoto) => void;
  onMarkDelete?: (photo: UserPhoto) => void;
  onDraftChange: (next: UserPhoto[]) => void;
}

export default function Grid({
  isOwner,
  photos,
  avatarUrl,
  reordering,
  draftPhotos,
  onSelectPhoto,
  onToggleDraftAvatar,
  onMarkDelete,
  onDraftChange,
}: Props) {
  const {
    draggingId,
    floating,
    suppressClickRef,
    handleTileTouchStart,
    handleTileMouseDown,
  } = useGridDrag({
    canDrag: isOwner && reordering,
    photos,
    draftPhotos,
    onDraftChange,
  });

  const displayedPhotos = reordering ? draftPhotos : photos;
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
            reordering={reordering}
            isDragging={draggingId === photo.id}
            onTouchStart={(e) => handleTileTouchStart(e, photo)}
            onMouseDown={(e) => handleTileMouseDown(e, photo)}
            onClick={() => {
              if (suppressClickRef.current) return;
              if (reordering) {
                onMarkDelete?.(photo);
                return;
              }
              onSelectPhoto(idx);
            }}
            onToggleAvatar={() => onToggleDraftAvatar?.(photo)}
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
          {floatingIndex !== -1 && (
            <span className={`photo-tile-order-badge ${isFloatingAvatar ? 'is-avatar' : ''}`}>
              {floatingIndex + 1}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
