import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { type UserPhoto } from './Types';
import { moveArrayItem } from './Order';
import { triggerPhotoDragHaptic, useGridDrag } from './Gridrag';
import { useHistoryGuard } from './History';
import { buildAlbumShareUrl } from './Routes';
import { useShareCopy } from './Share';
import { copyPhotoToClipboard, downloadPhotoFile } from './Zip';
import { isPhotoAvatarSource, parseCropFromAvatarUrl, type AvatarCropMeta } from './Avacrop';
import Tile from './Tile';
import PhotoModal from './Photomodal';
import AvaCrop from './Avacrop';

interface Props {
  isOwner: boolean;
  profileAuthor: string;
  photos: UserPhoto[];
  avatarUrl: string | null;
  deletingId: string | null;
  savingOrder: boolean;
  settingAvatar: boolean;
  showQuickActions: boolean;
  editMode?: boolean;
  initialFocusIndex?: number;
  onSelectPhoto: (idx: number) => void;
  onEditTapPhoto?: (photo: UserPhoto) => void;
  onEditCommitOrder?: (ordered: UserPhoto[]) => void;
  onSetAvatar: (
    photo: UserPhoto,
    silent?: boolean,
    croppedFile?: File,
    cropMeta?: AvatarCropMeta
  ) => Promise<void> | void;
  onDelete: (photo: UserPhoto, silent?: boolean) => Promise<void> | void;
  onQuickSaveOrder: (ordered: UserPhoto[]) => Promise<boolean>;
  onDragStateChange?: (isDragging: boolean) => void;
}

