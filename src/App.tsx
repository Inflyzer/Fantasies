import React from 'react';
import { useAppSession } from './Session';
import AppHeader from './Header';
import Auth from './Auth';
import Manage from './Edit';
import Feed from './Feed';
import MyChats from './Rooms';
import Bookmarks from './Bookmarks';
import Profile from './Profile';

export default function App() {
  const s = useAppSession();

  if (!s.authReady) return <div className="page"><p className="empty-text">Загрузка...</p></div>;
  if (!s.user) return <Auth />;

  const isMainMenu =
    s.view === 'feed' && s.displayPath.length === 0 && s.sharedChatKey === null;

  return (
    <div className="page page-app">
      {isMainMenu && (
        <AppHeader
          displayName={s.displayName}
          avatarUrl={s.myAvatarUrl}
          totalUnread={s.totalUnread}
          onGoTo={(next) => s.goTo(next)}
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
          onGoTo={(next) => s.goTo(next)}
          onSignOut={s.handleSignOut}
          onDeleteAccount={s.handleDeleteAccount}
          onAlbumChange={(mode, idx, fromGrid) => {
            s.updateAlbum(mode, idx, fromGrid);
          }}
          onAvatarUpdated={(url) => s.setMyAvatarUrl(url)}
          onGoFeed={() => s.goTo('feed')}
        />
      ) : s.view === 'chats' ? (
        <MyChats
          currentAuthor={s.displayName}
          fantasies={s.fantasies}
          onUnreadChanged={s.refreshTotalUnread}
          onGoHome={() => s.goTo('feed')}
        />
      ) : s.view === 'bookmarks' ? (
        <Bookmarks currentAuthor={s.displayName} fantasies={s.fantasies} onOpenPath={s.handleOpenBookmarkPath} />
      ) : s.view !== 'feed' ? (
        <Manage
          mode={s.view}
          currentAuthor={s.currentAuthor}
          allFantasies={s.fantasies}
          myFantasies={s.myFantasies}
          prefixPath={s.branchPrefix}
          onDone={(stayInManage) => s.goTo(stayInManage ? 'manage' : 'feed', true)}
          onDeleted={s.handleFantasyDeleted}
        />
      ) : (
        <Feed
          fantasies={s.fantasies}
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
          onRetry={() => s.loadFantasies()}
          onContinueBranch={s.handleContinueBranch}
        />
      )}

      {s.exitConfirmOpen && (
        <div className="exit-modal-backdrop" onClick={s.handleStayInApp}>
          <div className="glass-box exit-modal-box" onClick={(e) => e.stopPropagation()}>
            <h3 className="box-title" style={{ marginBottom: 16, fontSize: 17 }}>
              Вы выйдете из приложения
            </h3>
            <div className="exit-modal-actions">
              <button type="button" className="btn-pink" onClick={s.handleStayInApp}>
                Остаться
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
