import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { type UserPhoto } from './Types';
import { moveArrayItem } from './Order';
import { useGridDrag } from './Gridrag';
import { useLongPressMenu } from './Holdmenu';
import { useHistoryGuard } from './History';
import { buildAlbumShareUrl } from './Routes';
import { useShareCopy } from './Share';
import { copyPhotoToClipboard, downloadPhotoFile } from './Zip';
import { IconCheck } from './Navicons';
import { IconCopy, IconDownload, IconShare } from './Acticons';
import Tile from './Tile';
import PhotoModal from './Photomodal';
import AvaCrop, {
  isPhotoAvatarSource,
  type NormalizedCrop,
} from './Avacrop';
import { parseAvatarCropFromUrl } from './Cropmath';

interface Props {
  isOwner: boolean;
  profileAuthor: string;
  photos: UserPhoto[];
  avatarUrl: string | null;
  focusPhotoId?: string | null;
  onFocusHandled?: () => void;
  deletingId: string | null;
  savingOrder: boolean;
  settingAvatar: boolean;
  showQuickActions: boolean;
  editMode?: boolean;
  onSelectPhoto: (idx: number) => void;
  onEditTapPhoto?: (photo: UserPhoto) => void;
  onEditCommitOrder?: (ordered: UserPhoto[]) => void;
  onSetAvatar: (
    photo: UserPhoto,
    silent?: boolean,
    croppedFile?: File,
    cropMeta?: NormalizedCrop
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
  focusPhotoId = null,
  onFocusHandled,
  deletingId,
  savingOrder,
  settingAvatar,
  showQuickActions,
  editMode = false,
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
  const [cropState, setCropState] = useState<{
    photo: UserPhoto;
    initialCrop: NormalizedCrop | null;
  } | null>(null);

  const copyImgTimerRef = useRef<number | null>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const rectsSnapshotRef = useRef<Map<string, DOMRect>>(new Map());
  const prevSigRef = useRef<string>('');
  const dropHoldIdRef = useRef<string | null>(null);

  const { copiedKey, triggerShare } = useShareCopy();

  const holdMenu = useLongPressMenu({
    disabled: editMode || Boolean(savingOrder) || Boolean(deletingId),
    onTrigger: () => {},
  });

  useLayoutEffect(() => {
    if (!focusPhotoId) return;
    const scroller = scrollerRef.current;
    const gridEl = gridRef.current;
    if (!scroller || !gridEl) return;

    const targetEl = gridEl.querySelector<HTMLElement>(`[data-photo-id="${focusPhotoId}"]`);
    if (targetEl) {
      const scrollerRect = scroller.getBoundingClientRect();
      const tileRect = targetEl.getBoundingClientRect();
      const tileCenterInScroll =
        scroller.scrollTop + (tileRect.top - scrollerRect.top) + tileRect.height / 2;
      scroller.scrollTop = Math.max(0, tileCenterInScroll - scroller.clientHeight / 2);
    }
    onFocusHandled?.();
  }, [focusPhotoId, photos.length, onFocusHandled]);

  useEffect(() => {
    setLocalOrderedPhotos(null);
  }, [photos]);

  useEffect(() => {
    if (editMode) setCropState(null);
  }, [editMode]);

  useEffect(() => {
    return () => {
      if (copyImgTimerRef.current !== null) window.clearTimeout(copyImgTimerRef.current);
    };
  }, []);

  const menuPhotoIndex = holdMenu.menuTargetId
    ? photos.findIndex((p) => p.id === holdMenu.menuTargetId)
    : -1;
  const menuPhoto = menuPhotoIndex !== -1 ? photos[menuPhotoIndex] : null;

  useEffect(() => {
    if (holdMenu.menuTargetId && !menuPhoto) holdMenu.setMenuTargetId(null);
  }, [holdMenu.menuTargetId, menuPhoto]);

  useHistoryGuard(Boolean(menuPhoto), '__photoActionModal', () => {
    holdMenu.setMenuTargetId(null);
    return true;
  });

  const closePhotoMenu = () => {
    if (window.history.state?.__photoActionModal) {
      window.history.back();
      return;
    }
    holdMenu.setMenuTargetId(null);
  };

  const openCropFromMenu = (target: UserPhoto, initialCrop: NormalizedCrop | null) => {
    if (window.history.state?.__photoActionModal) {
      window.history.replaceState(
        { __inApp: true, __avaCropModal: true },
        '',
        window.location.href
      );
    }
    holdMenu.setMenuTargetId(null);
    setCropState({ photo: target, initialCrop });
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
    isActiveDrag,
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
    onDragStart: captureCurrentRects,
    onDraftChange: (next) => {
      captureCurrentRects();
      setLocalOrderedPhotos(next);
    },
    onDragCommit: (finalList, changed, droppedPhotoId) => {
      dropHoldIdRef.current = droppedPhotoId;
      if (changed) {
        setLocalOrderedPhotos(finalList);
        onEditCommitOrder?.(finalList);
      } else {
        setLocalOrderedPhotos(null);
      }
    },
  });

