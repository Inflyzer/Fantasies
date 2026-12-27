import React from 'react';
import { type RouteView } from './Types';
import { SparkArt } from './Arts';
import { parseAvatarUrlAndCrop } from './Albumhook';
import CropImg from './Cropimg';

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
  const parsed = parseAvatarUrlAndCrop(avatarUrl);

  return (
    <div className="header">
      <div className="profile-trigger" onClick={() => onGoTo('profile')}>
        <div className="avatar-wrap">
          <div className={`avatar ${!parsed.url ? 'is-placeholder' : ''}`}>
            {parsed.url ? (
              <CropImg src={parsed.url} alt={displayName} crop={parsed.crop} className="avatar-img" />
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
