import React, { useEffect, useRef, useState } from 'react';
import { type ProfileThemeId, type RouteView } from './Types';
import { useOutsideDismiss } from './Dismiss';
import { useHistoryGuard } from './History';
import Nickbar from './Nickbar';
import Profilemenu from './Profilemenu';
import Themebar from './Themebar';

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

export default function Profilehead(props: Props) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [editingNick, setEditingNick] = useState(false);
  const [draftNick, setDraftNick] = useState(props.displayNick);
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
    if (!editingNick) setDraftNick(props.displayNick);
  }, [props.displayNick, editingNick]);

  useHistoryGuard(editingNick, '__inlineNickEdit', () => {
    if (props.savingNick) return false;
    setEditingNick(false);
    setDraftNick(props.displayNick);
    return true;
  });

  const handleNickTouchStart = () => {
    longPressedRef.current = false;
    clearHold();
    if (!props.isOwner || editingNick) return;
    holdTimerRef.current = window.setTimeout(() => {
      holdTimerRef.current = null;
      longPressedRef.current = true;
      setMenuOpen(false);
      setDraftNick(props.displayNick);
      setEditingNick(true);
    }, 340);
  };

  const handleNickClick = () => {
    if (editingNick) return;
    if (longPressedRef.current) {
      longPressedRef.current = false;
      return;
    }
    props.onOpenGallery();
  };

  const handleCancelEdit = () => {
    if (props.savingNick) return;
    if (window.history.state?.__inlineNickEdit) {
      window.history.back();
      return;
    }
    setEditingNick(false);
    setDraftNick(props.displayNick);
  };

  const handleConfirmEdit = async () => {
    if (props.savingNick) return;
    const ok = await props.onSaveNick(draftNick);
    if (!ok) return;
    if (window.history.state?.__inlineNickEdit) window.history.back();
    else setEditingNick(false);
  };

  return (
    <>
      <div className="profile-top-bar">
        {editingNick ? (
          <Nickbar
            draftNick={draftNick}
            saving={props.savingNick}
            onChange={setDraftNick}
            onCancel={handleCancelEdit}
            onConfirm={handleConfirmEdit}
          />
        ) : (
          <>
            <button type="button" className="btn-ghost profile-sq-btn" onClick={props.onBack} aria-label="Назад">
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
            >
              {props.displayNick}
            </button>

            <div ref={menuRef} className="profile-menu-anchor">
              <button type="button" className="btn-ghost profile-sq-btn" onClick={() => setMenuOpen((v) => !v)} aria-label="Меню профиля">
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
                  isOwner={props.isOwner}
                  myCount={props.myCount}
                  copied={props.copied}
                  onClose={() => setMenuOpen(false)}
                  onGoTo={props.onGoTo}
                  onOpenSettings={props.onOpenSettings}
                  onOpenDirect={props.onOpenDirect}
                  onShare={props.onShare}
                  onSignOut={props.onSignOut}
                />
              )}
            </div>
          </>
        )}
      </div>

      {props.isOwner && (
        <Themebar
          profileTheme={props.profileTheme}
          disabled={editingNick}
          onSelectTheme={props.onSelectTheme}
        />
      )}
    </>
  );
}