  useEffect(() => {
    onDragStateChange?.(isActiveDrag);
  }, [isActiveDrag, onDragStateChange]);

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
    suppressClickRef.current || holdMenu.suppressClickRef.current || Boolean(draggingId);

  const handleQuickMakeFirst = async (idx: number) => {
    if (isClickBlocked() || !isOwner || savingOrder || displayedPhotos.length <= 1 || idx <= 0) return;

    if (editMode) {
      captureCurrentRects();
      const next = moveArrayItem(displayedPhotos, idx, 0);
      setLocalOrderedPhotos(next);
      onEditCommitOrder?.(next);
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
  const floatingIndex = floating
    ? Math.max(0, displayedPhotos.findIndex((p) => p.id === floating.photo.id))
    : 0;
  const portalTarget = document.querySelector('.page-app') || document.body;

  return (
    <div ref={scrollerRef} className={`album-grid-scroll ${isActiveDrag ? 'is-dragging' : ''}`}>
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
              else if (e.touches[0]) holdMenu.beginHold(e.touches[0].clientX, e.touches[0].clientY, photo.id);
            }}
            onMouseDown={(e) => {
              if (editMode) handleTileMouseDown(e, photo);
              else if (e.button === 0) holdMenu.beginHold(e.clientX, e.clientY, photo.id);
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
            className={`photo-floating-tile ${isFloatingAvatar ? 'is-avatar' : ''} ${
              isActiveDrag ? 'is-active-drag' : ''
            }`}
            style={{
              width: floating.width,
              height: floating.height,
              left: floating.left,
              top: floating.top,
              transform: `translate3d(${floating.dx}px, ${floating.dy}px, 0) scale(1.18)`,
            }}
          >
            <img src={floating.photo.url} alt="" draggable={false} />
            {showQuickActions && (
              <>
                <span
                  className={`photo-corner-btn pos-tl is-readonly ${
                    isFloatingAvatar ? 'is-avatar-active' : ''
                  }`}
                >
                  {floatingIndex + 1}
                </span>
                <span className="photo-corner-btn pos-tr is-readonly">
                  {copiedImgId === floating.photo.id ? <IconCheck /> : <IconCopy />}
                </span>
                <span className="photo-corner-btn pos-bl is-readonly">
                  {downloadingId === floating.photo.id ? (
                    <span className="photo-corner-dots">...</span>
                  ) : (
                    <IconDownload />
                  )}
                </span>
                <span className="photo-corner-btn pos-br is-readonly">
                  {copiedKey === `photo_${floating.photo.id}` ? <IconCheck /> : <IconShare />}
                </span>
              </>
            )}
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
            if (isPhotoAvatarSource(avatarUrl, menuPhoto)) {
              if (!confirm('Удалить аватарку?')) return;
              closePhotoMenu();
              onSetAvatar(menuPhoto, true);
              return;
            }
            openCropFromMenu(menuPhoto, null);
          }}
          onEditAvatarArea={() => {
            if (!isOwner || savingOrder || !isPhotoAvatarSource(avatarUrl, menuPhoto)) return;
            openCropFromMenu(menuPhoto, parseAvatarCropFromUrl(avatarUrl, menuPhoto));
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

      <AvaCrop
        photo={cropState?.photo || null}
        initialCrop={cropState?.initialCrop || null}
        saving={settingAvatar}
        onCancel={() => setCropState(null)}
        onConfirm={(targetPhoto, croppedFile, cropMeta) => {
          setCropState(null);
          onSetAvatar(targetPhoto, true, croppedFile, cropMeta);
        }}
      />
    </div>
  );
}
