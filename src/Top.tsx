import React from 'react';
import { type SortMode } from './Sort';
import { IconClose, IconEdit, IconSort } from './Icons';

interface Props {
  isOwner: boolean;
  loading: boolean;
  photosCount: number;
  displayedCount: number;
  viewMode: 'grid' | 'carousel';
  currentIndex: number;
  sortMode: SortMode;
  reordering: boolean;
  dragEnabled: boolean;
  savingOrder: boolean;
  onToggleDrag: () => void;
  onStartEdit: () => void;
  onCancelEdit: () => void;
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
  dragEnabled,
  savingOrder,
  onToggleDrag,
  onStartEdit,
  onCancelEdit,
}: Props) {
  const isEditGrid = sortMode === 'edit';
  const showRightAction =
    isOwner &&
    !loading &&
    photosCount > 0 &&
    (reordering || viewMode === 'grid' || (viewMode === 'carousel' && photosCount > 1));

  return (
    <div className="album-top-bar">
      {isEditGrid ? (
        <button
          type="button"
          className={`btn-ghost album-top-back ${dragEnabled ? 'is-drag-active' : ''}`}
          disabled={savingOrder || displayedCount <= 1}
          onClick={onToggleDrag}
          aria-label="Перемещение фото"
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

      {showRightAction &&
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
