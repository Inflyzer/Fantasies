import React, { useState } from 'react';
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
  toolsActive: boolean;
  reordering: boolean;
  deleteMode?: boolean;
  draftPhotos: UserPhoto[];
  deletingId: string | null;
  settingAvatar: boolean;
  onSelectPhoto: (idx: number) => void;
  onStartReorder: () => void;
  onSetAvatar: (photo: UserPhoto) => void;
  onDeletePhoto: (photo: UserPhoto) => void;
  onDraftChange: (next: UserPhoto[]) => void;
}

export default function Grid({
  isOwner,
  profileAuthor,
  photos,
  avatarUrl,
  toolsActive,
  reordering,
  deleteMode = false,
  draftPhotos,
  deletingId,
  settingAvatar,
  onSelectPhoto,
  onStartReorder,
  onSetAvatar,
  onDeletePhoto,
  onDraftChange,
}: Props) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const {
    draggingId,
    floating,
    suppressClickRef,
    handleTileTouchStart,
    handleTileMouseDown,
  } = useGridDrag({
    isOwner,
    photos,
    reordering,
    draftPhotos,
    onStartReorder,
    onDraftChange,
  });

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

  const displayedPhotos =
    reordering && draftPhotos.length > 0 ? draftPhotos : photos;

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
            isCopied={copiedId === photo.id}
            isDownloading={downloadingId === photo.id}
            isDeleting={deletingId === photo.id}
            settingAvatar={settingAvatar}
            toolsActive={toolsActive}
            reordering={reordering}
            isDragging={draggingId === photo.id}
            onTouchStart={(e) => handleTileTouchStart(e, photo.id)}
            onMouseDown={(e) => handleTileMouseDown(e, photo.id)}
            onClick={() => {
              if (suppressClickRef.current) return;
              if (reordering) {
                if (deleteMode) onDeletePhoto(photo);
                return;
              }
              onSelectPhoto(idx);
            }}
            onDownload={() => handleDownload(photo)}
            onShare={() => handleShare(photo, idx)}
            onSetAvatar={() => onSetAvatar(photo)}
            onDelete={() => onDeletePhoto(photo)}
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
            <span className="photo-tile-order-badge">{floatingIndex + 1}</span>
          )}
        </div>
      )}
    </div>
  );
}
