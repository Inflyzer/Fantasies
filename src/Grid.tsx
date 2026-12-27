import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { type UserPhoto } from './Types';
import { useGridDrag, triggerPhotoDragHaptic } from './Gridrag';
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
  avatarSourceUrl: string | null;
  deletingId: string | null;
  savingOrder: boolean;
  showQuickActions: boolean;
  editMode?: boolean;
  onSelectPhoto: (idx: number) => void;
  onEditTapPhoto?: (photo: UserPhoto) => void;
  onEditCommitOrder?: (ordered: UserPhoto[]) => void;
  onOpenAvatarCrop: (photo: UserPhoto) => void;
  onRemoveAvatar: () => void;
  onMakeFirstAtIndex: (idx: number) => void;
  onDelete: (photo: UserPhoto) => void;
  onQuickSaveOrder: (ordered: UserPhoto[]) => Promise<boolean>;
  onDragStateChange?: (isDragging: boolean) => void;
}

export default function Grid({
  isOwner,
  profileAuthor,
  photos,
  avatarSourceUrl,
  deletingId,
  savingOrder,
  showQuickActions,
  editMode = false,
  onSelectPhoto,
  onEditTapPhoto,
  onEditCommitOrder,
  onOpenAvatarCrop,
  onRemoveAvatar,
  onMakeFirstAtIndex,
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
    if (editMode) setMenuPhotoId(null);
  }, [editMode]);

  useEffect(() => {
    return () => {
      if (copyImgTimerRef.current !== null) window.clearTimeout(copyImgTimerRef.current);
      if (menuHoldTimerRef.current !== null) window.clearTimeout(menuHoldTimerRef.current);
      if (menuSuppressTimerRef.current !== null) window.clearTimeout(menuSuppressTimerRef.current);
    };
  }, []);

  useHistoryGuard(Boolean(menuPhotoId), '__photoCenterMenu', () => {
    setMenuPhotoId(null);
    return true;
  });

  const closeCenterMenu = () => {
    if (window.history.state?.__photoCenterMenu) {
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

  const canEditDrag = editMode && isOwner && !savingOrder && !deletingId;

  const {
    draggingId,
    floating,
    suppressClickRef,
    handleTileTouchStart,
    handleTileMouseDown,
  } = useGridDrag({
    canDrag: canEditDrag,
    longPressDelay: 280,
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

    const onPointerMove = (clientX: number, clientY: number) => {
      if (!menuStartPosRef.current || menuHoldTimerRef.current === null) return;
      const dist = Math.hypot(
        clientX - menuStartPosRef.current.x,
        clientY - menuStartPosRef.current.y
      );
      if (dist >= 8) {
        clearMenuHold();
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      const t = e.touches[0];
      if (t) onPointerMove(t.clientX, t.clientY);
    };

    const handleMouseMove = (e: MouseEvent) => onPointerMove(e.clientX, e.clientY);

    const handlePointerEnd = () => clearMenuHold();

    document.addEventListener('touchmove', handleTouchMove, { passive: true });
    document.addEventListener('touchend', handlePointerEnd);
    document.addEventListener('touchcancel', handlePointerEnd);
    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handlePointerEnd);

    return () => {
      clearMenuHold();
      document.removeEventListener('touchmove', handleTouchMove);
      document.removeEventListener('touchend', handlePointerEnd);
      document.removeEventListener('touchcancel', handlePointerEnd);
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handlePointerEnd);
    };
  }, [editMode]);

  const startMenuLongPress = (clientX: number, clientY: number, photo: UserPhoto) => {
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
    }, 320);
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

  const menuPhotoIdx = menuPhotoId
    ? displayedPhotos.findIndex((p) => p.id === menuPhotoId)
    : -1;
  const menuPhoto = menuPhotoIdx !== -1 ? displayedPhotos[menuPhotoIdx] : null;
  const isMenuAvatar = menuPhoto ? avatarSourceUrl === menuPhoto.url : false;

  const isFloatingAvatar = floating ? avatarSourceUrl === floating.photo.url : false;
  const portalTarget = document.querySelector('.album-overlay') || document.body;

  return (
    <div className={`album-grid-scroll ${draggingId ? 'is-dragging' : ''}`}>
      <div ref={gridRef} className="photo-grid">
        {displayedPhotos.map((photo, idx) => (
          <Tile
            key={photo.id}
            photo={photo}
            index={idx}
            isAvatar={avatarSourceUrl === photo.url}
            isDeleting={deletingId === photo.id}
            showQuickActions={showQuickActions}
            isOwner={isOwner}
            isCopiedImg={copiedImgId === photo.id}
            isCopiedLink={copiedKey === `photo_${photo.id}`}
            isDownloading={downloadingId === photo.id}
            canLongPressDrag={canEditDrag}
            isDragging={draggingId === photo.id}
            onTouchStart={(e) => {
              if (editMode) {
                handleTileTouchStart(e, photo);
              } else {
                const t = e.touches[0];
                if (t) startMenuLongPress(t.clientX, t.clientY, photo);
              }
            }}
            onMouseDown={(e) => {
              if (editMode) {
                handleTileMouseDown(e, photo);
              } else if (e.button === 0) {
                startMenuLongPress(e.clientX, e.clientY, photo);
              }
            }}
            onClick={() => {
              if (suppressClickRef.current || menuSuppressClickRef.current || draggingId) return;
              if (editMode) {
                onEditTapPhoto?.(photo);
                window.setTimeout(() => {
                  captureCurrentRects();
                }, 220);
              } else {
                onSelectPhoto(idx);
              }
            }}
            onQuickMakeFirst={() => {
              if (suppressClickRef.current || draggingId) return;
              onMakeFirstAtIndex(idx);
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
                    disabled={savingOrder || menuPhotoIdx === 0}
                    onClick={async () => {
                      const targetIdx = menuPhotoIdx;
                      closeCenterMenu();
                      if (targetIdx <= 0) return;
                      if (!confirm('Сделать это фото первым?')) return;
                      const next = [...displayedPhotos];
                      const [picked] = next.splice(targetIdx, 1);
                      next.unshift(picked);
                      await onQuickSaveOrder(next);
                    }}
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
                    onClick={() => {
                      const target = menuPhoto;
                      closeCenterMenu();
                      onOpenAvatarCrop(target);
                    }}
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
                      onClick={() => {
                        const target = menuPhoto;
                        closeCenterMenu();
                        onOpenAvatarCrop(target);
                      }}
                    >
                      <IconAvatar />
                      <span>Изменить область</span>
                    </button>

                    <button
                      type="button"
                      className="album-dropdown-item"
                      disabled={savingOrder}
                      onClick={() => {
                        closeCenterMenu();
                        onRemoveAvatar();
                      }}
                    >
                      <IconAvatar />
                      <span>Убрать с аватарки</span>
                    </button>
                  </>
                )}

                <button
                  type="button"
                  className="album-dropdown-item"
                  disabled={downloadingId === menuPhoto.id}
                  onClick={() => {
                    const target = menuPhoto;
                    closeCenterMenu();
                    handleQuickDownload(target);
                  }}
                >
                  <IconDownload />
                  <span>{downloadingId === menuPhoto.id ? 'Скачиваем...' : 'Скачать'}</span>
                </button>

                <button
                  type="button"
                  className="album-dropdown-item"
                  onClick={() => {
                    const target = menuPhoto;
                    const idx = menuPhotoIdx;
                    closeCenterMenu();
                    handleQuickShare(target, idx);
                  }}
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
                  onClick={() => {
                    const target = menuPhoto;
                    closeCenterMenu();
                    handleQuickCopy(target);
                  }}
                >
                  {copiedImgId === menuPhoto.id ? <IconCheck /> : <IconCopy />}
                  <span>
                    {copiedImgId === menuPhoto.id ? 'Скопировано в буфер' : 'Копировать'}
                  </span>
                </button>

                {isOwner && (
                  <button
                    type="button"
                    className="album-dropdown-item is-danger"
                    disabled={savingOrder || Boolean(deletingId)}
                    onClick={() => {
                      const target = menuPhoto;
                      if (!confirm('Удалить эту фотографию?')) return;
                      closeCenterMenu();
                      captureCurrentRects();
                      onDelete(target);
                    }}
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
    </div>
  );
}
