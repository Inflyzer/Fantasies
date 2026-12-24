import React, { useEffect, useRef, useState } from 'react';
import { type SortMode } from './Sort';
import { type DropZoneAction } from './Drag';
import {
  IconAvatar,
  IconCheck,
  IconClose,
  IconCopy,
  IconDownload,
  IconEdit,
  IconFirst,
  IconGrid,
  IconList,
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
  sortMode: SortMode;
  reordering: boolean;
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
  onStartEdit: () => void;
  onCancelEdit: () => void;
  onToggleSortView: () => void;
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
  sortMode,
  reordering,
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
  onStartEdit,
  onCancelEdit,
  onToggleSortView,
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

  const isEditGrid = sortMode === 'edit';
  const isListView = sortMode === 'list';

  useEffect(() => {
    if (reordering || isDraggingTile) {
      setMenuOpen(false);
    }
  }, [reordering, isDraggingTile]);

  useEffect(() => {
    if (!menuOpen) return;
    const handleOutside = (e: MouseEvent | TouchEvent) => {
      if (menuWrapRef.current && !menuWrapRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('touchstart', handleOutside);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
    };
  }, [menuOpen]);

  const showRightAction =
    !loading && (reordering || viewMode === 'grid' || viewMode === 'carousel');

  return (
    <div className={`album-top-bar ${reordering ? 'is-edit-solid' : ''}`}>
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
      ) : isEditGrid ? (
        <button
          type="button"
          className="btn-ghost album-top-back"
          disabled={savingOrder || displayedCount <= 1}
          onClick={onToggleSortView}
          aria-label="Вид списком"
        >
          <IconList />
        </button>
      ) : isListView ? (
        <button
          type="button"
          className="btn-ghost album-top-back"
          disabled={savingOrder}
          onClick={onToggleSortView}
          aria-label="Вид сеткой"
        >
          <IconGrid />
        </button>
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
        {displayedCount === 0 && !reordering ? (
          isOwner ? (
            'Мои фото'
          ) : (
            'Фото'
          )
        ) : !reordering && viewMode === 'carousel' ? (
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
        showRightAction &&
        (reordering ? (
          <button
            type="button"
            className="btn-ghost album-top-trash"
            disabled={savingOrder}
            onClick={onCancelEdit}
            aria-label="Выйти без сохранения"
          >
            <IconClose />
          </button>
        ) : viewMode === 'carousel' ? (
          <div ref={menuWrapRef} className="album-menu-anchor">
            <button
              type="button"
              className="btn-ghost album-top-trash"
              disabled={savingOrder}
              onClick={() => setMenuOpen((v) => !v)}
              aria-label="Меню фото"
            >
              <IconEdit />
            </button>

            {menuOpen && (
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
            )}
          </div>
        ) : (
          <div ref={menuWrapRef} className="album-menu-anchor">
            <button
              type="button"
              className="btn-ghost album-top-trash"
              disabled={savingOrder}
              onClick={() => setMenuOpen((v) => !v)}
              aria-label="Меню альбома"
            >
              {uploadingPct !== null ? (
                <span className="album-pct-label">{uploadingPct}%</span>
              ) : zipPct !== null ? (
                <span className="album-pct-label">{zipPct}%</span>
              ) : (
                <IconEdit />
              )}
            </button>

            {menuOpen && (
              <div className="album-dropdown-menu">
                {isOwner && photosCount > 0 && (
                  <button
                    type="button"
                    className="album-dropdown-item"
                    onClick={() => {
                      setMenuOpen(false);
                      onStartEdit();
                    }}
                  >
                    <IconEdit />
                    <span>Редактировать</span>
                  </button>
                )}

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
            )}
          </div>
        ))
      )}
    </div>
  );
}
