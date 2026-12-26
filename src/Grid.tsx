import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { type UserPhoto } from './Types';
import { useGridDrag, triggerPhotoDragHaptic, type DropZoneAction } from './Gridrag';
import { buildAlbumShareUrl } from './Routes';
import { useShareCopy } from './Share';
import { copyPhotoToClipboard, downloadPhotoFile } from './Zip';
import { useDismissibleMenu } from './Dismiss';
import DropMenu from './Dropmenu';
import Tile from './Tile';

interface Props {
  isOwner: boolean;
  profileAuthor: string;
  photos: UserPhoto[];
  avatarUrl: string | null;
  deletingId: string | null;
  savingOrder: boolean;
  showQuickActions: boolean;
  onSelectPhoto: (idx: number) => void;
  onSetAvatar: (photo: UserPhoto) => void;
  onMakeFirst: (idx: number) => void;
  onDelete: (photo: UserPhoto) => void;
  onQuickSaveOrder: (ordered: UserPhoto[]) => Promise<boolean>;
  onDragStateChange?: (isDragging: boolean, hoverZone: DropZoneAction) => void;
}

interface PhotoContextMenuState {
  photo: UserPhoto;
  index: number;
  top: number;
  left?: number;
  right?: number;
  active: boolean;
}

function calcMenuPosition(rect: DOMRect, itemCount: number): { top: number; left?: number; right?: number } {
  const menuW = 220;
  const estHeight = itemCount * 45 + 6;
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const tabbarH = 66;

  const spaceBelow = vh - tabbarH - rect.bottom;
  const spaceAbove = rect.top - 48;

  let top: number;
  if (spaceBelow >= estHeight + 8) {
    top = rect.bottom + 6;
  } else if (spaceAbove >= estHeight + 8) {
    top = rect.top - estHeight - 6;
  } else {
    top = Math.max(50, Math.min(vh - tabbarH - estHeight - 6, rect.top));
  }

  const centerX = rect.left + rect.width / 2;
  if (centerX <= vw / 2) {
    const left = Math.max(8, Math.min(vw - menuW - 8, rect.left));
    return { top, left };
  }
  const right = Math.max(8, Math.min(vw - menuW - 8, vw - rect.right));
  return { top, right };
}

