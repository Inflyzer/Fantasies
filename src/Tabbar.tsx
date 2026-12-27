import React, { useEffect, useState } from 'react';
import { type RouteView } from './Types';
import { SparkArt } from './Arts';
import { parseAvatarUrlAndCrop } from './Albumhook';
import CropImg from './Cropimg';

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

  const parsedAvatar = parseAvatarUrlAndCrop(myAvatarUrl);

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

  return (
    <nav className="app-tabbar" aria-label="Нижняя навигация">
      <button
        type="button"
        className={`tabbar-btn ${isHub ? 'is-active' : ''}`}
        onClick={() => {
          if (!isHub) navigateWithGuard('hub');
        }}
        aria-label="Главное меню"
      >
        <svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 10.5L12 3l9 7.5" />
          <path d="M5 9.5V19a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5" />
        </svg>
      </button>

      <button
        type="button"
        className={`tabbar-btn ${isMyProfile ? 'is-active' : ''}`}
        onClick={() => navigateWithGuard('profile')}
        aria-label="Моя страница"
      >
        <span className={`tabbar-avatar ${!parsedAvatar.url ? 'is-placeholder' : ''} ${isMyProfile ? 'is-active' : ''}`}>
          {parsedAvatar.url ? (
            <CropImg src={parsedAvatar.url} alt="Моя страница" crop={parsedAvatar.crop} />
          ) : (
            <SparkArt />
          )}
        </span>
      </button>

      <button
        type="button"
        className={`tabbar-btn ${isDirect ? 'is-active' : ''}`}
        onClick={() => navigateWithGuard('direct')}
        aria-label="Личные сообщения"
      >
        <span className="tabbar-icon-wrap">
          <svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
          </svg>
          {directUnread > 0 && (
            <span className="tabbar-badge">{directUnread > 99 ? '99+' : directUnread}</span>
          )}
        </span>
      </button>

      <button
        type="button"
        className={`tabbar-btn ${isChats ? 'is-active' : ''}`}
        onClick={() => navigateWithGuard('chats')}
        aria-label="Мои чаты"
      >
        <span className="tabbar-icon-wrap">
          <svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
            <path d="M17 18a2 2 0 0 0-2-2H9a2 2 0 0 0-2 2" />
            <rect x="3" y="4" width="18" height="12" rx="3" />
            <line x1="8" y1="9" x2="16" y2="9" />
            <line x1="8" y1="12.5" x2="13" y2="12.5" />
          </svg>
          {totalUnread > 0 && (
            <span className="tabbar-badge">{totalUnread > 99 ? '99+' : totalUnread}</span>
          )}
        </span>
      </button>

      <button
        type="button"
        className={`tabbar-btn ${isBookmarks ? 'is-active' : ''}`}
        onClick={() => navigateWithGuard('bookmarks')}
        aria-label="Мои закладки"
      >
        <svg width="23" height="23" viewBox="0 0 24 24" fill={isBookmarks ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
          <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
        </svg>
      </button>
    </nav>
  );
}
