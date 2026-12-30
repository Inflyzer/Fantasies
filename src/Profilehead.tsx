import React, { useEffect, useRef, useState } from 'react';
import { type ProfileThemeId, type RouteView } from './Types';
import { useOutsideDismiss } from './Dismiss';
import { useHistoryGuard } from './History';
import Nickbar from './Nickbar';
import Profilemenu from './Profilemenu';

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
                <Profilemenu
                  isOwner={isOwner}
                  myCount={myCount}
                  copied={copied}
                  onClose={() => setMenuOpen(false)}
                  onGoTo={onGoTo}
                  onOpenSettings={onOpenSettings}
                  onOpenDirect={onOpenDirect}
                  onShare={onShare}
                  onSignOut={onSignOut}
                />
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