export default function Grid({
  isOwner,
  profileAuthor,
  photos,
  avatarUrl,
  deletingId,
  savingOrder,
  showQuickActions,
  onSelectPhoto,
  onSetAvatar,
  onMakeFirst,
  onDelete,
  onQuickSaveOrder,
  onDragStateChange,
}: Props) {
  const [localOrderedPhotos, setLocalOrderedPhotos] = useState<UserPhoto[] | null>(null);
  const [copiedImgId, setCopiedImgId] = useState<string | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [ctxMenu, setCtxMenu] = useState<PhotoContextMenuState | null>(null);
  const copyImgTimerRef = useRef<number | null>(null);
  const guestHoldTimerRef = useRef<number | null>(null);
  const guestStartRef = useRef<{ x: number; y: number } | null>(null);
  const guestSuppressClickRef = useRef(false);
  const { copiedKey, triggerShare } = useShareCopy();

  useEffect(() => {
    setLocalOrderedPhotos(null);
  }, [photos]);

  useEffect(() => {
    return () => {
      if (copyImgTimerRef.current !== null) window.clearTimeout(copyImgTimerRef.current);
      if (guestHoldTimerRef.current !== null) window.clearTimeout(guestHoldTimerRef.current);
    };
  }, []);

  useDismissibleMenu(Boolean(ctxMenu && ctxMenu.active), () => setCtxMenu(null));

  const canLongPress = isOwner && !savingOrder;
  const displayedPhotos = localOrderedPhotos || photos;

  const openPhotoMenuAtRect = (photo: UserPhoto, rect: DOMRect, active: boolean) => {
    const idx = displayedPhotos.findIndex((p) => p.id === photo.id);
    if (idx === -1) return;
    const itemCount = isOwner ? (displayedPhotos.length > 1 ? 6 : 5) : displayedPhotos.length > 1 ? 4 : 3;
    const pos = calcMenuPosition(rect, itemCount);
    setCtxMenu({
      photo,
      index: idx,
      active,
      ...pos,
    });
  };

  const {
    draggingId,
    floating,
    hoverZone,
    suppressClickRef,
    handleTileTouchStart,
    handleTileMouseDown,
  } = useGridDrag({
    canDrag: canLongPress,
    longPressDelay: 300,
    photos,
    draftPhotos: localOrderedPhotos || photos,
    onDragStart: (photo, rect) => {
      setLocalOrderedPhotos([...photos]);
      openPhotoMenuAtRect(photo, rect, false);
    },
    onDragMoveStart: () => {
      setCtxMenu(null);
    },
    onDraftChange: (next) => {
      setLocalOrderedPhotos(next);
    },
    onDragCommit: async (finalList, changed, dropAction, draggedPhoto, didMove) => {
      if (!didMove) {
        setLocalOrderedPhotos(null);
        setCtxMenu((prev) => (prev ? { ...prev, active: true } : null));
        return;
      }

      setCtxMenu(null);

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

  useEffect(() => {
    onDragStateChange?.(Boolean(draggingId), hoverZone);
  }, [draggingId, hoverZone, onDragStateChange]);

  const clearGuestHold = () => {
    if (guestHoldTimerRef.current !== null) {
      window.clearTimeout(guestHoldTimerRef.current);
      guestHoldTimerRef.current = null;
    }
  };

  const beginGuestHold = (clientX: number, clientY: number, photo: UserPhoto, tileEl: HTMLElement) => {
    clearGuestHold();
    guestStartRef.current = { x: clientX, y: clientY };
    const rect = tileEl.getBoundingClientRect();

    guestHoldTimerRef.current = window.setTimeout(() => {
      guestHoldTimerRef.current = null;
      guestSuppressClickRef.current = true;
      triggerPhotoDragHaptic();
      openPhotoMenuAtRect(photo, rect, false);
    }, 300);
  };

  useEffect(() => {
    if (canLongPress) return;

    const handleMove = (x: number, y: number) => {
      if (!guestStartRef.current) return;
      if (Math.hypot(x - guestStartRef.current.x, y - guestStartRef.current.y) >= 8) {
        clearGuestHold();
        guestStartRef.current = null;
        setCtxMenu((prev) => (prev && !prev.active ? null : prev));
      }
    };

    const onTouchMove = (e: TouchEvent) => {
      const t = e.touches[0];
      if (t) handleMove(t.clientX, t.clientY);
    };
    const onMouseMove = (e: MouseEvent) => handleMove(e.clientX, e.clientY);

    const onEnd = () => {
      clearGuestHold();
      guestStartRef.current = null;
      setCtxMenu((prev) => (prev && !prev.active ? { ...prev, active: true } : prev));
      window.setTimeout(() => {
        guestSuppressClickRef.current = false;
      }, 160);
    };

    document.addEventListener('touchmove', onTouchMove, { passive: true });
    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('touchend', onEnd);
    document.addEventListener('touchcancel', onEnd);
    document.addEventListener('mouseup', onEnd);

    return () => {
      clearGuestHold();
      document.removeEventListener('touchmove', onTouchMove);
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('touchend', onEnd);
      document.removeEventListener('touchcancel', onEnd);
      document.removeEventListener('mouseup', onEnd);
    };
  }, [canLongPress]);

  const isFloatingAvatar = floating ? avatarUrl === floating.photo.url : false;
  const portalTarget = document.querySelector('.album-overlay') || document.body;

  const handleQuickCopy = async (photo: UserPhoto) => {
    const ok = await copyPhotoToClipboard(photo.url);
    if (ok) {
      setCopiedImgId(photo.id);
      if (copyImgTimerRef.current !== null) window.clearTimeout(copyImgTimerRef.current);
      copyImgTimerRef.current = window.setTimeout(() => setCopiedImgId(null), 1600);
    } else {
      alert('Браузер не разрешил скопировать картинку в буфер обмена');
    }
  };

  const handleQuickDownload = async (photo: UserPhoto) => {
    if (downloadingId === photo.id) return;
    setDownloadingId(photo.id);
    await downloadPhotoFile(photo.url);
    setDownloadingId(null);
  };

  const handleQuickShare = (photo: UserPhoto, idx: number) => {
    triggerShare(
      buildAlbumShareUrl(profileAuthor, 'carousel', idx),
      `Фото пользователя ${profileAuthor}`,
      `link_${photo.id}`
    );
  };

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
            isCopiedLink={copiedKey === `link_${photo.id}`}
            isDownloading={downloadingId === photo.id}
            canLongPressDrag={canLongPress}
            isDragging={draggingId === photo.id}
            onTouchStart={(e) => {
              if (canLongPress) handleTileTouchStart(e, photo);
              else {
                const t = e.touches[0];
                if (t) beginGuestHold(t.clientX, t.clientY, photo, e.currentTarget as HTMLElement);
              }
            }}
            onMouseDown={(e) => {
              if (canLongPress) handleTileMouseDown(e, photo);
              else if (e.button === 0) beginGuestHold(e.clientX, e.clientY, photo, e.currentTarget as HTMLElement);
            }}
            onClick={() => {
              if (suppressClickRef.current || guestSuppressClickRef.current || draggingId || ctxMenu) return;
              onSelectPhoto(idx);
            }}
            onQuickAvatar={() => onSetAvatar(photo)}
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

      {ctxMenu &&
        createPortal(
          <div
            data-dismiss-menu="true"
            className={`photo-grid-ctx-wrap ${ctxMenu.active ? 'is-active' : 'is-preview'}`}
            style={{
              top: ctxMenu.top,
              left: ctxMenu.left,
              right: ctxMenu.right,
            }}
          >
            <DropMenu
              isOwner={isOwner}
              photosCount={displayedPhotos.length}
              viewMode="carousel"
              currentIndex={ctxMenu.index}
              savingOrder={savingOrder}
              isActiveAvatar={avatarUrl === ctxMenu.photo.url}
              albumCopied={copiedKey === `link_${ctxMenu.photo.id}`}
              downloadingSingle={downloadingId === ctxMenu.photo.id}
              imageCopied={copiedImgId === ctxMenu.photo.id}
              onCloseMenu={() => setCtxMenu(null)}
              onMakeFirst={() => onMakeFirst(ctxMenu.index)}
              onSetAvatar={() => onSetAvatar(ctxMenu.photo)}
              onGoFirst={() => {
                setCtxMenu(null);
                onSelectPhoto(0);
              }}
              onDownloadSingle={() => handleQuickDownload(ctxMenu.photo)}
              onSharePhoto={() => handleQuickShare(ctxMenu.photo, ctxMenu.index)}
              onCopyPhoto={() => handleQuickCopy(ctxMenu.photo)}
              onDeleteCurrent={() => onDelete(ctxMenu.photo)}
            />
          </div>,
          portalTarget
        )}
    </div>
  );
}
