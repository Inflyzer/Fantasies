import React from 'react';
import { type UserPhoto } from './Types';
import { MoonArt, SparkArt } from './Arts';

interface Props {
  profileAuthor: string;
  photos: UserPhoto[];
  avatarUrl: string | null;
  loading: boolean;
  onAlbumChange: (mode: 'grid' | 'carousel' | null, idx: number, fromGrid: boolean) => void;
}

export default function Stage({
  profileAuthor,
  photos,
  avatarUrl,
  loading,
  onAlbumChange,
}: Props) {
  const secondaryPhoto =
    photos.length === 0
      ? null
      : avatarUrl && photos[0]?.url === avatarUrl
      ? photos.length > 1
        ? photos[1]
        : null
      : photos[0];

  const secondaryIndex = secondaryPhoto
    ? Math.max(
        0,
        photos.findIndex((p) => p.id === secondaryPhoto.id)
      )
    : 0;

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

  const handleOpenSecondary = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (photos.length === 0 || !secondaryPhoto) {
      onAlbumChange('grid', 0, false);
      return;
    }
    onAlbumChange('carousel', secondaryIndex, false);
  };

  return (
    <div className="profile-cascade-stage">
      <div className="profile-avatar-anchor">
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
      </div>

      {!loading && (
        <button
          type="button"
          className={`profile-secondary-circle ${!secondaryPhoto ? 'is-placeholder' : ''}`}
          onClick={handleOpenSecondary}
          aria-label="Все фото"
        >
          {secondaryPhoto ? (
            <img src={secondaryPhoto.url} alt="" />
          ) : photos.length === 0 ? (
            <MoonArt />
          ) : (
            <SparkArt />
          )}
        </button>
      )}
    </div>
  );
}
