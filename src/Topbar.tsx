import React, { useEffect, useState } from 'react';
import { type DropZoneAction } from './Gridrag';
import { IconAvatar, IconEdit, IconTrash } from './Acticons';
import DropMenu, { type DropMenuProps } from './Dropmenu';

interface Props extends Omit<DropMenuProps, 'onCloseMenu'> {
  loading: boolean;
  displayedCount: number;
  isDraggingTile?: boolean;
  hoverZone?: DropZoneAction;
  uploadingPct?: number | null;
  zipPct?: number | null;
  onBack: () => void;
  onCounterClick?: () => void;
}

export default function TopBar(props: Props) {
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (props.isDraggingTile) setMenuOpen(false);
  }, [props.isDraggingTile]);

  useEffect(() => {
    const albumRoot = document.querySelector('.album-overlay') as HTMLElement | null;
    if (!albumRoot) return;
    if (menuOpen) albumRoot.classList.add('is-menu-open');
    else albumRoot.classList.remove('is-menu-open');
    return () => albumRoot.classList.remove('is-menu-open');
  }, [menuOpen]);

  const showRightAction = !props.loading && (props.viewMode === 'grid' || props.viewMode === 'carousel');
  const canClickCounter =
    !props.isDraggingTile && !props.loading && props.photosCount > 0 && Boolean(props.onCounterClick);

  const handleBackdropClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setMenuOpen(false);
  };

  return (
    <>
      {menuOpen && (
        <div
          className="album-menu-backdrop"
          onTouchStart={(e) => e.stopPropagation()}
          onMouseDown={(e) => e.stopPropagation()}
          onClick={handleBackdropClick}
        />
      )}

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
        )}

        <div
          className={`breadcrumbs album-top-counter ${canClickCounter ? 'is-clickable' : ''}`}
          onClick={() => {
            if (!canClickCounter) return;
            setMenuOpen(false);
            props.onCounterClick?.();
          }}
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
                  <IconEdit />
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
    </>
  );
}