export default function Grid({
  isOwner,
  profileAuthor,
  photos,
  avatarUrl,
  deletingId,
  savingOrder,
  settingAvatar,
  showQuickActions,
  editMode = false,
  initialFocusIndex = 0,
  onSelectPhoto,
  onEditTapPhoto,
  onEditCommitOrder,
  onSetAvatar,
  onDelete,
  onQuickSaveOrder,
  onDragStateChange,
}: Props) {
  const [localOrderedPhotos, setLocalOrderedPhotos] = useState<UserPhoto[] | null>(null);
  const [copiedImgId, setCopiedImgId] = useState<string | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [menuPhotoId, setMenuPhotoId] = useState<string | null>(null);
  const [cropState, setCropState] = useState<{
    photo: UserPhoto;
    initialCrop: AvatarCropMeta | null;
  } | null>(null);

  const copyImgTimerRef = useRef<number | null>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const didInitialScrollRef = useRef(false);
  const rectsSnapshotRef = useRef<Map<string, DOMRect>>(new Map());
  const prevSigRef = useRef<string>('');
  const dropHoldIdRef = useRef<string | null>(null);
  const prevDraggingIdRef = useRef<string | null>(null);

  const menuHoldTimerRef = useRef<number | null>(null);
  const menuStartPosRef = useRef<{ x: number; y: number } | null>(null);
  const menuSuppressClickRef = useRef(false);
  const menuSuppressTimerRef = useRef<number | null>(null);

  const { copiedKey, triggerShare } = useShareCopy();

  useEffect(() => {
    setLocalOrderedPhotos(null);
  }, [photos]);

  useEffect(() => {
    if (editMode) setMenuPhotoId(null);
  }, [editMode]);

  useEffect(() => {
    return () => {
      if (copyImgTimerRef.current !== null) window.clearTimeout(copyImgTimerRef.current);
      if (menuHoldTimerRef.current !== null) window.clearTimeout(menuHoldTimerRef.current);
      if (menuSuppressTimerRef.current !== null) window.clearTimeout(menuSuppressTimerRef.current);
    };
  }, []);

  useLayoutEffect(() => {
    if (didInitialScrollRef.current) return;
    if (photos.length === 0) return;
    didInitialScrollRef.current = true;

    if (initialFocusIndex <= 0) return;
    const clampedIdx = Math.min(initialFocusIndex, photos.length - 1);
    const targetPhoto = photos[clampedIdx];
    const scroller = scrollerRef.current;
    const gridEl = gridRef.current;
    if (!targetPhoto || !scroller || !gridEl) return;

    const tileEl = gridEl.querySelector<HTMLElement>(
      `[data-photo-id="${targetPhoto.id}"]`
    );
    if (!tileEl) return;

    const tileTop = tileEl.offsetTop;
    const tileHeight = tileEl.offsetHeight;
    const viewHeight = scroller.clientHeight;
    const centeredScroll = tileTop - viewHeight / 2 + tileHeight / 2;
    scroller.scrollTop = Math.max(0, centeredScroll);
  }, [photos, initialFocusIndex]);

  const menuPhotoIndex = menuPhotoId ? photos.findIndex((p) => p.id === menuPhotoId) : -1;
  const menuPhoto = menuPhotoIndex !== -1 ? photos[menuPhotoIndex] : null;

  useEffect(() => {
    if (menuPhotoId && !menuPhoto) setMenuPhotoId(null);
  }, [menuPhotoId, menuPhoto]);

  useHistoryGuard(Boolean(menuPhoto), '__photoActionModal', () => {
    setMenuPhotoId(null);
    return true;
  });

  useHistoryGuard(Boolean(cropState), '__avaCropModal', () => {
    if (settingAvatar) return false;
    setCropState(null);
    return true;
  });

  const closePhotoMenu = () => {
    if (window.history.state?.__photoActionModal) {
      window.history.back();
      return;
    }
    setMenuPhotoId(null);
  };

  const closeCropModal = () => {
    if (settingAvatar) return;
    if (window.history.state?.__avaCropModal) {
      window.history.back();
      return;
    }
    setCropState(null);
  };

  const captureCurrentRects = () => {
    const gridEl = gridRef.current;
    if (!gridEl) return;
    const map = new Map<string, DOMRect>();
    gridEl.querySelectorAll<HTMLElement>('[data-photo-id]').forEach((el) => {
      const id = el.getAttribute('data-photo-id');
      if (!id) return;
      el.style.transition = 'none';
      el.style.transform = '';
      map.set(id, el.getBoundingClientRect());
    });
    rectsSnapshotRef.current = map;
  };

  const canDragInEdit = editMode && isOwner && !savingOrder && !deletingId;

  const {
    draggingId,
    floating,
    floatingElRef,
    suppressClickRef,
    handleTileTouchStart,
    handleTileMouseDown,
  } = useGridDrag({
    canDrag: canDragInEdit,
    longPressDelay: 320,
    photos,
    draftPhotos: localOrderedPhotos || photos,
    onDragStart: () => {
      captureCurrentRects();
    },
    onDraftChange: (next) => {
      captureCurrentRects();
      setLocalOrderedPhotos(next);
    },
    onDragCommit: (finalList, changed) => {
      if (changed) {
        dropHoldIdRef.current = prevDraggingIdRef.current;
        setLocalOrderedPhotos(finalList);
        onEditCommitOrder?.(finalList);
      } else {
        setLocalOrderedPhotos(null);
      }
    },
  });

  prevDraggingIdRef.current = draggingId;

  useEffect(() => {
    onDragStateChange?.(Boolean(draggingId));
  }, [draggingId, onDragStateChange]);

  const clearMenuHold = () => {
    if (menuHoldTimerRef.current !== null) {
      window.clearTimeout(menuHoldTimerRef.current);
      menuHoldTimerRef.current = null;
    }
    menuStartPosRef.current = null;
  };

  useEffect(() => {
    if (editMode) {
      clearMenuHold();
      return;
    }

    const onMove = (x: number, y: number) => {
      if (!menuStartPosRef.current || menuHoldTimerRef.current === null) return;
      if (Math.hypot(x - menuStartPosRef.current.x, y - menuStartPosRef.current.y) >= 8) {
        clearMenuHold();
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      const t = e.touches[0];
      if (t) onMove(t.clientX, t.clientY);
    };

    const handleMouseMove = (e: MouseEvent) => onMove(e.clientX, e.clientY);
    const handleEnd = () => clearMenuHold();

    document.addEventListener('touchmove', handleTouchMove, { passive: true });
    document.addEventListener('touchend', handleEnd);
    document.addEventListener('touchcancel', handleEnd);
    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleEnd);

    return () => {
      clearMenuHold();
      document.removeEventListener('touchmove', handleTouchMove);
      document.removeEventListener('touchend', handleEnd);
      document.removeEventListener('touchcancel', handleEnd);
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleEnd);
    };
  }, [editMode]);

  const beginMenuHold = (clientX: number, clientY: number, photo: UserPhoto) => {
    if (editMode || savingOrder || deletingId) return;
    clearMenuHold();
    menuStartPosRef.current = { x: clientX, y: clientY };
    menuHoldTimerRef.current = window.setTimeout(() => {
      menuHoldTimerRef.current = null;
      menuStartPosRef.current = null;
      menuSuppressClickRef.current = true;
      if (menuSuppressTimerRef.current !== null) window.clearTimeout(menuSuppressTimerRef.current);
      menuSuppressTimerRef.current = window.setTimeout(() => {
        menuSuppressClickRef.current = false;
      }, 360);
      triggerPhotoDragHaptic();
      setMenuPhotoId(photo.id);
    }, 340);
  };

  const displayedPhotos = localOrderedPhotos || photos;
  const orderSig = displayedPhotos.map((p) => p.id).join('|');

  useLayoutEffect(() => {
    const gridEl = gridRef.current;
    if (!gridEl) return;

    const prevSig = prevSigRef.current;
    prevSigRef.current = orderSig;

    if (prevSig && prevSig !== orderSig && rectsSnapshotRef.current.size > 0) {
      const moving: { el: HTMLElement; dx: number; dy: number }[] = [];

      gridEl.querySelectorAll<HTMLElement>('[data-photo-id]').forEach((el) => {
        const id = el.getAttribute('data-photo-id');
        if (!id || id === draggingId) return;
        const oldRect = rectsSnapshotRef.current.get(id);
        if (!oldRect) return;

        el.style.transition = 'none';
        el.style.transform = '';
        const newRect = el.getBoundingClientRect();
        const dx = oldRect.left - newRect.left;
        const dy = oldRect.top - newRect.top;

        if (Math.abs(dx) >= 1 || Math.abs(dy) >= 1) {
          el.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;
          moving.push({ el, dx, dy });
        }
      });

      if (moving.length > 0) {
        void gridEl.offsetHeight;
        for (const item of moving) {
          item.el.style.transition = 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)';
          item.el.style.transform = 'translate3d(0px, 0px, 0)';
        }
      }
    }

    if (dropHoldIdRef.current && !draggingId) {
      const droppedEl = gridEl.querySelector<HTMLElement>(
        `[data-photo-id="${dropHoldIdRef.current}"]`
      );
      dropHoldIdRef.current = null;
      if (droppedEl) {
        droppedEl.style.transition = 'none';
        droppedEl.style.opacity = '1';
        void droppedEl.offsetHeight;
        droppedEl.style.transition = '';
        droppedEl.style.opacity = '';
      }
    }

    const nextMap = new Map<string, DOMRect>();
    gridEl.querySelectorAll<HTMLElement>('[data-photo-id]').forEach((el) => {
      const id = el.getAttribute('data-photo-id');
      if (id) nextMap.set(id, el.getBoundingClientRect());
    });
    rectsSnapshotRef.current = nextMap;
  }, [orderSig, draggingId]);

  const isClickBlocked = () =>
    suppressClickRef.current || menuSuppressClickRef.current || Boolean(draggingId);

  const handleQuickMakeFirst = async (idx: number) => {
    if (isClickBlocked()) return;
    if (!isOwner || savingOrder || displayedPhotos.length <= 1 || idx <= 0) return;

    if (editMode) {
      captureCurrentRects();
      const nextList = moveArrayItem(displayedPhotos, idx, 0);
      setLocalOrderedPhotos(nextList);
      onEditCommitOrder?.(nextList);
      return;
    }

    if (!confirm('Сделать это фото первым?')) return;
    captureCurrentRects();
    await onQuickSaveOrder(moveArrayItem(photos, idx, 0));
  };

  const handleCopy = async (photo: UserPhoto, closeFirst = false) => {
    if (closeFirst) closePhotoMenu();
    else if (isClickBlocked()) return;

    const ok = await copyPhotoToClipboard(photo.url);
    if (ok) {
      setCopiedImgId(photo.id);
      if (copyImgTimerRef.current !== null) window.clearTimeout(copyImgTimerRef.current);
      copyImgTimerRef.current = window.setTimeout(() => {
        setCopiedImgId((prev) => (prev === photo.id ? null : prev));
      }, 1500);
    } else {
      alert('Браузер не разрешил скопировать картинку в буфер обмена');
    }
  };

  const handleDownload = async (photo: UserPhoto, closeFirst = false) => {
    if (downloadingId) return;
    if (closeFirst) closePhotoMenu();
    else if (isClickBlocked()) return;

    setDownloadingId(photo.id);
    await downloadPhotoFile(photo.url);
    setDownloadingId((prev) => (prev === photo.id ? null : prev));
  };

  const handleShare = (photo: UserPhoto, idx: number, closeFirst = false) => {
    if (closeFirst) closePhotoMenu();
    else if (isClickBlocked()) return;

    triggerShare(
      buildAlbumShareUrl(profileAuthor, 'carousel', idx),
      `Фото пользователя ${profileAuthor}`,
      `photo_${photo.id}`
    );
  };

  const isFloatingAvatar = floating ? isPhotoAvatarSource(avatarUrl, floating.photo) : false;
  const portalTarget = document.querySelector('.album-overlay') || document.body;

  return (
    <div ref={scrollerRef} className={`album-grid-scroll ${draggingId ? 'is-dragging' : ''}`}>
      <div ref={gridRef} className="photo-grid">
        {displayedPhotos.map((photo, idx) => (
          <Tile
            key={photo.id}
            photo={photo}
            index={idx}
            isAvatar={isPhotoAvatarSource(avatarUrl, photo)}
            isDeleting={deletingId === photo.id}
            showQuickActions={showQuickActions}
            isOwner={isOwner}
            isCopiedImg={copiedImgId === photo.id}
            isCopiedLink={copiedKey === `photo_${photo.id}`}
            isDownloading={downloadingId === photo.id}
            canLongPressDrag={canDragInEdit}
            isDragging={draggingId === photo.id}
            onTouchStart={(e) => {
              if (editMode) handleTileTouchStart(e, photo);
              else if (e.touches[0]) beginMenuHold(e.touches[0].clientX, e.touches[0].clientY, photo);
            }}
            onMouseDown={(e) => {
              if (editMode) handleTileMouseDown(e, photo);
              else if (e.button === 0) beginMenuHold(e.clientX, e.clientY, photo);
            }}
            onClick={() => {
              if (isClickBlocked()) return;
              if (editMode) {
                captureCurrentRects();
                onEditTapPhoto?.(photo);
              } else {
                onSelectPhoto(idx);
              }
            }}
            onQuickMakeFirst={() => handleQuickMakeFirst(idx)}
            onQuickCopy={() => handleCopy(photo, false)}
            onQuickDownload={() => handleDownload(photo, false)}
            onQuickShare={() => handleShare(photo, idx, false)}
          />
        ))}
      </div>

      {floating &&
        createPortal(
          <div
            ref={floatingElRef}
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
          </div>,
          portalTarget
        )}

      {menuPhoto && (
        <PhotoModal
          photo={menuPhoto}
          index={menuPhotoIndex}
          total={photos.length}
          isOwner={isOwner}
          isAvatar={isPhotoAvatarSource(avatarUrl, menuPhoto)}
          savingOrder={savingOrder}
          isDeleting={deletingId === menuPhoto.id}
          isDownloading={downloadingId === menuPhoto.id}
          isCopiedImg={copiedImgId === menuPhoto.id}
          isCopiedLink={copiedKey === `photo_${menuPhoto.id}`}
          onClose={closePhotoMenu}
          onMakeFirst={async () => {
            if (!isOwner || savingOrder || photos.length <= 1 || menuPhotoIndex <= 0) return;
            if (!confirm('Сделать это фото первым?')) return;
            closePhotoMenu();
            captureCurrentRects();
            await onQuickSaveOrder(moveArrayItem(photos, menuPhotoIndex, 0));
          }}
          onSetAvatar={() => {
            if (!isOwner || savingOrder) return;
            const isAlready = isPhotoAvatarSource(avatarUrl, menuPhoto);
            if (!isAlready) {
              const targetPhoto = menuPhoto;
              if (window.history.state?.__photoActionModal) {
                window.history.replaceState(
                  { __inApp: true, __avaCropModal: true },
                  '',
                  window.location.href
                );
              }
              setMenuPhotoId(null);
              setCropState({ photo: targetPhoto, initialCrop: null });
              return;
            }
            if (!confirm('Удалить аватарку?')) return;
            closePhotoMenu();
            onSetAvatar(menuPhoto, true);
          }}
          onEditAvatarArea={() => {
            if (!isOwner || savingOrder) return;
            const targetPhoto = menuPhoto;
            const savedCrop = parseCropFromAvatarUrl(avatarUrl, targetPhoto.id);
            if (window.history.state?.__photoActionModal) {
              window.history.replaceState(
                { __inApp: true, __avaCropModal: true },
                '',
                window.location.href
              );
            }
            setMenuPhotoId(null);
            setCropState({ photo: targetPhoto, initialCrop: savedCrop });
          }}
          onDownload={() => handleDownload(menuPhoto, true)}
          onShare={() => handleShare(menuPhoto, menuPhotoIndex, true)}
          onCopy={() => handleCopy(menuPhoto, true)}
          onDelete={() => {
            if (savingOrder || deletingId) return;
            if (!confirm('Удалить эту фотографию?')) return;
            closePhotoMenu();
            onDelete(menuPhoto, true);
          }}
        />
      )}

      {cropState && (
        <AvaCrop
          photo={cropState.photo}
          initialCrop={cropState.initialCrop}
          saving={settingAvatar}
          onCancel={closeCropModal}
          onConfirm={async (file, cropMeta) => {
            await onSetAvatar(cropState.photo, true, file, cropMeta);
            closeCropModal();
          }}
        />
      )}
    </div>
  );
}
