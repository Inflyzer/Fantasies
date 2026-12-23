import React from 'react';
import { type RouteView } from './Link';
import { SparkArt } from './Arts';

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

interface Props {
  displayName: string;
  myAvatarUrl: string | null;
  totalUnread: number;
  onGoTo: (next: RouteView) => void;
}

export default function Hub({
  displayName,
  myAvatarUrl,
  totalUnread,
  onGoTo,
}: Props) {
  return (
    <div className="hub-container">
      <div className="hub-main-title">Главное меню</div>

      <div className="hub-card theme-profile" onClick={() => onGoTo('profile')}>
        <div className="avatar-wrap">
          <div className={`hub-profile-avatar ${!myAvatarUrl ? 'is-placeholder' : ''}`}>
            {myAvatarUrl ? (
              <img src={myAvatarUrl} alt="Моя страница" className="avatar-img" />
            ) : (
              <SparkArt />
            )}
          </div>
          {totalUnread > 0 && <span className="avatar-unread-dot" />}
        </div>
        <div className="hub-card-body">
          <div className="hub-card-title">Моя страница</div>
          <div className="hub-card-sub">Профиль, фото, чаты и закладки</div>
        </div>
      </div>

      <div className="hub-grid">
        {CATEGORIES.map((cat) => (
          <div
            key={cat.id}
            className={`hub-card ${cat.themeClass}`}
            onClick={() => onGoTo('feed')}
          >
            <div className="hub-card-icon">{cat.icon}</div>
            <div className="hub-card-body">
              <div className="hub-card-title">{cat.title}</div>
              <div className="hub-card-sub">{cat.subtitle}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
