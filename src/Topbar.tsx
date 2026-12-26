import React, { useEffect, useState } from 'react';
import { useOutsideDismiss } from './Dismiss';
import DropMenu, { type DropMenuProps } from './Dropmenu';

interface Props extends Omit<DropMenuProps, 'onCloseMenu'> {
  loading: boolean;
  displayedCount?: number;
  isDraggingTile?: boolean;
  uploadingPct?: number | null;
  zipPct?: number | null;
  onBack: () => void;
  onCounterClick?: () => void;
}

const ListIcon = () => (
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

  useEffect(() => {
    if (props.isDraggingTile) setMenuOpen(false);
  }, [props.isDraggingTile]);

  useOutsideDismiss(menuOpen, () => setMenuOpen(false));

  useEffect(() => {
    const albumRoot = document.querySelector('.album-overlay') as HTMLElement | null;
    if (!albumRoot) return;
    if (menuOpen) albumRoot.classList.add('is-menu-open');
    else albumRoot.classList.remove('is-menu-open');
    return () => albumRoot.classList.remove('is-menu-open');
  }, [menuOpen]);

  const count = props.photosCount > 0 ? props.photosCount : (props.displayedCount ?? 0);
  const showRightAction = !props.loading && (props.viewMode === 'grid' || props.viewMode === 'carousel');
  const canClickCounter =
    !props.isDraggingTile && !props.loading && count > 0 && Boolean(props.onCounterClick);

  const counterText =
    count === 0
      ? props.isOwner
        ? 'Мои фото'
        : 'Фото'
      : props.viewMode === 'carousel'
      ? `${props.currentIndex + 1} / ${count}`
      : String(count);

  return (
    <div className="album-top-bar">
      <button
        type="button"
        className="btn-ghost album-top-back"
        onClick={() => {
          setMenuOpen(false);
          props.onBack();
        }}
        aria-label="Назад"
      >
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <line x1="19" y1="12" x2="5" y2="12" />
          <polyline points="12 19 5 12 12 5" />
        </svg>
      </button>

      <div
        className={`album-top-counter ${canClickCounter ? 'is-clickable' : ''}`}
        onClick={() => {
          if (!canClickCounter) return;
          setMenuOpen(false);
          props.onCounterClick?.();
        }}
      >
        <span className="album-top-counter-text">{counterText}</span>
      </div>

      {showRightAction && (
        <div className="album-menu-anchor">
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
              <ListIcon />
            )}
          </button>

          {menuOpen && (
            <div data-dismiss-menu="true" className="album-dropdown-menu">
              <DropMenu
                {...props}
                onCloseMenu={() => setMenuOpen(false)}
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
