import React, { useEffect, useRef, useState } from 'react';
import { type ProfileThemeId, type RouteView } from './Types';
import { useOutsideDismiss } from './Dismiss';
import { useHistoryGuard } from './History';
import Nickbar from './Nickbar';

const THEME_IDS: { id: ProfileThemeId; label: string }[] = [
  { id: 'malachite', label: 'Изумруд' },
  { id: 'startups', label: 'Небоскрёбы' },
  { id: 'travel', label: 'Закат' },
  { id: 'stories', label: 'Тёмное дерево' },
  { id: 'fantasies', label: 'Фантазии' },
];

interface Props {
  displayNick: string;
  isOwner: boolean;
  myCount: number;
  profileTheme: ProfileThemeId;
  savingNick: boolean;
  copied: boolean;
  onBack: () => void;
  onOpenGallery: () => void;
  onSaveNick: (rawNick: string) => Promise<boolean>;
  onSelectTheme: (theme: ProfileThemeId) => void;
  onGoTo: (nextView: RouteView) => void;
  onOpenSettings: () => void;
  onOpenDirect: () => void;
  onShare: () => void;
  onSignOut: () => void;
  onDeleteAccount: () => void;
}

export default function Profilehead({
  displayNick,
  isOwner,
  myCount,
  profileTheme,
  savingNick,
  copied,
  onBack,
  onOpenGallery,
  onSaveNick,
  onSelectTheme,
  onGoTo,
  onOpenSettings,
  onOpenDirect,
  onShare,
  onSignOut,
  onDeleteAccount,
}: Props) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [editingNick, setEditingNick] = useState(false);
  const [draftNick, setDraftNick] = useState(displayNick);
  const menuRef = useOutsideDismiss(menuOpen, () => setMenuOpen(false));

  const holdTimerRef = useRef<number | null>(null);
  const longPressedRef = useRef(false);

  const clearHold = () => {
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
  };

  useEffect(() => () => clearHold(), []);

  useEffect(() => {
    if (!editingNick) setDraftNick(displayNick);
  }, [displayNick, editingNick]);

  useHistoryGuard(editingNick, '__inlineNickEdit', () => {
    if (savingNick) return false;
    setEditingNick(false);
    setDraftNick(displayNick);
    return true;
  });

  const handleNickTouchStart = () => {
    longPressedRef.current = false;
    clearHold();
    if (!isOwner || editingNick) return;
    holdTimerRef.current = window.setTimeout(() => {
      holdTimerRef.current = null;
      longPressedRef.current = true;
      setMenuOpen(false);
      setDraftNick(displayNick);
      setEditingNick(true);
    }, 340);
  };

  const handleNickClick = () => {
    if (editingNick) return;
    if (longPressedRef.current) {
      longPressedRef.current = false;
      return;
    }
    onOpenGallery();
  };

  const handleCancelEdit = () => {
    if (savingNick) return;
    if (window.history.state?.__inlineNickEdit) {
      window.history.back();
      return;
    }
    setEditingNick(false);
    setDraftNick(displayNick);
  };

  const handleConfirmEdit = async () => {
    if (savingNick) return;
    const ok = await onSaveNick(draftNick);
    if (!ok) return;
    if (window.history.state?.__inlineNickEdit) {
      window.history.back();
    } else {
      setEditingNick(false);
    }
  };

  const runMenuAction = (fn: () => void) => {
    setMenuOpen(false);
    fn();
  };

  return (
    <>
      <div className="profile-top-bar">
        {editingNick ? (
          <Nickbar
            draftNick={draftNick}
            profileTheme={profileTheme}
            saving={savingNick}
            onChange={setDraftNick}
            onCancel={handleCancelEdit}
            onConfirm={handleConfirmEdit}
          />
        ) : (
          <>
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
              onTouchStart={handleNickTouchStart}
              onTouchEnd={clearHold}
              onTouchCancel={clearHold}
              onMouseDown={handleNickTouchStart}
              onMouseUp={clearHold}
              onMouseLeave={clearHold}
              onContextMenu={(e) => e.preventDefault()}
              onClick={handleNickClick}
              aria-label="Открыть галерею или удерживать для смены ника"
            >
              {displayNick}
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
                        onClick={() => runMenuAction(onOpenSettings)}
                      >
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                          <circle cx="12" cy="12" r="3" />
                          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
                        </svg>
                        <span>Настройки</span>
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
          </>
        )}
      </div>

      <div className="profile-theme-bar">
        {THEME_IDS.map((sw) => {
          const active = sw.id === profileTheme;
          return (
            <button
              key={sw.id}
              type="button"
              className={`profile-theme-sq swatch-${sw.id} ${active ? 'active' : ''}`}
              disabled={editingNick}
              onClick={() => onSelectTheme(sw.id)}
              aria-label={sw.label}
            />
          );
        })}
      </div>
    </>
  );
}
