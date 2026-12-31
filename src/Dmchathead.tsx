import React from 'react';
import { useOutsideDismiss } from './Dismiss';
import { SparkArt } from './Arts';

interface Props {
  peerDisplayNick: string;
  peerAvatar: string | null;
  menuOpen: boolean;
  onBack: () => void;
  onOpenProfile: () => void;
  onToggleMenu: () => void;
  onCloseMenu: () => void;
  onOpenSearch: () => void;
  onHideDialog: () => void;
}

export default function Dmchathead({
  peerDisplayNick,
  peerAvatar,
  menuOpen,
  onBack,
  onOpenProfile,
  onToggleMenu,
  onCloseMenu,
  onOpenSearch,
  onHideDialog,
}: Props) {
  const menuRef = useOutsideDismiss(menuOpen, onCloseMenu);

  return (
    <div className="chat-top-bar">
      <button type="button" className="chat-sq-btn" onClick={onBack} aria-label="Назад">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <line x1="19" y1="12" x2="5" y2="12" />
          <polyline points="12 19 5 12 12 5" />
        </svg>
      </button>

      <div
        role="button"
        tabIndex={0}
        className="chat-top-title chat-top-title-btn chat-top-peer"
        onClick={onOpenProfile}
      >
        <div
          className={`chat-top-peer-avatar ${!peerAvatar ? 'is-placeholder' : ''}`}
          style={{ flex: '0 0 44px', width: 44, height: 44, minWidth: 44, maxWidth: 44, minHeight: 44, maxHeight: 44 }}
        >
          {peerAvatar ? (
            <img src={peerAvatar} alt={peerDisplayNick} style={{ width: 44, height: 44, objectFit: 'cover', display: 'block' }} />
          ) : (
            <div style={{ width: 44, height: 44, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <SparkArt />
            </div>
          )}
        </div>
        <span className="chat-top-peer-name">{peerDisplayNick}</span>
      </div>

      <div ref={menuRef} className="chat-menu-anchor">
        <button type="button" className="chat-sq-btn" onClick={onToggleMenu} aria-label="Меню диалога">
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
            <button type="button" className="chat-dropdown-item" onClick={onOpenSearch}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <span>Поиск</span>
            </button>
            <div className="chat-dropdown-divider" />
            <button type="button" className="chat-dropdown-item is-danger" onClick={onHideDialog}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
              <span>Убрать диалог</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
