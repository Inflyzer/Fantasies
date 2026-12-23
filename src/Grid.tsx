import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { type UserPhoto } from './ProfileHook';
import { shareLink } from './Link';
import { downloadPhotoFile } from './AlbumBar';
import { useGridDrag } from './Drag';
import { type OriginRect } from './Flow';
import { notifyFlightTargetMounted } from './Flight';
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
  onSelectPhoto: (idx: number, originRect: OriginRect | null) => void;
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
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [removingIds, setRemovingIds] = useState<Set<string>>(new Set());
  const dragRecordedRef = useRef(false);
  const gridRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (!gridRef.current) return;
    const targets = gridRef.current.querySelectorAll('[data-flight-id]');
    targets.forEach((el) => {
      const id = el.getAttribute('data-flight-id');
      if (id) notifyFlightTargetMounted(id, el as HTMLElement);
    });
  });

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

  const displayedPhotos = editMode ? draftPhotos : photos;
  const isFloatingAvatar = floating ? avatarUrl === floating.photo.url : false;
  const floatingIndex = floating
    ? displayedPhotos.findIndex((p) => p.id === floating.photo.id)
    : -1;

  return (
    <div ref={gridRef} className={`album-grid-scroll ${draggingId ? 'is-dragging' : ''}`}>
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
              const el = document.querySelector(`[data-photo-id="${photo.id}"]`) as HTMLElement | null;
              const rect = el ? el.getBoundingClientRect() : null;
              onSelectPhoto(
                idx,
                rect
                  ? { left: rect.left, top: rect.top, width: rect.width, height: rect.height }
                  : null
              );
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
