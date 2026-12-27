import React from 'react';
import { type UserPhoto } from './Types';
import { IconCheck } from './Navicons';
import { IconCopy, IconDownload, IconShare } from './Acticons';

interface Props {
  photo: UserPhoto;
  index: number;
  isAvatar: boolean;
  isDeleting: boolean;
  showQuickActions: boolean;
  isOwner: boolean;
  isCopiedImg: boolean;
  isCopiedLink: boolean;
  isDownloading: boolean;
  canLongPressDrag?: boolean;
  isDragging: boolean;
  onTouchStart: (e: React.TouchEvent) => void;
  onMouseDown: (e: React.MouseEvent) => void;
  onClick: (e: React.MouseEvent<HTMLDivElement>) => void;
  onQuickMakeFirst: () => void;
  onQuickCopy: () => void;
  onQuickDownload: () => void;
  onQuickShare: () => void;
}

export default function Tile({
  photo,
  index,
  isAvatar,
  isDeleting,
  showQuickActions,
  isOwner,
  isCopiedImg,
  isCopiedLink,
  isDownloading,
  canLongPressDrag = false,
  isDragging,
  onTouchStart,
  onMouseDown,
  onClick,
  onQuickMakeFirst,
  onQuickCopy,
  onQuickDownload,
  onQuickShare,
}: Props) {
  const handleActionClick = (e: React.MouseEvent, fn: () => void) => {
    e.stopPropagation();
    if (isDragging) return;
    fn();
  };

  const canMakeFirst = isOwner && index > 0;

  return (
    <div
      data-photo-id={photo.id}
      className={`photo-grid-item ${isAvatar ? 'is-avatar' : ''} ${
        canLongPressDrag ? 'is-long-press-draggable' : ''
      } ${isDragging ? 'is-dragging-tile' : ''} ${isDeleting ? 'is-removing-tile' : ''}`}
      onTouchStart={onTouchStart}
      onMouseDown={onMouseDown}
      onContextMenu={(e) => e.preventDefault()}
      onClick={onClick}
    >
      <img src={photo.url} alt="" loading="lazy" decoding="async" draggable={false} />

      {showQuickActions && (
        <>
          <button
            type="button"
            className={`photo-corner-btn pos-tl ${isAvatar ? 'is-avatar-active' : ''} ${
              !canMakeFirst ? 'is-readonly' : ''
            }`}
            onContextMenu={(e) => e.preventDefault()}
            onClick={(e) => {
              e.stopPropagation();
              if (!canMakeFirst || isDragging) return;
              onQuickMakeFirst();
            }}
            aria-label={canMakeFirst ? 'Сделать первой' : `Фото №${index + 1}`}
          >
            {index + 1}
          </button>

          <button
            type="button"
            className="photo-corner-btn pos-tr"
            onContextMenu={(e) => e.preventDefault()}
            onClick={(e) => handleActionClick(e, onQuickCopy)}
            aria-label="Копировать фото"
          >
            {isCopiedImg ? <IconCheck /> : <IconCopy />}
          </button>

          <button
            type="button"
            className="photo-corner-btn pos-bl"
            disabled={isDownloading}
            onContextMenu={(e) => e.preventDefault()}
            onClick={(e) => handleActionClick(e, onQuickDownload)}
            aria-label="Скачать фото"
          >
            {isDownloading ? <span className="photo-corner-dots">...</span> : <IconDownload />}
          </button>

          <button
            type="button"
            className="photo-corner-btn pos-br"
            onContextMenu={(e) => e.preventDefault()}
            onClick={(e) => handleActionClick(e, onQuickShare)}
            aria-label="Поделиться фото"
          >
            {isCopiedLink ? <IconCheck /> : <IconShare />}
          </button>
        </>
      )}
    </div>
  );
}
