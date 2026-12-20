import React from 'react';
import { useAppSession } from './Session';
import Auth from './Auth';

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

export default function App() {
  const s = useAppSession();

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

  return (
    <div className="page page-app">
      <div className="hub-container">
        <div className="hub-main-title">Главное меню</div>

        <div className="hub-card theme-profile">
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
            <div key={cat.id} className={`hub-card ${cat.themeClass}`}>
              <div className="hub-card-icon">{cat.icon}</div>
              <div className="hub-card-body">
                <div className="hub-card-title">{cat.title}</div>
                <div className="hub-card-sub">{cat.subtitle}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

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
