import React, { useState } from 'react';
import { type ProfileThemeId } from './Types';
import { CATEGORIES_META } from './Catalog';
import { useAppSession } from './Session';
import TabBar from './Tabbar';
import Auth from './Auth';
import Hub from './Hub';
import Exit from './Exit';
import Manage from './Manage';
import Feed from './Feed';
import MyChats from './Rooms';
import DirectRooms from './Direct';
import Bookmarks from './Marks';
import Profile from './Profile';

const THEME_STORAGE_KEY = 'app_profile_theme';

export default function App() {
  const s = useAppSession();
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

  const isCategoryScope = s.view === 'feed' || s.view === 'create';
  const scopeThemeClass =
    s.view === 'hub'
      ? 'ptheme-malachite'
      : isCategoryScope
      ? CATEGORIES_META[s.category].themeClass
      : `ptheme-${profileTheme}`;

  const isOwnProfile =
    s.view === 'profile' &&
    (s.activeProfileAuthor || s.displayName).toLowerCase() === s.displayName.toLowerCase();

  return (
    <div className={`page page-app ${scopeThemeClass}`}>
      {s.view === 'hub' ? (
        <Hub
          myAvatarUrl={s.myAvatarUrl}
          onGoTo={(next) => s.goTo(next)}
          onOpenCategory={(cat) => s.openCategory(cat)}
        />
      ) : s.view === 'profile' ? (
        <Profile
          profileAuthor={s.activeProfileAuthor || s.displayName}
          currentAuthor={s.displayName}
          albumMode={s.albumMode}
          albumIndex={s.albumIndex}
          albumFromGrid={s.albumFromGrid}
          myCount={s.myFantasies.length}
          totalUnread={s.totalUnread}
          directUnread={s.directUnread}
          profileTheme={profileTheme}
          onSelectTheme={handleSelectTheme}
          onGoTo={(next) => s.goTo(next)}
          onOpenDirectWith={(peer) => s.openDirectWith(peer)}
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
          initialPeer={s.directPeer}
          themeClass={scopeThemeClass}
          onUnreadChanged={s.refreshDirectUnread}
          onGoHome={() => s.goTo('hub')}
        />
      ) : s.view === 'chats' ? (
        <MyChats
          currentAuthor={s.displayName}
          fantasies={s.fantasies}
          onUnreadChanged={s.refreshTotalUnread}
          onGoHome={() => s.goTo('hub')}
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
          onOpenChatKey={(key) => s.setSharedChatKey(key)}
          onUnreadChanged={s.refreshTotalUnread}
          onCloseSharedChat={() => {
            s.setSharedChatKey(null);
            s.refreshTotalUnread();
          }}
          onPathChange={(nextPath) => {
            s.setSharedChatKey(null);
            s.setPath(nextPath);
          }}
          onGoHub={() => s.goTo('hub')}
          onRetry={() => s.loadFantasies()}
          onCreateNew={() => s.handleCreateNew([])}
          onContinueBranch={() => s.handleCreateNew([...s.displayPath])}
        />
      )}

      <TabBar
        view={s.view}
        isOwnProfile={isOwnProfile}
        myAvatarUrl={s.myAvatarUrl}
        directUnread={s.directUnread}
        totalUnread={s.totalUnread}
        onSelect={(next) => s.goTo(next)}
      />

      <Exit open={s.exitConfirmOpen} onStay={s.handleStayInApp} />
    </div>
  );
}
