import React from 'react';
import { type RouteView } from './Types';
import { SparkArt } from './Arts';

interface Props {
  displayName: string;
  avatarUrl: string | null;
  onGoTo: (nextView: RouteView) => void;
}

export default function AppHeader({
  displayName,
  avatarUrl,
  onGoTo,
}: Props) {
  return (
    <div className="header">
      <div className="profile-trigger" onClick={() => onGoTo('profile')}>
        <div className="avatar-wrap">
          <div className={`avatar ${!avatarUrl ? 'is-placeholder' : ''}`}>
            {avatarUrl ? (
              <img src={avatarUrl} alt={displayName} className="avatar-img" />
            ) : (
              <SparkArt />
            )}
          </div>
        </div>
        <b className="profile-name">{displayName}</b>
      </div>
    </div>
  );
}
