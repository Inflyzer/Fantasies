import React from 'react';
import { type SortMode } from './Sort';
import { IconEdit, IconSort, IconTrash } from './Icons';

interface Props {
  isOwner: boolean;
  loading: boolean;
  photosCount: number;
  displayedCount: number;
  selectedCount: number;
  viewMode: 'grid' | 'carousel';
  currentIndex: number;
  sortMode: SortMode;
  reordering: boolean;
  dragEnabled: boolean;
  savingOrder: boolean;
  onToggleDrag: () => void;
  onStartEdit: () => void;
  onDeleteSelected: () => void;
}

export default function Top({
  isOwner,
  loading,
  photosCount,
  displayedCount,
  selectedCount,
  viewMode,
  currentIndex,
  sortMode,
  reordering,
  dragEnabled,
  savingOrder,
  onToggleDrag,
  onStartEdit,
  onDeleteSelected,
}: Props) {
  const isEditGrid = sortMode === 'edit';
  const showRightAction =
    isOwner &&
    !loading &&
    photosCount > 0 &&
    viewMode === 'grid' &&
    (!reordering || isEditGrid);

  return (
    <div className="album-top-bar">
      {isEditGrid ? (
        <button
          type="button"
          className={`btn-ghost album-top-back ${dragEnabled ? 'is-drag-active' : ''}`}
          disabled={savingOrder || displayedCount <= 1}
          onClick={onToggleDrag}
          aria-label="Перетаскивание фото"
        >
          <IconSort />
        </button>
      ) : (
        <button
          type="button"
          className="btn-ghost album-top-back"
          onClick={() => window.history.back()}
          aria-label="Назад"
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
            <line x1="19" y1="12" x2="5" y2="12" />
            <polyline points="12 19 5 12 12 5" />
          </svg>
        </button>
      )}

      <div className="breadcrumbs album-top-counter">
        {isEditGrid && selectedCount > 0 ? (
          <span>
            <span className="album-del-selected-count">{selectedCount}</span>
            {' / '}
            {displayedCount}
          </span>
        ) : displayedCount === 0 && !reordering ? (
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

      {showRightAction &&
        (isEditGrid ? (
          <button
            type="button"
            className={`btn-ghost album-top-trash ${selectedCount > 0 ? 'active-red' : ''}`}
            disabled={savingOrder || selectedCount === 0}
            onClick={onDeleteSelected}
            aria-label="Удалить выбранные фото"
          >
            <IconTrash />
          </button>
        ) : (
          <button
            type="button"
            className="btn-ghost album-top-trash"
            disabled={savingOrder}
            onClick={onStartEdit}
            aria-label="Редактировать альбом"
          >
            <IconEdit />
          </button>
        ))}
    </div>
  );
}
