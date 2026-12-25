import React from 'react';
import { type UserGender, type UserPhoto } from './Types';
import { SparkArt } from './Arts';

interface Props {
  profileAuthor: string;
  photos: UserPhoto[];
  avatarUrl: string | null;
  city: string | null;
  gender: UserGender | null;
  isOwner: boolean;
  loading: boolean;
  onOpenCityPicker: () => void;
  onOpenGenderPicker: () => void;
  onAlbumChange: (mode: 'grid' | 'carousel' | null, idx: number, fromGrid: boolean) => void;
}

function getGenderEmoji(gender: UserGender | null): string {
  if (gender === 'male') return '♂️';
  if (gender === 'female') return '♀️';
  return '⚧️';
}

export default function Stage({
  profileAuthor,
  photos,
  avatarUrl,
  city,
  gender,
  isOwner,
  loading,
  onOpenCityPicker,
  onOpenGenderPicker,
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

  const genderEmoji = getGenderEmoji(gender);

  return (
    <>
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

      {!loading && (
        <div className="profile-city-row">
          {isOwner ? (
            <button
              type="button"
              className={`profile-city-plain is-clickable ${!city ? 'is-empty' : ''}`}
              onClick={onOpenCityPicker}
              aria-label={city ? `Город: ${city}` : 'Выбрать город'}
            >
              {city || '🏙️'}
            </button>
          ) : (
            <span className={`profile-city-plain ${!city ? 'is-empty' : ''}`}>
              {city || '🏙️'}
            </span>
          )}

          <span className="profile-meta-sep" aria-hidden="true">|</span>

          {isOwner ? (
            <button
              type="button"
              className="profile-city-plain is-empty is-clickable"
              onClick={onOpenGenderPicker}
              aria-label="Выбрать пол"
            >
              {genderEmoji}
            </button>
          ) : (
            <span className="profile-city-plain is-empty">
              {genderEmoji}
            </span>
          )}
        </div>
      )}
    </>
  );
}
