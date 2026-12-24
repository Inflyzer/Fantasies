import React, { useEffect, useRef, useState } from 'react';
import { type DropZoneAction } from './Drag';
import {
  IconAvatar,
  IconCheck,
  IconCopy,
  IconDownload,
  IconEdit,
  IconFirst,
  IconGrid,
  IconPlus,
  IconShare,
  IconTop,
  IconTrash,
} from './Icons';

interface Props {
  isOwner: boolean;
  loading: boolean;
  photosCount: number;
  displayedCount: number;
  viewMode: 'grid' | 'carousel';
  currentIndex: number;
  savingOrder: boolean;
  isDraggingTile?: boolean;
  hoverZone?: DropZoneAction;
  uploadingPct?: number | null;
  zipPct?: number | null;
  deletingAll?: boolean;
  albumCopied?: boolean;
  isActiveAvatar?: boolean;
  downloadingSingle?: boolean;
  copyingImage?: boolean;
  imageCopied?: boolean;
  onBack: () => void;
  onAddPhotos?: () => void;
  onDownloadZip?: () => void;
  onShareAlbum?: () => void;
  onDeleteAll?: () => void;
  onMakeFirst?: () => void;
  onSetAvatar?: () => void;
  onDeleteCurrent?: () => void;
  onGoFirst?: () => void;
  onShowGrid?: () => void;
  onDownloadSingle?: () => void;
  onSharePhoto?: () => void;
  onCopyPhoto?: () => void;
}

