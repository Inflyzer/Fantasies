import React from 'react';
import { type SortMode } from './Sort';
import { IconGear } from './Icons';

interface Props {
  isOwner: boolean;
  loading: boolean;
  photosCount: number;
  displayedCount: number;
  selectedDeleteCount: number;
  viewMode: 'grid' | 'carousel';
  currentIndex: number;
  sortMode: SortMode;
  reordering: boolean;
  savingOrder: boolean;
  onStartMode: (mode: 'delete' | 'quick-delete') => void;
  onCloseMode: () => void;
}

export default function Top({
  isOwner,
  loading,
  photosCount,
  displayedCount,
  selectedDeleteCount,
  viewMode,
  currentIndex,
  sortMode,
  reordering,
  savingOrder,
  onStartMode,
  onCloseMode,
}: Props) {
  const isDeleteSelectMode = sortMode === 'delete';
  const isQuickDeleteMode = sortMode === 'quick-delete';
  const isAnyDeleteMode = isDeleteSelectMode || isQuickDeleteMode;

  const showGear =
    isOwner &&
    !loading &&
    photosCount > 0 &&
    viewMode === 'grid' &&
    (!reordering || isAnyDeleteMode);

  const handleCycleMode = () => {
    if (savingOrder) return;
    if (!isAnyDeleteMode) {
      onStartMode('delete');
    } else if (isDeleteSelectMode) {
      onStartMode('quick-delete');
    } else {
      onCloseMode();
    }
  };

  const toneClass = isDeleteSelectMode
    ? 'is-delete-red'
    : isQuickDeleteMode
    ? 'is-delete-yellow'
    : '';

  return (
    <div className={`album-top-bar ${toneClass}`}>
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

      <div className="breadcrumbs album-top-counter">
        {isDeleteSelectMode ? (
          <span>
            <span className="album-del-selected-count">{selectedDeleteCount}</span>
            {' / '}
            {photosCount}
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

      {showGear && (
        <button
          type="button"
          className={`btn-ghost album-top-trash ${isDeleteSelectMode ? 'active-red' : ''} ${
            isQuickDeleteMode ? 'active-yellow' : ''
          }`}
          disabled={savingOrder}
          onClick={handleCycleMode}
          aria-label="Режим правки и удаления"
        >
          <IconGear />
        </button>
      )}
    </div>
  );
}
