import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { type UserPhoto } from './Types';
import { useGridDrag, triggerPhotoDragHaptic } from './Gridrag';
import { buildAlbumShareUrl } from './Routes';
import { useShareCopy } from './Share';
import { copyPhotoToClipboard, downloadPhotoFile } from './Zip';
import { useOutsideDismiss } from './Dismiss';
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
  onDragStateChange?: (isDragging: boolean) => void;
}

interface PhotoContextMenuState {
  photo: UserPhoto;
  index: number;
  active: boolean;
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
  const guestSuppressTimerRef = useRef<number | null>(null);
  const { copiedKey, triggerShare } = useShareCopy();

  useEffect(() => {
    setLocalOrderedPhotos(null);
  }, [photos]);

  useEffect(() => {
    return () => {
      if (copyImgTimerRef.current !== null) window.clearTimeout(copyImgTimerRef.current);
      if (guestHoldTimerRef.current !== null) window.clearTimeout(guestHoldTimerRef.current);
      if (guestSuppressTimerRef.current !== null) window.clearTimeout(guestSuppressTimerRef.current);
    };
  }, []);

  useOutsideDismiss(Boolean(ctxMenu && ctxMenu.active), () => setCtxMenu(null));

  const canLongPress = isOwner && !savingOrder;
  const displayedPhotos = localOrderedPhotos || photos;

  const openPhotoModal = (photo: UserPhoto, active: boolean) => {
    const idx = displayedPhotos.findIndex((p) => p.id === photo.id);
    if (idx === -1) return;
    setCtxMenu({
      photo,
      index: idx,
      active,
    });
  };

  const {
    draggingId,
    floating,
    suppressClickRef,
    handleTileTouchStart,
    handleTileMouseDown,
  } = useGridDrag({
    canDrag: canLongPress,
    longPressDelay: 300,
    photos,
    draftPhotos: localOrderedPhotos || photos,
    onDragStart: (photo) => {
      setLocalOrderedPhotos([...photos]);
      openPhotoModal(photo, false);
    },
    onDragMoveStart: () => {
      setCtxMenu(null);
    },
    onDraftChange: (next) => {
      setLocalOrderedPhotos(next);
    },
    onDragCommit: async (finalList, changed, _dropAction, _draggedPhoto, didMove) => {
      if (!didMove) {
        setLocalOrderedPhotos(null);
        setCtxMenu((prev) => (prev ? { ...prev, active: true } : null));
        return;
      }

      setCtxMenu(null);

      if (!changed) {
        setLocalOrderedPhotos(null);
        return;
      }
      setLocalOrderedPhotos(finalList);
      await onQuickSaveOrder(finalList);
    },
  });

  useEffect(() => {
    onDragStateChange?.(Boolean(draggingId));
  }, [draggingId, onDragStateChange]);

  const clearGuestHold = () => {
    if (guestHoldTimerRef.current !== null) {
      window.clearTimeout(guestHoldTimerRef.current);
      guestHoldTimerRef.current = null;
    }
  };

  const beginGuestHold = (clientX: number, clientY: number, photo: UserPhoto) => {
    clearGuestHold();
    guestSuppressClickRef.current = false;
    guestStartRef.current = { x: clientX, y: clientY };

    guestHoldTimerRef.current = window.setTimeout(() => {
      guestHoldTimerRef.current = null;
      guestSuppressClickRef.current = true;
      triggerPhotoDragHaptic();
      openPhotoModal(photo, false);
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
      const wasHeld = guestSuppressClickRef.current;
      guestStartRef.current = null;
      setCtxMenu((prev) => (prev && !prev.active ? { ...prev, active: true } : prev));
      if (wasHeld) {
        if (guestSuppressTimerRef.current !== null) window.clearTimeout(guestSuppressTimerRef.current);
        guestSuppressTimerRef.current = window.setTimeout(() => {
          guestSuppressClickRef.current = false;
        }, 160);
      }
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
  const portalTarget = document.querySelector('.page') || document.body;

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
              suppressClickRef.current = false;
              if (canLongPress) handleTileTouchStart(e, photo);
              else {
                const t = e.touches[0];
                if (t) beginGuestHold(t.clientX, t.clientY, photo);
              }
            }}
            onMouseDown={(e) => {
              suppressClickRef.current = false;
              if (canLongPress) handleTileMouseDown(e, photo);
              else if (e.button === 0) beginGuestHold(e.clientX, e.clientY, photo);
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
            className={`photo-floating-tile ${isFloatingAvatar ? 'is-avatar' : ''}`}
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
          <div className={`photo-ctx-backdrop ${ctxMenu.active ? 'is-active' : 'is-preview'}`}>
            <div data-dismiss-menu="true" className="photo-ctx-sheet">
              <div className="photo-ctx-preview-box">
                <img src={ctxMenu.photo.url} alt="" draggable={false} />
              </div>

              <div className="photo-ctx-actions">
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
              </div>
            </div>
          </div>,
          portalTarget
        )}
    </div>
  );
}
