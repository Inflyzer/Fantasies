import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { type UserPhoto } from './ProfileHook';
import { useGridDrag, type DropZoneAction } from './Drag';
import Tile from './Tile';

interface Props {
  isOwner: boolean;
  photos: UserPhoto[];
  avatarUrl: string | null;
  editMode: boolean;
  dragEnabled: boolean;
  draftPhotos: UserPhoto[];
  deletingId: string | null;
  savingOrder: boolean;
  onSelectPhoto: (idx: number) => void;
  onMarkDelete: (photo: UserPhoto) => void;
  onSetAvatar: (photo: UserPhoto) => void;
  onDelete: (photo: UserPhoto) => void;
  onRecordStep: () => void;
  onDraftChange: (next: UserPhoto[], skipHistory?: boolean) => void;
  onQuickSaveOrder: (ordered: UserPhoto[]) => Promise<boolean>;
  onDragStateChange?: (isDragging: boolean, hoverZone: DropZoneAction) => void;
}

export default function Grid({
  isOwner,
  photos,
  avatarUrl,
  editMode,
  dragEnabled,
  draftPhotos,
  deletingId,
  savingOrder,
  onSelectPhoto,
  onMarkDelete,
  onSetAvatar,
  onDelete,
  onRecordStep,
  onDraftChange,
  onQuickSaveOrder,
  onDragStateChange,
}: Props) {
  const [removingIds, setRemovingIds] = useState<Set<string>>(new Set());
  const [localOrderedPhotos, setLocalOrderedPhotos] = useState<UserPhoto[] | null>(null);
  const dragRecordedRef = useRef(false);

  useEffect(() => {
    if (editMode) {
      setRemovingIds(new Set());
      setLocalOrderedPhotos(null);
    }
  }, [editMode]);

  useEffect(() => {
    setLocalOrderedPhotos(null);
  }, [photos]);

  const isLongPressMode = isOwner && !editMode && !savingOrder;
  const isEditDragMode = isOwner && editMode && dragEnabled && !savingOrder;

  const {
    draggingId,
    floating,
    hoverZone,
    suppressClickRef,
    captureRects,
    handleTileTouchStart,
    handleTileMouseDown,
  } = useGridDrag({
    canDrag: isEditDragMode || isLongPressMode,
    longPressDelay: isLongPressMode ? 320 : 0,
    photos,
    draftPhotos: editMode ? draftPhotos : localOrderedPhotos || photos,
    onDragStart: () => {
      if (!editMode) {
        setLocalOrderedPhotos([...photos]);
      }
    },
    onDraftChange: (next) => {
      if (!editMode) {
        setLocalOrderedPhotos(next);
        return;
      }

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
    onDragCommit: async (finalList, changed, dropAction, draggedPhoto) => {
      if (dropAction === 'avatar' && draggedPhoto) {
        if (!editMode) setLocalOrderedPhotos(null);
        window.setTimeout(() => {
          onSetAvatar(draggedPhoto);
        }, 20);
        return;
      }

      if (dropAction === 'delete' && draggedPhoto) {
        if (!editMode) setLocalOrderedPhotos(null);
        window.setTimeout(() => {
          onDelete(draggedPhoto);
        }, 20);
        return;
      }

      if (editMode) return;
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

  const displayedPhotos = editMode ? draftPhotos : localOrderedPhotos || photos;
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
            isDeleting={deletingId === photo.id || removingIds.has(photo.id)}
            editMode={editMode}
            quickDeleteMode={editMode && dragEnabled}
            canLongPressDrag={isLongPressMode}
            isDragging={draggingId === photo.id}
            onTouchStart={(e) => handleTileTouchStart(e, photo)}
            onMouseDown={(e) => handleTileMouseDown(e, photo)}
            onClick={() => {
              if (suppressClickRef.current || draggingId) return;
              if (editMode) {
                handleAnimatedQuickDelete(photo);
                return;
              }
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
