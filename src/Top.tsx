import React from 'react';
import { type SortMode } from './Sort';
import { IconClose, IconEdit, IconGrid, IconList, IconSort } from './Icons';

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
  onStartEdit: () => void;
  onCancelEdit: () => void;
  onToggleSortView: () => void;
  onBack: () => void;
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
  onStartEdit,
  onCancelEdit,
  onToggleSortView,
  onBack,
}: Props) {
  const isEditGrid = sortMode === 'edit';
  const isListView = sortMode === 'list';

  const showRightAction =
    isOwner &&
    !loading &&
    photosCount > 0 &&
    (reordering || viewMode === 'grid' || (viewMode === 'carousel' && photosCount > 1));

  return (
    <div className={`album-top-bar ${reordering ? 'is-edit-solid' : ''}`}>
      {isEditGrid ? (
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
        ) : viewMode === 'carousel' ? (
          <button
            type="button"
            className="btn-ghost album-top-trash"
            disabled={savingOrder}
            onClick={onStartEdit}
            aria-label="Изменить порядок"
          >
            <IconSort />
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
