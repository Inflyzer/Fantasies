import React from 'react';
import { type UserPhoto } from './ProfileHook';

interface Props {
  photo: UserPhoto;
  index: number;
  isOwner: boolean;
  isAvatar: boolean;
  reordering: boolean;
  isDragging: boolean;
  onTouchStart: (e: React.TouchEvent) => void;
  onMouseDown: (e: React.MouseEvent) => void;
  onClick: () => void;
  onToggleAvatar?: () => void;
}

export default function Tile({
  photo,
  index,
  isOwner,
  isAvatar,
  reordering,
  isDragging,
  onTouchStart,
  onMouseDown,
  onClick,
  onToggleAvatar,
}: Props) {
  return (
    <div
      data-photo-id={photo.id}
      className={`photo-grid-item ${isAvatar ? 'is-avatar' : ''} ${
        reordering ? 'is-reordering' : ''
      } ${isDragging ? 'is-dragging-tile' : ''}`}
      onTouchStart={onTouchStart}
      onMouseDown={onMouseDown}
      onContextMenu={(e) => e.preventDefault()}
      onClick={onClick}
    >
      <img src={photo.url} alt="" loading="lazy" draggable={false} />

      {reordering && (
        <button
          type="button"
          className={`photo-tile-order-badge ${isAvatar ? 'is-avatar' : ''}`}
          onTouchStart={(e) => e.stopPropagation()}
          onMouseDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            onToggleAvatar?.();
          }}
          aria-label="Выбрать аватаром"
        >
          {index + 1}
        </button>
      )}
    </div>
  );
}
