import React from 'react';
import { CATEGORIES_META, CATEGORY_LIST, type CategoryId, type RouteView } from './Link';
import { SparkArt } from './Arts';

const CATEGORY_SUBTITLES: Record<CategoryId, string> = {
  startups: 'Бизнес, технологии и новые проекты',
  travel: 'Маршруты, места, отдых и события',
  stories: 'Миры, сценарии и повороты историй',
  fantasies: 'Откровенные сценарии и ролевые игры',
};

const HUB_CARD_CLASS: Record<CategoryId, string> = {
  startups: 'theme-startups',
  travel: 'theme-travel',
  stories: 'theme-stories',
  fantasies: 'theme-fantasies',
};

interface Props {
  myAvatarUrl: string | null;
  totalUnread: number;
  onGoTo: (next: RouteView) => void;
  onOpenCategory: (cat: CategoryId) => void;
}

export default function Hub({
  myAvatarUrl,
  totalUnread,
  onGoTo,
  onOpenCategory,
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
        {CATEGORY_LIST.map((catId) => {
          const cat = CATEGORIES_META[catId];
          return (
            <div
              key={cat.id}
              className={`hub-card ${HUB_CARD_CLASS[cat.id]}`}
              onClick={() => onOpenCategory(cat.id)}
            >
              <div className="hub-card-icon">{cat.icon}</div>
              <div className="hub-card-body">
                <div className="hub-card-title">{cat.title}</div>
                <div className="hub-card-sub">{CATEGORY_SUBTITLES[cat.id]}</div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
