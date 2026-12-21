import React from 'react';
import { type UserPhoto } from './ProfileHook';

interface Props {
  photo: UserPhoto;
  index: number;
  isOwner: boolean;
  isAvatar: boolean;
  isCopied: boolean;
  isDownloading: boolean;
  isDeleting: boolean;
  settingAvatar: boolean;
  editMode: boolean;
  deleteMode?: boolean;
  quickDeleteMode?: boolean;
  isSelectedForDelete?: boolean;
  showButtons: boolean;
  isDragging: boolean;
  onTouchStart: (e: React.TouchEvent) => void;
  onMouseDown: (e: React.MouseEvent) => void;
  onClick: () => void;
  onSetAvatar: () => void;
  onDelete: () => void;
  onDownload: () => void;
  onShare: () => void;
}

export default function Tile({
  photo,
  index,
  isOwner,
  isAvatar,
  isCopied,
  isDownloading,
  isDeleting,
  settingAvatar,
  editMode,
  deleteMode = false,
  quickDeleteMode = false,
  isSelectedForDelete = false,
  showButtons,
  isDragging,
  onTouchStart,
  onMouseDown,
  onClick,
  onSetAvatar,
  onDelete,
  onDownload,
  onShare,
}: Props) {
  const canGrab = editMode || deleteMode || quickDeleteMode;

  return (
    <div
      data-photo-id={photo.id}
      className={`photo-grid-item ${isAvatar && !isSelectedForDelete ? 'is-avatar' : ''} ${
        canGrab ? 'is-reordering' : ''
      } ${deleteMode ? 'is-delete-mode' : ''} ${
        quickDeleteMode ? 'is-quick-delete-mode' : ''
      } ${isSelectedForDelete ? 'is-selected-delete' : ''} ${
        isDragging ? 'is-dragging-tile' : ''
      } ${isDeleting ? 'is-removing-tile' : ''}`}
      onTouchStart={onTouchStart}
      onMouseDown={onMouseDown}
      onContextMenu={(e) => e.preventDefault()}
      onClick={onClick}
    >
      <img src={photo.url} alt="" loading="lazy" draggable={false} />

      {editMode && showButtons && (
        <>
          <button
            type="button"
            className={`photo-tile-btn pos-tl photo-tile-num ${isAvatar ? 'avatar-active' : ''}`}
            disabled={!isOwner || settingAvatar}
            onTouchStart={(e) => e.stopPropagation()}
            onMouseDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              onSetAvatar();
            }}
            aria-label="Сделать аватаркой"
          >
            {index + 1}
          </button>

          {isOwner && (
            <button
              type="button"
              className="photo-tile-btn pos-tr del"
              disabled={isDeleting}
              onTouchStart={(e) => e.stopPropagation()}
              onMouseDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                onDelete();
              }}
              aria-label="Удалить"
            >
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="3 6 5 6 21 6" />
                <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                <path d="M10 11v6M14 11v6" />
              </svg>
            </button>
          )}

          <button
            type="button"
            className="photo-tile-btn pos-bl"
            disabled={isDownloading}
            onTouchStart={(e) => e.stopPropagation()}
            onMouseDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              onDownload();
            }}
            aria-label="Скачать"
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="7 10 12 15 17 10" />
              <line x1="12" y1="15" x2="12" y2="3" />
            </svg>
          </button>

          <button
            type="button"
            className={`photo-tile-btn pos-br ${isCopied ? 'copied' : ''}`}
            onTouchStart={(e) => e.stopPropagation()}
            onMouseDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              onShare();
            }}
            aria-label="Поделиться"
          >
            {isCopied ? (
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="20 6 9 17 4 12" />
              </svg>
            ) : (
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                <line x1="7" y1="17" x2="17" y2="7" />
                <polyline points="7 7 17 7 17 17" />
              </svg>
            )}
          </button>
        </>
      )}
    </div>
  );
}
