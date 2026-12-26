import React, { useEffect, useState } from 'react';
import { type RouteView } from './Types';
import { SparkArt } from './Arts';

interface Props {
  view: RouteView;
  isOwnProfile: boolean;
  isDirectChatOpen: boolean;
  myAvatarUrl: string | null;
  directUnread: number;
  totalUnread: number;
  onSelect: (next: RouteView) => void;
}

function isTextFieldFocused(): boolean {
  const el = document.activeElement as HTMLElement | null;
  if (!el) return false;
  if (el.isContentEditable) return true;
  if (el.tagName === 'TEXTAREA') return true;
  if (el.tagName === 'INPUT') {
    const type = ((el as HTMLInputElement).type || 'text').toLowerCase();
    return !['button', 'submit', 'reset', 'checkbox', 'radio', 'range', 'file', 'color', 'image', 'hidden'].includes(type);
  }
  return false;
}

export default function TabBar({
  view,
  isOwnProfile,
  isDirectChatOpen,
  myAvatarUrl,
  directUnread,
  totalUnread,
  onSelect,
}: Props) {
  const [keyboardOpen, setKeyboardOpen] = useState(false);

  useEffect(() => {
    let baseHeight = window.innerHeight;

    const syncKeyboard = () => {
      const vv = window.visualViewport;
      const curH = vv ? vv.height : window.innerHeight;
      if (curH > baseHeight) baseHeight = curH;

      const shrunk = baseHeight - curH > 110;
      const focused = isTextFieldFocused();
      setKeyboardOpen(shrunk || focused);
    };

    const onFocusIn = () => {
      syncKeyboard();
      window.setTimeout(syncKeyboard, 80);
      window.setTimeout(syncKeyboard, 250);
    };

    const onFocusOut = () => {
      window.setTimeout(syncKeyboard, 80);
      window.setTimeout(syncKeyboard, 250);
    };

    syncKeyboard();
    const vv = window.visualViewport;
    vv?.addEventListener('resize', syncKeyboard);
    vv?.addEventListener('scroll', syncKeyboard);
    window.addEventListener('resize', syncKeyboard);
    document.addEventListener('focusin', onFocusIn, true);
    document.addEventListener('focusout', onFocusOut, true);

    return () => {
      vv?.removeEventListener('resize', syncKeyboard);
      vv?.removeEventListener('scroll', syncKeyboard);
      window.removeEventListener('resize', syncKeyboard);
      document.removeEventListener('focusin', onFocusIn, true);
      document.removeEventListener('focusout', onFocusOut, true);
    };
  }, []);

  if (keyboardOpen) return null;

  const isHub = view === 'hub';
  const isMyProfile = view === 'profile' && isOwnProfile;
  const isDirect = view === 'direct' && !isDirectChatOpen;
  const isChats = view === 'chats';
  const isBookmarks = view === 'bookmarks';

  return (
    <nav className="app-tabbar" aria-label="Нижняя навигация">
      <button
        type="button"
        className={`tabbar-btn ${isHub ? 'is-active' : ''}`}
        onClick={() => {
          if (!isHub) onSelect('hub');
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
        onClick={() => onSelect('profile')}
        aria-label="Моя страница"
      >
        <span className={`tabbar-avatar ${!myAvatarUrl ? 'is-placeholder' : ''} ${isMyProfile ? 'is-active' : ''}`}>
          {myAvatarUrl ? (
            <img src={myAvatarUrl} alt="Моя страница" />
          ) : (
            <SparkArt />
          )}
        </span>
      </button>

      <button
        type="button"
        className={`tabbar-btn ${isDirect ? 'is-active' : ''}`}
        onClick={() => onSelect('direct')}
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
        onClick={() => onSelect('chats')}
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
        onClick={() => onSelect('bookmarks')}
        aria-label="Мои закладки"
      >
        <svg width="23" height="23" viewBox="0 0 24 24" fill={isBookmarks ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
          <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
        </svg>
      </button>
    </nav>
  );
}
