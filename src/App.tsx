import React, { useState } from 'react';
import { useAppSession } from './Session';
import { CATEGORIES_META } from './Link';
import { type ForwardTarget, type PendingForwardBatch } from './ChatTypes';
import AppHeader from './Header';
import Auth from './Auth';
import Hub from './Hub';
import Exit from './Exit';
import Manage from './Edit';
import Feed from './Feed';
import MyChats from './Rooms';
import DirectRooms from './DirectRooms';
import Bookmarks from './Bookmarks';
import Profile from './Profile';
import { type ProfileThemeId } from './Stage';

const THEME_STORAGE_KEY = 'app_profile_theme';

export default function App() {
  const s = useAppSession();
  const [forwardBatch, setForwardBatch] = useState<PendingForwardBatch | null>(null);
  const [profileTheme, setProfileTheme] = useState<ProfileThemeId>(() => {
    const saved = localStorage.getItem(THEME_STORAGE_KEY) as ProfileThemeId | null;
    return saved && ['malachite', 'startups', 'travel', 'stories', 'fantasies'].includes(saved)
      ? saved
      : 'malachite';
  });

  const handleSelectTheme = (nextTheme: ProfileThemeId) => {
    setProfileTheme(nextTheme);
    localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
  };

  const handleNavigateForward = (target: ForwardTarget, batch: PendingForwardBatch) => {
    setForwardBatch(batch);
    if (target.type === 'direct' && target.peerAuthor) {
      s.openDirectChat(target.peerAuthor);
    } else if (target.type === 'branch' && target.category) {
      s.openCategory(target.category);
      s.setPath(target.path || []);
      s.setSharedChatKey(target.comboKey || '__GLOBAL__');
    }
  };

  if (!s.authReady) {
    return (
      <div className="page ptheme-malachite">
        <p className="empty-text">Загрузка...</p>
      </div>
    );
  }

  if (!s.user) {
    return <Auth themeClass="ptheme-malachite" />;
  }

  if (s.view === 'hub') {
    return (
      <div className="page page-app ptheme-malachite">
        <Hub
          myAvatarUrl={s.myAvatarUrl}
          onGoTo={(next) => {
            setForwardBatch(null);
            s.goTo(next);
          }}
          onOpenCategory={(cat) => {
            setForwardBatch(null);
            s.openCategory(cat);
          }}
        />
        <Exit open={s.exitConfirmOpen} onStay={s.handleStayInApp} />
      </div>
    );
  }

  const isCategoryScope = s.view === 'feed' || s.view === 'create';
  const scopeThemeClass = isCategoryScope
    ? CATEGORIES_META[s.category].themeClass
    : `ptheme-${profileTheme}`;

  return (
    <div className={`page page-app ${scopeThemeClass}`}>
      {s.view !== 'profile' && (
        <AppHeader
          displayName={s.displayName}
          avatarUrl={s.myAvatarUrl}
          onGoTo={(next) => {
            setForwardBatch(null);
            s.goTo(next);
          }}
        />
      )}

      {s.view === 'profile' ? (
        <Profile
          profileAuthor={s.activeProfileAuthor || s.displayName}
          currentAuthor={s.displayName}
          albumMode={s.albumMode}
          albumIndex={s.albumIndex}
          albumFromGrid={s.albumFromGrid}
          myCount={s.myFantasies.length}
          totalUnread={s.totalUnread}
          unreadDirect={s.unreadDirect}
          profileTheme={profileTheme}
          onSelectTheme={handleSelectTheme}
          onGoTo={(next) => {
            setForwardBatch(null);
            s.goTo(next);
          }}
          onOpenDirect={(peer) => {
            setForwardBatch(null);
            s.openDirectChat(peer);
          }}
          onSignOut={s.handleSignOut}
          onDeleteAccount={s.handleDeleteAccount}
          onAlbumChange={(mode, idx, fromGrid) => {
            s.updateAlbum(mode, idx, fromGrid);
          }}
          onAvatarUpdated={(url) => s.setMyAvatarUrl(url)}
          onGoFeed={() => s.goTo('hub')}
        />
      ) : s.view === 'direct' ? (
        <DirectRooms
          currentAuthor={s.displayName}
          activePeer={s.directPeer}
          initialForward={forwardBatch}
          onSelectPeer={(peer) => {
            if (!peer) setForwardBatch(null);
            s.setDirectPeer(peer);
          }}
          onUnreadChanged={s.refreshTotalUnread}
          onGoHome={() => {
            setForwardBatch(null);
            s.goTo('hub');
          }}
          onNavigateForward={handleNavigateForward}
        />
      ) : s.view === 'chats' ? (
        <MyChats
          currentAuthor={s.displayName}
          fantasies={s.fantasies}
          onUnreadChanged={s.refreshTotalUnread}
          onGoHome={() => {
            setForwardBatch(null);
            s.goTo('hub');
          }}
        />
      ) : s.view === 'bookmarks' ? (
        <Bookmarks
          currentAuthor={s.displayName}
          fantasies={s.fantasies}
          onOpenPath={s.handleOpenBookmarkPath}
        />
      ) : s.view !== 'feed' ? (
        <Manage
          mode={s.view}
          category={s.category}
          currentAuthor={s.displayName}
          myFantasies={s.myFantasies}
          prefixPath={s.branchPrefix}
          onDone={(stayInManage) => s.goTo(stayInManage ? 'manage' : 'feed', true)}
          onDeleted={s.handleFantasyDeleted}
        />
      ) : (
        <Feed
          category={s.category}
          fantasies={s.categoryFantasies}
          currentAuthor={s.displayName}
          loading={s.loadingFantasies}
          error={s.loadError}
          path={s.displayPath}
          sharedChatKey={s.sharedChatKey}
          initialForward={forwardBatch}
          onOpenChatKey={(key) => s.setSharedChatKey(key)}
          onUnreadChanged={s.refreshTotalUnread}
          onCloseSharedChat={() => {
            setForwardBatch(null);
            s.setSharedChatKey(null);
            s.refreshTotalUnread();
          }}
          onPathChange={(nextPath) => {
            setForwardBatch(null);
            s.setSharedChatKey(null);
            s.setPath(nextPath);
          }}
          onGoHub={() => {
            setForwardBatch(null);
            s.goTo('hub');
          }}
          onRetry={() => s.loadFantasies()}
          onCreateNew={() => s.handleCreateNew([])}
          onContinueBranch={() => s.handleCreateNew([...s.displayPath])}
          onNavigateForward={handleNavigateForward}
        />
      )}

      <Exit open={s.exitConfirmOpen} onStay={s.handleStayInApp} />
    </div>
  );
}
