import React, { useState, useEffect, useRef } from 'react';
import { type RouteView } from './Link';

interface Props {
  displayName: string;
  avatarUrl: string | null;
  view: RouteView;
  myCount: number;
  totalUnread: number;
  onGoTo: (nextView: RouteView) => void;
  onSignOut: () => void;
  onDeleteAccount: () => void;
}

export default function AppHeader({
  displayName, avatarUrl, view, myCount, totalUnread, onGoTo, onSignOut, onDeleteAccount,
}: Props) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const handleOutsideClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [menuOpen]);

  const navigate = (next: RouteView) => {
    setMenuOpen(false);
    onGoTo(next);
  };

  return (
    <div className="header" ref={menuRef}>
      <div className="profile-trigger" onClick={() => setMenuOpen((prev) => !prev)}>
        <div className="avatar-wrap">
          <div className="avatar">
            {avatarUrl ? (
              <img src={avatarUrl} alt={displayName} className="avatar-img" />
            ) : (
              displayName[0]?.toUpperCase()
            )}
          </div>
          {totalUnread > 0 && <span className="avatar-unread-dot" />}
        </div>
        <b className="profile-name">{displayName}</b>
        <span className="profile-arrow">{menuOpen ? '▲' : '▼'}</span>
      </div>

      {view !== 'feed' && (
        <button className="btn-ghost" onClick={() => navigate('feed')}>
          В меню
        </button>
      )}

      {menuOpen && (
        <div className="dropdown-menu">
          <button className="btn-pink menu-btn-primary" onClick={() => navigate('create')}>
            + Создать фантазию
          </button>
          <button className="btn-ghost menu-btn" onClick={() => navigate('profile')}>
            Моя страница
          </button>
          <button className="btn-ghost menu-btn" onClick={() => navigate('manage')}>
            Мои фантазии ({myCount})
          </button>
          <button className="btn-ghost menu-btn" onClick={() => navigate('bookmarks')}>
            Мои закладки
          </button>
          <button className="btn-ghost menu-btn menu-btn-chats" onClick={() => navigate('chats')}>
            <span>Мои чаты</span>
            {totalUnread > 0 && <span className="unread-pill">+{totalUnread}</span>}
          </button>
          <div className="menu-divider" />
          <button className="btn-ghost menu-btn" onClick={() => { setMenuOpen(false); onSignOut(); }}>
            Выйти из аккаунта
          </button>
          <button className="btn-ghost menu-btn menu-btn-danger" onClick={() => { setMenuOpen(false); onDeleteAccount(); }}>
            Удалить аккаунт
          </button>
        </div>
      )}
    </div>
  );
}
