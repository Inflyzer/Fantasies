import React from 'react';
import { type RouteView } from './Link';

interface Props {
  displayName: string;
  avatarUrl: string | null;
  view: RouteView;
  totalUnread: number;
  onGoTo: (nextView: RouteView) => void;
}

export default function AppHeader({
  displayName,
  avatarUrl,
  view,
  totalUnread,
  onGoTo,
}: Props) {
  return (
    <div className="header">
      <div className="profile-trigger" onClick={() => onGoTo('profile')}>
        <div className="avatar-wrap">
          <div className="avatar">
            {avatarUrl ? (
              <img src={avatarUrl} alt={displayName} className="avatar-img" />
            ) : (
              displayName[0]?.toUpperCase()
            )}
          </div>
          {totalUnread > 0 && <span className="avatar-unread-dot" />}
        </div>
        <b className="profile-name">{displayName}</b>
      </div>

      {view !== 'feed' && (
        <button className="btn-ghost" onClick={() => onGoTo('feed')}>
          В меню
        </button>
      )}
    </div>
  );
}
