import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { type UserPhoto } from './Types';
import { moveArrayItem } from './Order';
import { triggerPhotoDragHaptic, useGridDrag } from './Gridrag';
import { useHistoryGuard } from './History';
import { buildAlbumShareUrl } from './Routes';
import { useShareCopy } from './Share';
import { copyPhotoToClipboard, downloadPhotoFile } from './Zip';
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
  onSetAvatar: (photo: UserPhoto) => void;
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
  const [menuPhotoId, setMenuPhotoId] = useState<string | null>(null);

  const copyImgTimerRef = useRef<number | null>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const rectsSnapshotRef = useRef<Map<string, DOMRect>>(new Map());
  const prevSigRef = useRef<string>('');

  const menuHoldTimerRef = useRef<number | null>(null);
  const menuStartPosRef = useRef<{ x: number; y: number } | null>(null);
  const menuSuppressClickRef = useRef(false);
  const menuSuppressTimerRef = useRef<number | null>(null);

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
      if (menuHoldTimerRef.current !== null) window.clearTimeout(menuHoldTimerRef.current);
      if (menuSuppressTimerRef.current !== null) window.clearTimeout(menuSuppressTimerRef.current);
    };
  }, []);

  const menuPhotoIndex = menuPhotoId ? photos.findIndex((p) => p.id === menuPhotoId) : -1;
  const menuPhoto = menuPhotoIndex !== -1 ? photos[menuPhotoIndex] : null;

  useEffect(() => {
    if (menuPhotoId && !menuPhoto) {
      setMenuPhotoId(null);
    }
  }, [menuPhotoId, menuPhoto]);

  useHistoryGuard(Boolean(menuPhoto), '__photoActionModal', () => {
    setMenuPhotoId(null);
    return true;
  });

  const closePhotoMenu = () => {
    if (window.history.state?.__photoActionModal) {
      window.history.back();
      return;
    }
    setMenuPhotoId(null);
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
    handleTileTouchStart,
    handleTileMouseDown,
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

    const handleEnd = () => {
      clearMenuHold();
    };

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
      if (menuSuppressTimerRef.current !== null) {
        window.clearTimeout(menuSuppressTimerRef.current);
      }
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

  const isClickBlocked = () =>
    suppressClickRef.current || menuSuppressClickRef.current || Boolean(draggingId);

  const handleQuickCopy = async (photo: UserPhoto) => {
    if (isClickBlocked()) return;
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
    if (isClickBlocked() || downloadingId) return;
    setDownloadingId(photo.id);
    await downloadPhotoFile(photo.url);
    setDownloadingId((prev) => (prev === photo.id ? null : prev));
  };

  const handleQuickShare = (photo: UserPhoto, idx: number) => {
    if (isClickBlocked()) return;
    triggerShare(
      buildAlbumShareUrl(profileAuthor, 'carousel', idx),
      `Фото пользователя ${profileAuthor}`,
      `photo_${photo.id}`
    );
  };

  const handleMenuMakeFirst = async (photo: UserPhoto, idx: number) => {
    if (!isOwner || savingOrder || photos.length <= 1 || idx <= 0) return;
    closePhotoMenu();
    if (!confirm('Сделать это фото первым?')) return;
    const next = moveArrayItem(photos, idx, 0);
    await onQuickSaveOrder(next);
  };

  const handleMenuSetAvatar = (photo: UserPhoto) => {
    closePhotoMenu();
    onSetAvatar(photo);
  };

  const handleMenuDownload = async (photo: UserPhoto) => {
    if (downloadingId) return;
    closePhotoMenu();
    setDownloadingId(photo.id);
    await downloadPhotoFile(photo.url);
    setDownloadingId((prev) => (prev === photo.id ? null : prev));
  };

  const handleMenuShare = (photo: UserPhoto, idx: number) => {
    closePhotoMenu();
    triggerShare(
      buildAlbumShareUrl(profileAuthor, 'carousel', idx),
      `Фото пользователя ${profileAuthor}`,
      `photo_${photo.id}`
    );
  };

  const handleMenuCopy = async (photo: UserPhoto) => {
    closePhotoMenu();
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

  const handleMenuDelete = (photo: UserPhoto) => {
    if (savingOrder || deletingId) return;
    if (!confirm('Удалить эту фотографию?')) return;
    closePhotoMenu();
    onDelete(photo, true);
  };

  const isFloatingAvatar = floating ? avatarUrl === floating.photo.url : false;
  const portalTarget = document.querySelector('.album-overlay') || document.body;
  const themeTarget = document.querySelector('.page-app') || portalTarget;

  return (
    <div className={`album-grid-scroll ${draggingId ? 'is-dragging' : ''}`}>
      <div ref={gridRef} className="photo-grid">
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
            isCopiedLink={copiedKey === `photo_${photo.id}`}
            isDownloading={downloadingId === photo.id}
            canLongPressDrag={canDragInEdit}
            isDragging={draggingId === photo.id}
            onTouchStart={(e) => {
              if (editMode) {
                handleTileTouchStart(e, photo);
              } else {
                const t = e.touches[0];
                if (t) beginMenuHold(t.clientX, t.clientY, photo);
              }
            }}
            onMouseDown={(e) => {
              if (editMode) {
                handleTileMouseDown(e, photo);
              } else if (e.button === 0) {
                beginMenuHold(e.clientX, e.clientY, photo);
              }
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
            onQuickAvatar={() => {
              if (isClickBlocked()) return;
              onSetAvatar(photo);
            }}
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

      {menuPhoto &&
        createPortal(
          <div className="photo-modal-backdrop" onClick={closePhotoMenu}>
            <div className="photo-modal-card" onClick={(e) => e.stopPropagation()}>
              <div
                className="photo-modal-square"
                onClick={closePhotoMenu}
                role="button"
                tabIndex={0}
                aria-label="Закрыть предпросмотр"
              >
                <img src={menuPhoto.url} alt="" draggable={false} />
              </div>

              <div className="photo-modal-actions">
                {isOwner && photos.length > 1 && (
                  <button
                    type="button"
                    className="album-dropdown-item"
                    disabled={savingOrder || menuPhotoIndex <= 0}
                    onClick={() => handleMenuMakeFirst(menuPhoto, menuPhotoIndex)}
                  >
                    <IconTop />
                    <span>Сделать первой</span>
                  </button>
                )}

                {isOwner && (
                  <button
                    type="button"
                    className="album-dropdown-item"
                    disabled={savingOrder}
                    onClick={() => handleMenuSetAvatar(menuPhoto)}
                  >
                    <IconAvatar />
                    <span>
                      {avatarUrl === menuPhoto.url ? 'Убрать с аватарки' : 'Сделать аватаркой'}
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  className="album-dropdown-item"
                  disabled={downloadingId === menuPhoto.id}
                  onClick={() => handleMenuDownload(menuPhoto)}
                >
                  <IconDownload />
                  <span>
                    {downloadingId === menuPhoto.id ? 'Скачиваем...' : 'Скачать'}
                  </span>
                </button>

                <button
                  type="button"
                  className="album-dropdown-item"
                  onClick={() => handleMenuShare(menuPhoto, menuPhotoIndex)}
                >
                  {copiedKey === `photo_${menuPhoto.id}` ? <IconCheck /> : <IconShare />}
                  <span>
                    {copiedKey === `photo_${menuPhoto.id}`
                      ? 'Ссылка скопирована'
                      : 'Поделиться'}
                  </span>
                </button>

                <button
                  type="button"
                  className="album-dropdown-item"
                  onClick={() => handleMenuCopy(menuPhoto)}
                >
                  {copiedImgId === menuPhoto.id ? <IconCheck /> : <IconCopy />}
                  <span>
                    {copiedImgId === menuPhoto.id ? 'Скопировано в буфер' : 'Копировать'}
                  </span>
                </button>

                {isOwner && (
                  <>
                    <div className="album-dropdown-divider" />
                    <button
                      type="button"
                      className="album-dropdown-item is-danger"
                      disabled={savingOrder || deletingId === menuPhoto.id}
                      onClick={() => handleMenuDelete(menuPhoto)}
                    >
                      <IconTrash />
                      <span>Удалить</span>
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>,
          themeTarget
        )}
    </div>
  );
}
