import React from 'react';
import { type UserPhoto } from './ProfileHook';

interface Props {
  photo: UserPhoto;
  isAvatar: boolean;
  isDeleting: boolean;
  editMode?: boolean;
  quickDeleteMode?: boolean;
  canLongPressDrag?: boolean;
  isDragging: boolean;
  onTouchStart: (e: React.TouchEvent) => void;
  onMouseDown: (e: React.MouseEvent) => void;
  onClick: (e: React.MouseEvent<HTMLDivElement>) => void;
}

export default function Tile({
  photo,
  isAvatar,
  isDeleting,
  quickDeleteMode = false,
  canLongPressDrag = false,
  isDragging,
  onTouchStart,
  onMouseDown,
  onClick,
}: Props) {
  return (
    <div
      data-photo-id={photo.id}
      className={`photo-grid-item ${isAvatar ? 'is-avatar' : ''} ${
        quickDeleteMode ? 'is-reordering is-quick-delete-mode' : ''
      } ${canLongPressDrag ? 'is-long-press-draggable' : ''} ${
        isDragging ? 'is-dragging-tile' : ''
      } ${isDeleting ? 'is-removing-tile' : ''}`}
      onTouchStart={onTouchStart}
      onMouseDown={onMouseDown}
      onContextMenu={(e) => e.preventDefault()}
      onClick={onClick}
    >
      <img src={photo.url} alt="" loading="lazy" decoding="async" draggable={false} />
    </div>
  );
}
