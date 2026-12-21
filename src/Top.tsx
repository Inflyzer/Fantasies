import React, { useEffect, useRef } from 'react';
import { type SortMode } from './Sort';
import { IconTrash } from './Icons';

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
  const holdTimerRef = useRef<number | null>(null);
  const longTriggeredRef = useRef(false);

  const isDeleteSelectMode = sortMode === 'delete';
  const isQuickDeleteMode = sortMode === 'quick-delete';
  const isAnyDeleteMode = isDeleteSelectMode || isQuickDeleteMode;

  const showTrash =
    isOwner &&
    !loading &&
    photosCount > 0 &&
    viewMode === 'grid' &&
    (!reordering || isAnyDeleteMode);

  const clearTimer = () => {
    if (holdTimerRef.current) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
  };

  useEffect(() => {
    return () => clearTimer();
  }, []);

  const handlePointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    if (savingOrder) return;
    longTriggeredRef.current = false;
    clearTimer();
    holdTimerRef.current = window.setTimeout(() => {
      holdTimerRef.current = null;
      longTriggeredRef.current = true;
      if (isQuickDeleteMode) {
        onCloseMode();
      } else {
        onStartMode('quick-delete');
      }
    }, 450);
  };

  const handleClick = () => {
    if (longTriggeredRef.current) {
      longTriggeredRef.current = false;
      return;
    }
    if (isAnyDeleteMode) {
      onCloseMode();
    } else {
      onStartMode('delete');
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

      {showTrash && (
        <button
          type="button"
          className={`btn-ghost album-top-trash ${isDeleteSelectMode ? 'active-red' : ''} ${
            isQuickDeleteMode ? 'active-yellow' : ''
          }`}
          disabled={savingOrder}
          onPointerDown={handlePointerDown}
          onPointerUp={clearTimer}
          onPointerLeave={clearTimer}
          onPointerCancel={clearTimer}
          onContextMenu={(e) => e.preventDefault()}
          onClick={handleClick}
          aria-label="Режим удаления"
        >
          <IconTrash />
        </button>
      )}
    </div>
  );
}
