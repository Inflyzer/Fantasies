import React, { useEffect, useState } from 'react';
import { type RouteView } from './Types';
import { SparkArt } from './Arts';
import { useOutsideDismiss } from './Dismiss';
import { useHistoryGuard } from './History';

interface Props {
  view: RouteView;
  isOwnProfile: boolean;
  isAlbumOpen: boolean;
  isDirectChatOpen: boolean;
  isRoomChatOpen: boolean;
  myAvatarUrl: string | null;
  directUnread: number;
  totalUnread: number;
  onSelect: (next: RouteView) => void;
}

export default function TabBar({
  view,
  isOwnProfile,
  isAlbumOpen,
  isDirectChatOpen,
  isRoomChatOpen,
  myAvatarUrl,
  directUnread,
  totalUnread,
  onSelect,
}: Props) {
  const [keyboardOpen, setKeyboardOpen] = useState(false);
  const [commMenuOpen, setCommMenuOpen] = useState(false);

  const commMenuRef = useOutsideDismiss(commMenuOpen, () => setCommMenuOpen(false));

  useHistoryGuard(commMenuOpen, '__commTabMenu', () => {
    setCommMenuOpen(false);
    return true;
  });

  useEffect(() => {
    setCommMenuOpen(false);
  }, [view]);

  useEffect(() => {
    let baseHeight = Math.max(
      window.innerHeight,
      window.visualViewport?.height || 0
    );

    const syncKeyboard = () => {
      const vv = window.visualViewport;
      const curH = vv ? vv.height : window.innerHeight;
      if (curH > baseHeight) baseHeight = curH;

      const isOpen = baseHeight - curH > 110;
      setKeyboardOpen(isOpen);

      if (isOpen) {
        setCommMenuOpen(false);
        document.body.classList.add('kb-open');
      } else {
        document.body.classList.remove('kb-open');
      }
    };

    syncKeyboard();
    const vv = window.visualViewport;
    vv?.addEventListener('resize', syncKeyboard);
    window.addEventListener('resize', syncKeyboard);

    return () => {
      vv?.removeEventListener('resize', syncKeyboard);
      window.removeEventListener('resize', syncKeyboard);
      document.body.classList.remove('kb-open');
    };
  }, []);

  if (keyboardOpen) return null;

  const isHub = view === 'hub';
  const isMyProfile = view === 'profile' && isOwnProfile && !isAlbumOpen;
  const isDirect = view === 'direct' && !isDirectChatOpen;
  const isChats = view === 'chats' && !isRoomChatOpen;
  const isBookmarks = view === 'bookmarks';
  const isReadyList = view === 'ready';
  const isCommSection = isDirect || isChats || isBookmarks || isReadyList;
  const hasCommUnread = directUnread > 0 || totalUnread > 0;

  const navigateWithGuard = (next: RouteView) => {
    const proceed = () => onSelect(next);
    const ev = new CustomEvent('app:before-tab-change', {
      cancelable: true,
      detail: { proceed },
    });
    if (window.dispatchEvent(ev)) {
      proceed();
    }
  };

  const handleCloseCommMenu = () => {
    if (!commMenuOpen) return;
    if (window.history.state?.__commTabMenu) {
      window.history.back();
      return;
    }
    setCommMenuOpen(false);
  };

  const handlePickCommItem = (next: RouteView) => {
    setCommMenuOpen(false);
    navigateWithGuard(next);
  };

  return (
    <nav className="app-tabbar" aria-label="Нижняя навигация">
      <button
        type="button"
        className={`tabbar-btn ${isHub ? 'is-active' : ''}`}
        onClick={() => {
          setCommMenuOpen(false);
          if (!isHub) navigateWithGuard('hub');
        }}
        aria-label="Дом"
      >
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 10.5L12 3l9 7.5" />
          <path d="M5 9.5V19a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5" />
        </svg>
      </button>

      <button
        type="button"
        className={`tabbar-btn ${isMyProfile ? 'is-active' : ''}`}
        onClick={() => {
          setCommMenuOpen(false);
          navigateWithGuard('profile');
        }}
        aria-label="Профиль"
      >
        <span className={`tabbar-avatar ${!myAvatarUrl ? 'is-placeholder' : ''} ${isMyProfile ? 'is-active' : ''}`}>
          {myAvatarUrl ? (
            <img src={myAvatarUrl} alt="Профиль" />
          ) : (
            <SparkArt />
          )}
        </span>
      </button>

      <div ref={commMenuRef} className="tabbar-comm-anchor">
        <button
          type="button"
          className={`tabbar-btn ${isCommSection || commMenuOpen ? 'is-active' : ''}`}
          onClick={() => {
            if (commMenuOpen) handleCloseCommMenu();
            else setCommMenuOpen(true);
          }}
          aria-label="Общение"
          aria-expanded={commMenuOpen}
        >
          <span className="tabbar-icon-wrap">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
              <path d="M14 9a2 2 0 0 1-2 2H6l-4 4V4c0-1.1.9-2 2-2h8a2 2 0 0 1 2 2v5Z" />
              <path d="M18 9h2a2 2 0 0 1 2 2v11l-4-4h-6a2 2 0 0 1-2-2v-1" />
            </svg>
            {hasCommUnread && (
              <span className="tabbar-dot" aria-label="Есть новые сообщения" />
            )}
          </span>
        </button>

        {commMenuOpen && (
          <div className="tabbar-dropdown-menu" role="menu">
            <button
              type="button"
              role="menuitem"
              className={`tabbar-dropdown-item ${view === 'direct' ? 'is-active' : ''}`}
              onClick={() => handlePickCommItem('direct')}
            >
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
              </svg>
              <span className="tabbar-dropdown-label">Личка</span>
              {directUnread > 0 && <span className="tabbar-dropdown-dot" />}
            </button>

            <div className="tabbar-dropdown-divider" />

            <button
              type="button"
              role="menuitem"
              className={`tabbar-dropdown-item ${view === 'chats' ? 'is-active' : ''}`}
              onClick={() => handlePickCommItem('chats')}
            >
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                <path d="M17 18a2 2 0 0 0-2-2H9a2 2 0 0 0-2 2" />
                <rect x="3" y="4" width="18" height="12" rx="3" />
                <line x1="8" y1="9" x2="16" y2="9" />
                <line x1="8" y1="12.5" x2="13" y2="12.5" />
              </svg>
              <span className="tabbar-dropdown-label">Чаты</span>
              {totalUnread > 0 && <span className="tabbar-dropdown-dot" />}
            </button>

            <div className="tabbar-dropdown-divider" />

            <button
              type="button"
              role="menuitem"
              className={`tabbar-dropdown-item ${view === 'bookmarks' ? 'is-active' : ''}`}
              onClick={() => handlePickCommItem('bookmarks')}
            >
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
              </svg>
              <span className="tabbar-dropdown-label">Закладки</span>
            </button>

            <div className="tabbar-dropdown-divider" />

            <button
              type="button"
              role="menuitem"
              className={`tabbar-dropdown-item ${view === 'ready' ? 'is-active' : ''}`}
              onClick={() => handlePickCommItem('ready')}
            >
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
                <path d="M16 3.13a4 4 0 0 1 0 7.75" />
              </svg>
              <span className="tabbar-dropdown-label">Готов к диалогу</span>
            </button>
          </div>
        )}
      </div>
    </nav>
  );
}
