import React from 'react';
import { useOutsideDismiss } from './Dismiss';

interface Props {
  menuOpen: boolean;
  hasRooms: boolean;
  onBack: () => void;
  onToggleMenu: () => void;
  onCloseMenu: () => void;
  onOpenSearch: () => void;
  onHideAll: () => void;
}

export default function Dmheader({
  menuOpen,
  hasRooms,
  onBack,
  onToggleMenu,
  onCloseMenu,
  onOpenSearch,
  onHideAll,
}: Props) {
  const menuRef = useOutsideDismiss(menuOpen, onCloseMenu);

  return (
    <div className="chat-top-bar">
      <button
        type="button"
        className="chat-sq-btn"
        onClick={onBack}
        aria-label="Назад"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <line x1="19" y1="12" x2="5" y2="12" />
          <polyline points="12 19 5 12 12 5" />
        </svg>
      </button>

      <div className="chat-top-title">Личка</div>

      <div ref={menuRef} className="chat-menu-anchor">
        <button
          type="button"
          className="chat-sq-btn"
          onClick={onToggleMenu}
          aria-label="Меню лички"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="8" y1="6" x2="21" y2="6" />
            <line x1="8" y1="12" x2="21" y2="12" />
            <line x1="8" y1="18" x2="21" y2="18" />
            <circle cx="4" cy="6" r="1" fill="currentColor" stroke="none" />
            <circle cx="4" cy="12" r="1" fill="currentColor" stroke="none" />
            <circle cx="4" cy="18" r="1" fill="currentColor" stroke="none" />
          </svg>
        </button>

        {menuOpen && (
          <div className="chat-dropdown-menu">
            <button
              type="button"
              className="chat-dropdown-item"
              disabled={!hasRooms}
              onClick={onOpenSearch}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <span>Поиск</span>
            </button>

            <div className="chat-dropdown-divider" />

            <button
              type="button"
              className="chat-dropdown-item is-danger"
              disabled={!hasRooms}
              onClick={onHideAll}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
              <span>Убрать все диалоги</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
