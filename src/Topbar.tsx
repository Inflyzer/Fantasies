import React, { useEffect, useRef, useState } from 'react';
import { type DropZoneAction } from './Gridrag';
import { IconAvatar, IconTrash } from './Acticons';
import { IconCheck, IconClose, IconReset, IconUndo } from './Navicons';
import { useOutsideDismiss } from './Dismiss';
import DropMenu, { type DropMenuProps } from './Dropmenu';

interface Props extends Omit<DropMenuProps, 'onCloseMenu'> {
  loading: boolean;
  displayedCount: number;
  editMode?: boolean;
  canUndo?: boolean;
  canReset?: boolean;
  isDraggingTile?: boolean;
  hoverZone?: DropZoneAction;
  uploadingPct?: number | null;
  zipPct?: number | null;
  onBack: () => void;
  onCounterClick?: () => void;
  onCounterLongPress?: () => void;
  onCancelEdit?: () => void;
  onResetEdit?: () => void;
  onUndoEdit?: () => void;
  onConfirmEdit?: () => void;
}

const IconListMenu = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="8" y1="6" x2="21" y2="6" />
    <line x1="8" y1="12" x2="21" y2="12" />
    <line x1="8" y1="18" x2="21" y2="18" />
    <circle cx="4" cy="6" r="1" fill="currentColor" stroke="none" />
    <circle cx="4" cy="12" r="1" fill="currentColor" stroke="none" />
    <circle cx="4" cy="18" r="1" fill="currentColor" stroke="none" />
  </svg>
);

export default function TopBar(props: Props) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useOutsideDismiss(menuOpen, () => setMenuOpen(false));

  const holdTimerRef = useRef<number | null>(null);
  const longPressedRef = useRef(false);

  useEffect(() => {
    if (props.isDraggingTile || props.editMode) setMenuOpen(false);
  }, [props.isDraggingTile, props.editMode]);

  useEffect(() => {
    return () => {
      if (holdTimerRef.current !== null) window.clearTimeout(holdTimerRef.current);
    };
  }, []);

  const showRightAction = !props.loading && (props.viewMode === 'grid' || props.viewMode === 'carousel');
  const canClickCounter =
    !props.isDraggingTile && !props.loading && props.displayedCount > 0 && Boolean(props.onCounterClick);
  const canLongPressCounter =
    props.viewMode === 'grid' &&
    !props.editMode &&
    !props.isDraggingTile &&
    !props.loading &&
    props.isOwner &&
    props.displayedCount > 0 &&
    Boolean(props.onCounterLongPress);

  const clearHoldTimer = () => {
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
  };

  const handleCounterStart = () => {
    longPressedRef.current = false;
    clearHoldTimer();
    if (!canLongPressCounter) return;
    holdTimerRef.current = window.setTimeout(() => {
      holdTimerRef.current = null;
      longPressedRef.current = true;
      props.onCounterLongPress?.();
    }, 340);
  };

  const handleCounterEnd = () => {
    clearHoldTimer();
  };

  const handleCounterClick = () => {
    if (longPressedRef.current) {
      longPressedRef.current = false;
      return;
    }
    if (!canClickCounter) return;
    props.onCounterClick?.();
  };

  if (props.viewMode === 'grid' && props.editMode) {
    return (
      <div className="album-top-bar">
        <button
          type="button"
          className="btn-ghost album-top-sq"
          disabled={props.savingOrder}
          onClick={props.onCancelEdit}
          aria-label="Отменить"
        >
          <IconClose />
        </button>

        <button
          type="button"
          className="btn-ghost album-top-sq"
          disabled={!props.canReset || props.savingOrder}
          onClick={props.onResetEdit}
          aria-label="Сбросить"
        >
          <IconReset />
        </button>

        <div
          className={`breadcrumbs album-top-counter ${canClickCounter ? 'is-clickable' : ''}`}
          onClick={handleCounterClick}
        >
          {props.displayedCount}
        </div>

        <button
          type="button"
          className="btn-ghost album-top-sq"
          disabled={!props.canUndo || props.savingOrder}
          onClick={props.onUndoEdit}
          aria-label="Шаг назад"
        >
          <IconUndo />
        </button>

        <button
          type="button"
          className="btn-ghost album-top-sq is-confirm"
          disabled={props.savingOrder}
          onClick={props.onConfirmEdit}
          aria-label="Сохранить"
        >
          <IconCheck />
        </button>
      </div>
    );
  }

  return (
    <div className="album-top-bar">
      {props.isDraggingTile ? (
        <div
          data-drop-zone="avatar"
          className={`btn-ghost album-top-back album-drop-zone ${
            props.hoverZone === 'avatar' ? 'is-hover-avatar' : ''
          }`}
          aria-label="Сделать аватаркой"
        >
          <IconAvatar />
        </div>
      ) : (
        <button
          type="button"
          className="btn-ghost album-top-back"
          onClick={props.onBack}
          aria-label="Назад"
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
            <line x1="19" y1="12" x2="5" y2="12" />
            <polyline points="12 19 5 12 12 5" />
          </svg>
        </button>
      )}

      <div
        className={`breadcrumbs album-top-counter ${canClickCounter ? 'is-clickable' : ''}`}
        onTouchStart={handleCounterStart}
        onTouchEnd={handleCounterEnd}
        onTouchCancel={handleCounterEnd}
        onMouseDown={handleCounterStart}
        onMouseUp={handleCounterEnd}
        onMouseLeave={handleCounterEnd}
        onContextMenu={(e) => e.preventDefault()}
        onClick={handleCounterClick}
      >
        {props.displayedCount === 0 ? (
          props.isOwner ? 'Мои фото' : 'Фото'
        ) : props.viewMode === 'carousel' ? (
          `${props.currentIndex + 1} / ${props.photosCount}`
        ) : (
          `${props.displayedCount}`
        )}
      </div>

      {props.isDraggingTile ? (
        <div
          data-drop-zone="delete"
          className={`btn-ghost album-top-trash album-drop-zone ${
            props.hoverZone === 'delete' ? 'is-hover-delete' : ''
          }`}
          aria-label="Удалить"
        >
          <IconTrash />
        </div>
      ) : (
        showRightAction && (
          <div ref={menuRef} className="album-menu-anchor">
            <button
              type="button"
              className="btn-ghost album-top-trash"
              disabled={props.savingOrder}
              onClick={() => setMenuOpen((v) => !v)}
              aria-label="Меню"
            >
              {props.viewMode === 'grid' && props.uploadingPct !== null ? (
                <span className="album-pct-label">{props.uploadingPct}%</span>
              ) : props.viewMode === 'grid' && props.zipPct !== null ? (
                <span className="album-pct-label">{props.zipPct}%</span>
              ) : (
                <IconListMenu />
              )}
            </button>

            {menuOpen && (
              <DropMenu
                {...props}
                onCloseMenu={() => setMenuOpen(false)}
              />
            )}
          </div>
        )
      )}
    </div>
  );
}