export default function Top({
  isOwner,
  loading,
  photosCount,
  displayedCount,
  viewMode,
  currentIndex,
  savingOrder,
  isDraggingTile = false,
  hoverZone = null,
  uploadingPct = null,
  zipPct = null,
  deletingAll = false,
  albumCopied = false,
  isActiveAvatar = false,
  downloadingSingle = false,
  copyingImage = false,
  imageCopied = false,
  onBack,
  onAddPhotos,
  onDownloadZip,
  onShareAlbum,
  onDeleteAll,
  onMakeFirst,
  onSetAvatar,
  onDeleteCurrent,
  onGoFirst,
  onShowGrid,
  onDownloadSingle,
  onSharePhoto,
  onCopyPhoto,
}: Props) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuWrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isDraggingTile) {
      setMenuOpen(false);
    }
  }, [isDraggingTile]);

  useEffect(() => {
    if (!menuOpen) return;

    let swallowClicks = false;

    const handleOutside = (e: Event) => {
      if (menuWrapRef.current && !menuWrapRef.current.contains(e.target as Node)) {
        swallowClicks = true;
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation?.();
        setMenuOpen(false);
      }
    };

    const handleGhostEvent = (e: Event) => {
      if (!swallowClicks) return;
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation?.();
    };

    document.addEventListener('pointerdown', handleOutside, true);
    document.addEventListener('touchstart', handleOutside, { capture: true, passive: false });
    document.addEventListener('mousedown', handleOutside, true);
    document.addEventListener('touchend', handleGhostEvent, { capture: true, passive: false });
    document.addEventListener('mouseup', handleGhostEvent, true);
    document.addEventListener('click', handleGhostEvent, true);

    return () => {
      document.removeEventListener('pointerdown', handleOutside, true);
      document.removeEventListener('touchstart', handleOutside, true);
      document.removeEventListener('mousedown', handleOutside, true);
      document.removeEventListener('touchend', handleGhostEvent, true);
      document.removeEventListener('mouseup', handleGhostEvent, true);
      document.removeEventListener('click', handleGhostEvent, true);
    };
  }, [menuOpen]);

  const showRightAction = !loading && (viewMode === 'grid' || viewMode === 'carousel');

  return (
    <div className="album-top-bar">
      {isDraggingTile ? (
        <div
          data-drop-zone="avatar"
          className={`btn-ghost album-top-back album-drop-zone ${
            hoverZone === 'avatar' ? 'is-hover-avatar' : ''
          }`}
          aria-label="Сделать аватаркой"
        >
          <IconAvatar />
        </div>
      ) : (
        <button
          type="button"
          className="btn-ghost album-top-back"
          onClick={onBack}
          aria-label="Назад"
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
            <line x1="19" y1="12" x2="5" y2="12" />
            <polyline points="12 19 5 12 12 5" />
          </svg>
        </button>
      )}

      <div className="breadcrumbs album-top-counter">
        {displayedCount === 0 ? (
          isOwner ? (
            'Мои фото'
          ) : (
            'Фото'
          )
        ) : viewMode === 'carousel' ? (
          `${currentIndex + 1} / ${photosCount}`
        ) : (
          `${displayedCount}`
        )}
      </div>

      {isDraggingTile ? (
        <div
          data-drop-zone="delete"
          className={`btn-ghost album-top-trash album-drop-zone ${
            hoverZone === 'delete' ? 'is-hover-delete' : ''
          }`}
          aria-label="Удалить"
        >
          <IconTrash />
        </div>
      ) : (
        showRightAction && (
          <div ref={menuWrapRef} className="album-menu-anchor">
            <button
              type="button"
              className="btn-ghost album-top-trash"
              disabled={savingOrder}
              onClick={() => setMenuOpen((v) => !v)}
              aria-label="Меню"
            >
              {viewMode === 'grid' && uploadingPct !== null ? (
                <span className="album-pct-label">{uploadingPct}%</span>
              ) : viewMode === 'grid' && zipPct !== null ? (
                <span className="album-pct-label">{zipPct}%</span>
              ) : (
                <IconEdit />
              )}
            </button>

            {menuOpen &&
              (viewMode === 'carousel' ? (
                <div className="album-dropdown-menu">
                  {isOwner && photosCount > 1 && (
                    <button
                      type="button"
                      className="album-dropdown-item"
                      disabled={savingOrder || currentIndex === 0}
                      onClick={() => {
                        setMenuOpen(false);
                        onMakeFirst?.();
                      }}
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
                      onClick={() => {
                        setMenuOpen(false);
                        onSetAvatar?.();
                      }}
                    >
                      <IconAvatar />
                      <span>{isActiveAvatar ? 'Убрать с аватарки' : 'Сделать аватаркой'}</span>
                    </button>
                  )}

                  {photosCount > 1 && (
                    <button
                      type="button"
                      className="album-dropdown-item"
                      disabled={currentIndex === 0}
                      onClick={() => {
                        setMenuOpen(false);
                        onGoFirst?.();
                      }}
                    >
                      <IconFirst />
                      <span>К первой</span>
                    </button>
                  )}

                  <button
                    type="button"
                    className="album-dropdown-item"
                    onClick={() => {
                      setMenuOpen(false);
                      onShowGrid?.();
                    }}
                  >
                    <IconGrid />
                    <span>Плитка</span>
                  </button>

                  <button
                    type="button"
                    className="album-dropdown-item"
                    disabled={downloadingSingle}
                    onClick={() => {
                      setMenuOpen(false);
                      onDownloadSingle?.();
                    }}
                  >
                    <IconDownload />
                    <span>{downloadingSingle ? 'Скачиваем...' : 'Скачать'}</span>
                  </button>

                  <button
                    type="button"
                    className="album-dropdown-item"
                    onClick={() => {
                      setMenuOpen(false);
                      onSharePhoto?.();
                    }}
                  >
                    {albumCopied ? <IconCheck /> : <IconShare />}
                    <span>{albumCopied ? 'Ссылка скопирована' : 'Поделиться'}</span>
                  </button>

                  <button
                    type="button"
                    className="album-dropdown-item"
                    disabled={copyingImage}
                    onClick={() => {
                      setMenuOpen(false);
                      onCopyPhoto?.();
                    }}
                  >
                    {imageCopied ? <IconCheck /> : <IconCopy />}
                    <span>
                      {copyingImage
                        ? 'Копируем...'
                        : imageCopied
                        ? 'Скопировано в буфер'
                        : 'Копировать'}
                    </span>
                  </button>

                  {isOwner && (
                    <button
                      type="button"
                      className="album-dropdown-item is-danger"
                      disabled={savingOrder}
                      onClick={() => {
                        setMenuOpen(false);
                        onDeleteCurrent?.();
                      }}
                    >
                      <IconTrash />
                      <span>Удалить</span>
                    </button>
                  )}
                </div>
              ) : (
                <div className="album-dropdown-menu">
                  {isOwner && (
                    <button
                      type="button"
                      className="album-dropdown-item"
                      disabled={uploadingPct !== null || deletingAll}
                      onClick={() => {
                        setMenuOpen(false);
                        onAddPhotos?.();
                      }}
                    >
                      <IconPlus />
                      <span>
                        {uploadingPct !== null ? `Загрузка (${uploadingPct}%)` : 'Добавить фото'}
                      </span>
                    </button>
                  )}

                  {photosCount > 0 && (
                    <button
                      type="button"
                      className="album-dropdown-item"
                      disabled={zipPct !== null || deletingAll}
                      onClick={() => {
                        setMenuOpen(false);
                        onDownloadZip?.();
                      }}
                    >
                      <IconDownload />
                      <span>
                        {zipPct !== null ? `Архив (${zipPct}%)` : 'Скачать все фото'}
                      </span>
                    </button>
                  )}

                  <button
                    type="button"
                    className="album-dropdown-item"
                    disabled={deletingAll}
                    onClick={() => {
                      setMenuOpen(false);
                      onShareAlbum?.();
                    }}
                  >
                    {albumCopied ? <IconCheck /> : <IconShare />}
                    <span>{albumCopied ? 'Ссылка скопирована' : 'Поделиться альбомом'}</span>
                  </button>

                  {isOwner && photosCount > 0 && (
                    <button
                      type="button"
                      className="album-dropdown-item is-danger"
                      disabled={deletingAll || uploadingPct !== null}
                      onClick={() => {
                        setMenuOpen(false);
                        onDeleteAll?.();
                      }}
                    >
                      <IconTrash />
                      <span>{deletingAll ? 'Удаление...' : 'Удалить все фото'}</span>
                    </button>
                  )}
                </div>
              ))}
          </div>
        )
      )}
    </div>
  );
}
