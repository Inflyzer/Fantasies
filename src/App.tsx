import React, { useState, useEffect, useRef } from 'react';
import { useAppSession } from './Session';
import AppHeader from './Header';
import Auth from './Auth';
import Manage from './Edit';
import Feed from './Feed';
import MyChats from './Rooms';
import Bookmarks from './Bookmarks';
import Profile from './Profile';

const CATEGORIES = [
  {
    id: 'startups',
    themeClass: 'theme-startups',
    icon: '🏙️',
    title: 'Идеи для стартапов',
    subtitle: 'Бизнес, технологии и новые проекты',
  },
  {
    id: 'travel',
    themeClass: 'theme-travel',
    icon: '🌅',
    title: 'Путешествия и мероприятия',
    subtitle: 'Маршруты, места, отдых и события',
  },
  {
    id: 'stories',
    themeClass: 'theme-stories',
    icon: '📜',
    title: 'Сюжеты для книг, фильмов и игр',
    subtitle: 'Миры, сценарии и повороты историй',
  },
  {
    id: 'fantasies',
    themeClass: 'theme-fantasies',
    icon: '🔥',
    title: 'Сексуальные фантазии',
    subtitle: 'Откровенные сценарии и ролевые игры',
  },
];

function hasActiveHash(): boolean {
  const h = window.location.hash.replace(/^#/, '');
  return h.length > 0;
}

export default function App() {
  const s = useAppSession();
  const [inHub, setInHub] = useState<boolean>(() => !hasActiveHash());

  const inHubRef = useRef(inHub);
  inHubRef.current = inHub;

  useEffect(() => {
    if (hasActiveHash() && !window.history.state?.__hubBacked) {
      const currentFullUrl = window.location.href;
      const hubUrl = window.location.pathname + window.location.search;
      window.history.replaceState({ __inApp: true, __hubRoot: true }, '', hubUrl);
      window.history.pushState({ __inApp: true, __hubBacked: true }, '', currentFullUrl);
    }

    const handlePop = () => {
      if (!inHubRef.current && !hasActiveHash()) {
        setInHub(true);
      }
    };
    window.addEventListener('popstate', handlePop);
    return () => window.removeEventListener('popstate', handlePop);
  }, []);

  const enterProfile = () => {
    setInHub(false);
    s.goTo('profile');
  };

  const enterCategory = () => {
    setInHub(false);
    const catUrl = `${window.location.pathname}${window.location.search}#cat=1`;
    if (s.view !== 'feed' || s.displayPath.length > 0) {
      s.goTo('feed');
      window.history.replaceState({ __inApp: true, __hubBacked: true }, '', catUrl);
    } else {
      window.history.pushState({ __inApp: true, __hubBacked: true }, '', catUrl);
    }
  };

  const returnToHub = () => {
    setInHub(true);
    if (window.location.hash) {
      window.history.replaceState(
        { __inApp: true, __hubRoot: true },
        '',
        window.location.pathname + window.location.search
      );
    }
  };

  if (!s.authReady) {
    return (
      <div className="page">
        <p className="empty-text">Загрузка...</p>
      </div>
    );
  }

  if (!s.user) {
    return <Auth />;
  }

  const exitModal = s.exitConfirmOpen && (
    <div className="exit-modal-backdrop" onClick={s.handleStayInApp}>
      <div className="glass-box exit-modal-box" onClick={(e) => e.stopPropagation()}>
        <h3 className="box-title" style={{ marginBottom: 16, fontSize: 17 }}>
          Ты покинешь приложение
        </h3>
        <div className="exit-modal-actions">
          <button type="button" className="btn-pink" onClick={s.handleStayInApp}>
            Остаться
          </button>
        </div>
      </div>
    </div>
  );

  if (inHub) {
    return (
      <div className="page page-app">
        <div className="hub-container">
          <div className="hub-main-title">Главное меню</div>

          <div className="hub-card theme-profile" onClick={enterProfile}>
            <div className="avatar-wrap">
              <div className="hub-profile-avatar">
                {s.myAvatarUrl ? (
                  <img src={s.myAvatarUrl} alt="Моя страница" className="avatar-img" />
                ) : (
                  s.displayName[0]?.toUpperCase()
                )}
              </div>
              {s.totalUnread > 0 && <span className="avatar-unread-dot" />}
            </div>
            <div className="hub-card-body">
              <div className="hub-card-title">Моя страница</div>
              <div className="hub-card-sub">Профиль, фото, чаты и закладки</div>
            </div>
          </div>

          <div className="hub-grid">
            {CATEGORIES.map((cat) => (
              <div key={cat.id} className={`hub-card ${cat.themeClass}`} onClick={enterCategory}>
                <div className="hub-card-icon">{cat.icon}</div>
                <div className="hub-card-body">
                  <div className="hub-card-title">{cat.title}</div>
                  <div className="hub-card-sub">{cat.subtitle}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {exitModal}
      </div>
    );
  }

  return (
    <div className="page page-app">
      <AppHeader
        displayName={s.displayName}
        avatarUrl={s.myAvatarUrl}
        totalUnread={s.totalUnread}
        onGoTo={(next) => {
          if (next === 'feed') returnToHub();
          else s.goTo(next);
        }}
      />

      {s.view === 'profile' ? (
        <Profile
          profileAuthor={s.activeProfileAuthor || s.displayName}
          currentAuthor={s.displayName}
          albumMode={s.albumMode}
          albumIndex={s.albumIndex}
          albumFromGrid={s.albumFromGrid}
          myCount={s.myFantasies.length}
          totalUnread={s.totalUnread}
          onGoTo={(next) => {
            if (next === 'feed') returnToHub();
            else s.goTo(next);
          }}
          onSignOut={s.handleSignOut}
          onDeleteAccount={s.handleDeleteAccount}
          onAlbumChange={(mode, idx, fromGrid) => {
            s.updateAlbum(mode, idx, fromGrid);
          }}
          onAvatarUpdated={(url) => s.setMyAvatarUrl(url)}
          onGoFeed={returnToHub}
        />
      ) : s.view === 'chats' ? (
        <MyChats
          currentAuthor={s.displayName}
          fantasies={s.fantasies}
          onUnreadChanged={s.refreshTotalUnread}
          onGoHome={returnToHub}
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

      {exitModal}
    </div>
  );
}
