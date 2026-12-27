import React, { useState } from 'react';
import { type ProfileThemeId, type RouteView } from './Types';
import { useOutsideDismiss } from './Dismiss';

const THEME_IDS: { id: ProfileThemeId; label: string }[] = [
  { id: 'malachite', label: 'Изумруд' },
  { id: 'startups', label: 'Небоскрёбы' },
  { id: 'travel', label: 'Закат' },
  { id: 'stories', label: 'Тёмное дерево' },
  { id: 'fantasies', label: 'Фантазии' },
];

interface Props {
  profileAuthor: string;
  isOwner: boolean;
  myCount: number;
  profileTheme: ProfileThemeId;
  copied: boolean;
  onBack: () => void;
  onOpenGallery: () => void;
  onSelectTheme: (theme: ProfileThemeId) => void;
  onGoTo: (nextView: RouteView) => void;
  onOpenDirect: () => void;
  onShare: () => void;
  onSignOut: () => void;
  onDeleteAccount: () => void;
}

export default function Profilehead({
  profileAuthor,
  isOwner,
  myCount,
  profileTheme,
  copied,
  onBack,
  onOpenGallery,
  onSelectTheme,
  onGoTo,
  onOpenDirect,
  onShare,
  onSignOut,
  onDeleteAccount,
}: Props) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useOutsideDismiss(menuOpen, () => setMenuOpen(false));

  const runMenuAction = (fn: () => void) => {
    setMenuOpen(false);
    fn();
  };

  return (
    <>
      <div className="profile-top-bar">
        <button
          type="button"
          className="btn-ghost profile-sq-btn"
          onClick={onBack}
          aria-label="Назад"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
            <line x1="19" y1="12" x2="5" y2="12" />
            <polyline points="12 19 5 12 12 5" />
          </svg>
        </button>

        <button
          type="button"
          className="breadcrumbs profile-top-title profile-top-title-btn"
          onClick={onOpenGallery}
          aria-label="Открыть галерею"
        >
          {profileAuthor}
        </button>

        <div ref={menuRef} className="profile-menu-anchor">
          <button
            type="button"
            className="btn-ghost profile-sq-btn"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label="Меню профиля"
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
            <div className="profile-dropdown-menu">
              {isOwner ? (
                <>
                  <button
                    type="button"
                    className="profile-dropdown-item"
                    onClick={() => runMenuAction(() => onGoTo('manage'))}
                  >
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                    </svg>
                    <span>Мои желания ({myCount})</span>
                  </button>

                  <button
                    type="button"
                    className="profile-dropdown-item"
                    onClick={() => runMenuAction(onShare)}
                  >
                    {copied ? (
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                    ) : (
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                        <line x1="7" y1="17" x2="17" y2="7" />
                        <polyline points="7 7 17 7 17 17" />
                      </svg>
                    )}
                    <span>{copied ? 'Ссылка скопирована' : 'Поделиться'}</span>
                  </button>

                  <div className="profile-dropdown-divider" />

                  <button
                    type="button"
                    className="profile-dropdown-item"
                    onClick={() => runMenuAction(onSignOut)}
                  >
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                      <polyline points="16 17 21 12 16 7" />
                      <line x1="21" y1="12" x2="9" y2="12" />
                    </svg>
                    <span>Выйти из аккаунта</span>
                  </button>

                  <button
                    type="button"
                    className="profile-dropdown-item is-danger"
                    onClick={() => runMenuAction(onDeleteAccount)}
                  >
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="3 6 5 6 21 6" />
                      <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                      <path d="M10 11v6M14 11v6" />
                    </svg>
                    <span>Удалить аккаунт</span>
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    className="profile-dropdown-item"
                    onClick={() => runMenuAction(onOpenDirect)}
                  >
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
                    </svg>
                    <span>Написать</span>
                  </button>

                  <button
                    type="button"
                    className="profile-dropdown-item"
                    onClick={() => runMenuAction(onShare)}
                  >
                    {copied ? (
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                    ) : (
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                        <line x1="7" y1="17" x2="17" y2="7" />
                        <polyline points="7 7 17 7 17 17" />
                      </svg>
                    )}
                    <span>{copied ? 'Ссылка скопирована' : 'Поделиться'}</span>
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="profile-theme-bar">
        {THEME_IDS.map((sw) => {
          const active = sw.id === profileTheme;
          return (
            <button
              key={sw.id}
              type="button"
              className={`profile-theme-sq swatch-${sw.id} ${active ? 'active' : ''}`}
              onClick={() => onSelectTheme(sw.id)}
              aria-label={sw.label}
            />
          );
        })}
      </div>
    </>
  );
}
