import React from 'react';
import { type UserPhoto } from './Types';
import { SparkArt } from './Arts';

interface Props {
  profileAuthor: string;
  photos: UserPhoto[];
  avatarUrl: string | null;
  onAlbumChange: (mode: 'grid' | 'carousel' | null, idx: number, fromGrid: boolean) => void;
}

export default function Stage({
  profileAuthor,
  photos,
  avatarUrl,
  onAlbumChange,
}: Props) {
  const avatarIdx = avatarUrl ? photos.findIndex((p) => p.url === avatarUrl) : -1;
  const resolvedAvatarIdx = avatarIdx !== -1 ? avatarIdx : 0;
  const avatarPhoto = photos[resolvedAvatarIdx] || null;

  const handleOpenAvatar = () => {
    if (photos.length === 0 || !avatarPhoto) {
      onAlbumChange('grid', 0, false);
      return;
    }
    onAlbumChange('carousel', resolvedAvatarIdx, false);
  };

  return (
    <div
      className={`profile-big-avatar clickable ${!avatarUrl ? 'is-placeholder' : ''}`}
      onClick={handleOpenAvatar}
    >
      {avatarUrl ? (
        <img src={avatarUrl} alt={profileAuthor} className="profile-big-avatar-img" />
      ) : (
        <SparkArt />
      )}
    </div>
  );
}
