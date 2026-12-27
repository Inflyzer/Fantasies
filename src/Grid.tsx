import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { type UserPhoto } from './Types';
import { useGridDrag, triggerPhotoDragHaptic } from './Gridrag';
import { useHistoryGuard } from './History';
import { buildAlbumShareUrl } from './Routes';
import { useShareCopy } from './Share';
import { copyPhotoToClipboard, downloadPhotoFile } from './Zip';
import { isSamePhotoUrl } from './Albumhook';
import { IconCheck, IconTop } from './Navicons';
import { IconAvatar, IconCopy, IconDownload, IconShare, IconTrash } from './Acticons';
import Tile from './Tile';

interface Props {
  isOwner: boolean;
  profileAuthor: string;
  photos: UserPhoto[];
  avatarUrl: string | null;
  deletingId: string | null;
  savingOrder: boolean;
  showQuickActions: boolean;
  editMode?: boolean;
  onSelectPhoto: (idx: number) => void;
  onEditTapPhoto?: (photo: UserPhoto) => void;
  onEditCommitOrder?: (ordered: UserPhoto[]) => void;
  onOpenAvatarCrop: (photo: UserPhoto) => void;
  onRemoveAvatar: () => Promise<boolean> | boolean | void;
  onMakeFirstAt: (idx: number) => Promise<boolean> | boolean | void;
  onDelete: (photo: UserPhoto) => Promise<boolean> | boolean | void;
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
  showQuickActions,
  editMode = false,
  onSelectPhoto,
  onEditTapPhoto,
  onEditCommitOrder,
  onOpenAvatarCrop,
  onRemoveAvatar,
  onMakeFirstAt,
  onDelete,
  onQuickSaveOrder,
  onDragStateChange,
}: Props) {
  const [localOrderedPhotos, setLocalOrderedPhotos] = useState<UserPhoto[] | null>(null);
  const [copiedImgId, setCopiedImgId] = useState<string | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [menuPhotoId, setMenuPhotoId] = useState<string | null>(null);
  const [menuDownloading, setMenuDownloading] = useState(false);
  const [menuCopying, setMenuCopying] = useState(false);
  const [menuImgCopied, setMenuImgCopied] = useState(false);

  const copyImgTimerRef = useRef<number | null>(null);
  const menuCopyTimerRef = useRef<number | null>(null);
  const menuHoldTimerRef = useRef<number | null>(null);
  const menuStartPosRef = useRef<{ x: number; y: number } | null>(null);
  const suppressMenuOpenClickRef = useRef(false);
  const suppressMenuTimerRef = useRef<number | null>(null);

  const gridRef = useRef<HTMLDivElement>(null);
  const rectsSnapshotRef = useRef<Map<string, DOMRect>>(new Map());
  const prevSigRef = useRef<string>('');
  const { copiedKey, triggerShare } = useShareCopy();

  useEffect(() => {
    setLocalOrderedPhotos(null);
  }, [photos]);

  useEffect(() => {
    if (editMode) {
      setMenuPhotoId(null);
    }
  }, [editMode]);

  useEffect(() => {
    return () => {
      if (copyImgTimerRef.current !== null) window.clearTimeout(copyImgTimerRef.current);
      if (menuCopyTimerRef.current !== null) window.clearTimeout(menuCopyTimerRef.current);
      if (menuHoldTimerRef.current !== null) window.clearTimeout(menuHoldTimerRef.current);
      if (suppressMenuTimerRef.current !== null) window.clearTimeout(suppressMenuTimerRef.current);
    };
  }, []);

  const clearMenuHoldTimer = () => {
    if (menuHoldTimerRef.current !== null) {
      window.clearTimeout(menuHoldTimerRef.current);
      menuHoldTimerRef.current = null;
    }
    menuStartPosRef.current = null;
  };

  useEffect(() => {
    if (editMode) return;

    const onMove = (x: number, y: number) => {
      if (!menuStartPosRef.current) return;
      if (Math.hypot(x - menuStartPosRef.current.x, y - menuStartPosRef.current.y) >= 8) {
        clearMenuHoldTimer();
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      const t = e.touches[0];
      if (t) onMove(t.clientX, t.clientY);
    };
    const handleMouseMove = (e: MouseEvent) => onMove(e.clientX, e.clientY);
    const handleEnd = () => clearMenuHoldTimer();

    document.addEventListener('touchmove', handleTouchMove, { passive: true });
    document.addEventListener('touchend', handleEnd);
    document.addEventListener('touchcancel', handleEnd);
    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleEnd);

    return () => {
      clearMenuHoldTimer();
      document.removeEventListener('touchmove', handleTouchMove);
      document.removeEventListener('touchend', handleEnd);
      document.removeEventListener('touchcancel', handleEnd);
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleEnd);
    };
  }, [editMode]);

  useHistoryGuard(Boolean(menuPhotoId), '__photoCenterMenu', () => {
    setMenuPhotoId(null);
    setMenuImgCopied(false);
    return true;
  });

  const closeCenterMenu = () => {
    if (window.history.state?.__photoCenterMenu) {
      window.history.back();
      return;
    }
    setMenuPhotoId(null);
    setMenuImgCopied(false);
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
    suppressClickRef,
    handleTileTouchStart: handleDragTouchStart,
    handleTileMouseDown: handleDragMouseDown,
  } = useGridDrag({
    canDrag: canDragInEdit,
    longPressDelay: 320,
    photos,
    draftPhotos: localOrderedPhotos || photos,
    onDragStart: () => {
      setLocalOrderedPhotos([...photos]);
    },
    onDraftChange: (next) => {
      setLocalOrderedPhotos(next);
    },
    onDragCommit: async (finalList, changed) => {
      setLocalOrderedPhotos(null);
      if (changed) {
        onEditCommitOrder?.(finalList);
      }
    },
  });

  useEffect(() => {
    onDragStateChange?.(Boolean(draggingId));
  }, [draggingId, onDragStateChange]);

  const displayedPhotos = localOrderedPhotos || photos;
  const orderSig = displayedPhotos.map((p) => p.id).join('|');

  useLayoutEffect(() => {
    const gridEl = gridRef.current;
    if (!gridEl) return;

    const prevSig = prevSigRef.current;
    prevSigRef.current = orderSig;

    const prevIds = prevSig ? prevSig.split('|') : [];
    const curIds = orderSig ? orderSig.split('|') : [];
    const countChanged = prevIds.length !== curIds.length;

    if (
      prevSig &&
      prevSig !== orderSig &&
      countChanged &&
      !draggingId &&
      rectsSnapshotRef.current.size > 0
    ) {
      const moving: { el: HTMLElement; dx: number; dy: number }[] = [];

      gridEl.querySelectorAll<HTMLElement>('[data-photo-id]').forEach((el) => {
        const id = el.getAttribute('data-photo-id');
        if (!id) return;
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
          item.el.style.transition = 'transform 240ms cubic-bezier(0.22, 1, 0.36, 1)';
          item.el.style.transform = 'translate3d(0px, 0px, 0)';
        }
      }
    }

    const nextMap = new Map<string, DOMRect>();
    gridEl.querySelectorAll<HTMLElement>('[data-photo-id]').forEach((el) => {
      const id = el.getAttribute('data-photo-id');
      if (id) nextMap.set(id, el.getBoundingClientRect());
    });
    rectsSnapshotRef.current = nextMap;
  }, [orderSig, draggingId]);

  const startMenuLongPress = (clientX: number, clientY: number, photo: UserPhoto) => {
    if (editMode || savingOrder || deletingId) return;
    clearMenuHoldTimer();
    menuStartPosRef.current = { x: clientX, y: clientY };
    menuHoldTimerRef.current = window.setTimeout(() => {
      menuHoldTimerRef.current = null;
      menuStartPosRef.current = null;
      suppressMenuOpenClickRef.current = true;
      if (suppressMenuTimerRef.current !== null) window.clearTimeout(suppressMenuTimerRef.current);
      suppressMenuTimerRef.current = window.setTimeout(() => {
        suppressMenuOpenClickRef.current = false;
      }, 320);

      triggerPhotoDragHaptic();
      setMenuImgCopied(false);
      setMenuPhotoId(photo.id);
    }, 340);
  };

  const handleTileTouchStart = (e: React.TouchEvent, photo: UserPhoto) => {
    if (editMode) {
      handleDragTouchStart(e, photo);
      return;
    }
    const target = e.target as HTMLElement | null;
    if (target?.closest('.photo-corner-btn')) return;
    const t = e.touches[0];
    if (t) startMenuLongPress(t.clientX, t.clientY, photo);
  };

  const handleTileMouseDown = (e: React.MouseEvent, photo: UserPhoto) => {
    if (editMode) {
      handleDragMouseDown(e, photo);
      return;
    }
    const target = e.target as HTMLElement | null;
    if (target?.closest('.photo-corner-btn')) return;
    if (e.button === 0) startMenuLongPress(e.clientX, e.clientY, photo);
  };

  const handleQuickCopy = async (photo: UserPhoto) => {
    if (suppressClickRef.current || draggingId) return;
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

  const handleQuickDownload = async (photo: UserPhoto) => {
    if (suppressClickRef.current || draggingId || downloadingId) return;
    setDownloadingId(photo.id);
    await downloadPhotoFile(photo.url);
    setDownloadingId((prev) => (prev === photo.id ? null : prev));
  };

  const handleQuickShare = (photo: UserPhoto, idx: number) => {
    if (suppressClickRef.current || draggingId) return;
    triggerShare(
      buildAlbumShareUrl(profileAuthor, 'carousel', idx),
      `Фото пользователя ${profileAuthor}`,
      `photo_${photo.id}`
    );
  };

  const menuIdx = menuPhotoId ? displayedPhotos.findIndex((p) => p.id === menuPhotoId) : -1;
  const menuPhoto = menuIdx !== -1 ? displayedPhotos[menuIdx] : null;
  const isMenuAvatar = menuPhoto ? isSamePhotoUrl(avatarUrl, menuPhoto.url) : false;

  const handleMenuMakeFirst = async () => {
    if (!menuPhoto || menuIdx <= 0) return;
    const ok = await onMakeFirstAt(menuIdx);
    if (ok) closeCenterMenu();
  };

  const handleMenuOpenAvatarCrop = () => {
    if (!menuPhoto) return;
    const target = menuPhoto;
    closeCenterMenu();
    onOpenAvatarCrop(target);
  };

  const handleMenuRemoveAvatar = async () => {
    if (!menuPhoto) return;
    const ok = await onRemoveAvatar();
    if (ok) closeCenterMenu();
  };

  const handleMenuDownload = async () => {
    if (!menuPhoto || menuDownloading) return;
    setMenuDownloading(true);
    await downloadPhotoFile(menuPhoto.url);
    setMenuDownloading(false);
    closeCenterMenu();
  };

  const handleMenuShare = () => {
    if (!menuPhoto || menuIdx === -1) return;
    triggerShare(
      buildAlbumShareUrl(profileAuthor, 'carousel', menuIdx),
      `Фото пользователя ${profileAuthor}`,
      `menu_photo_${menuPhoto.id}`
    );
    closeCenterMenu();
  };

  const handleMenuCopy = async () => {
    if (!menuPhoto || menuCopying) return;
    setMenuCopying(true);
    const ok = await copyPhotoToClipboard(menuPhoto.url);
    setMenuCopying(false);
    if (ok) {
      setMenuImgCopied(true);
      if (menuCopyTimerRef.current !== null) window.clearTimeout(menuCopyTimerRef.current);
      menuCopyTimerRef.current = window.setTimeout(() => {
        setMenuImgCopied(false);
        closeCenterMenu();
      }, 650);
    } else {
      alert('Браузер не разрешил скопировать картинку в буфер обмена');
    }
  };

  const handleMenuDelete = async () => {
    if (!menuPhoto) return;
    const target = menuPhoto;
    const ok = await onDelete(target);
    if (ok) closeCenterMenu();
  };

  const isFloatingAvatar = floating ? isSamePhotoUrl(avatarUrl, floating.photo.url) : false;
  const portalTarget = document.querySelector('.album-overlay') || document.body;

  return (
    <div className={`album-grid-scroll ${draggingId ? 'is-dragging' : ''}`}>
      <div ref={gridRef} className="photo-grid">
        {displayedPhotos.map((photo, idx) => (
          <Tile
            key={photo.id}
            photo={photo}
            index={idx}
            isAvatar={isSamePhotoUrl(avatarUrl, photo.url)}
            isDeleting={deletingId === photo.id}
            showQuickActions={showQuickActions}
            isOwner={isOwner}
            isCopiedImg={copiedImgId === photo.id}
            isCopiedLink={copiedKey === `photo_${photo.id}`}
            isDownloading={downloadingId === photo.id}
            canLongPressDrag={canDragInEdit}
            isDragging={draggingId === photo.id}
            onTouchStart={(e) => handleTileTouchStart(e, photo)}
            onMouseDown={(e) => handleTileMouseDown(e, photo)}
            onClick={() => {
              if (suppressClickRef.current || suppressMenuOpenClickRef.current || draggingId) return;
              if (editMode) {
                captureCurrentRects();
                onEditTapPhoto?.(photo);
              } else {
                onSelectPhoto(idx);
              }
            }}
            onQuickMakeFirst={() => {
              if (suppressClickRef.current || draggingId) return;
              onMakeFirstAt(idx);
            }}
            onQuickCopy={() => handleQuickCopy(photo)}
            onQuickDownload={() => handleQuickDownload(photo)}
            onQuickShare={() => handleQuickShare(photo, idx)}
          />
        ))}
      </div>

      {menuPhoto &&
        createPortal(
          <div className="photo-center-backdrop" onClick={closeCenterMenu}>
            <div className="photo-center-card" onClick={(e) => e.stopPropagation()}>
              <div
                className={`photo-center-preview ${isMenuAvatar ? 'is-avatar' : ''}`}
                onClick={closeCenterMenu}
              >
                <img src={menuPhoto.url} alt="" draggable={false} />
              </div>

              <div className="photo-center-actions">
                {isOwner && displayedPhotos.length > 1 && (
                  <button
                    type="button"
                    className="album-dropdown-item"
                    disabled={savingOrder || menuIdx === 0}
                    onClick={handleMenuMakeFirst}
                  >
                    <IconTop />
                    <span>Сделать первой</span>
                  </button>
                )}

                {isOwner && !isMenuAvatar && (
                  <button
                    type="button"
                    className="album-dropdown-item"
                    disabled={savingOrder}
                    onClick={handleMenuOpenAvatarCrop}
                  >
                    <IconAvatar />
                    <span>Сделать аватаркой</span>
                  </button>
                )}

                {isOwner && isMenuAvatar && (
                  <>
                    <button
                      type="button"
                      className="album-dropdown-item"
                      disabled={savingOrder}
                      onClick={handleMenuOpenAvatarCrop}
                    >
                      <IconAvatar />
                      <span>Изменить область</span>
                    </button>

                    <button
                      type="button"
                      className="album-dropdown-item"
                      disabled={savingOrder}
                      onClick={handleMenuRemoveAvatar}
                    >
                      <IconAvatar />
                      <span>Убрать с аватарки</span>
                    </button>
                  </>
                )}

                <button
                  type="button"
                  className="album-dropdown-item"
                  disabled={menuDownloading}
                  onClick={handleMenuDownload}
                >
                  <IconDownload />
                  <span>{menuDownloading ? 'Скачиваем...' : 'Скачать'}</span>
                </button>

                <button
                  type="button"
                  className="album-dropdown-item"
                  onClick={handleMenuShare}
                >
                  {copiedKey === `menu_photo_${menuPhoto.id}` ? <IconCheck /> : <IconShare />}
                  <span>
                    {copiedKey === `menu_photo_${menuPhoto.id}` ? 'Ссылка скопирована' : 'Поделиться'}
                  </span>
                </button>

                <button
                  type="button"
                  className="album-dropdown-item"
                  disabled={menuCopying}
                  onClick={handleMenuCopy}
                >
                  {menuImgCopied ? <IconCheck /> : <IconCopy />}
                  <span>
                    {menuCopying
                      ? 'Копируем...'
                      : menuImgCopied
                      ? 'Скопировано в буфер'
                      : 'Копировать'}
                  </span>
                </button>

                {isOwner && (
                  <button
                    type="button"
                    className="album-dropdown-item is-danger"
                    disabled={savingOrder}
                    onClick={handleMenuDelete}
                  >
                    <IconTrash />
                    <span>Удалить</span>
                  </button>
                )}
              </div>
            </div>
          </div>,
          portalTarget
        )}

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
    </div>
  );
}
