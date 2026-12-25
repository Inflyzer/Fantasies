import React, { useEffect, useState } from 'react';
import { type UserGender, type UserPhoto } from './Types';
import { SparkArt } from './Arts';

interface Props {
  profileAuthor: string;
  photos: UserPhoto[];
  avatarUrl: string | null;
  city: string | null;
  gender: UserGender | null;
  birthDate: string | null;
  isOwner: boolean;
  loading: boolean;
  onOpenCityPicker: () => void;
  onOpenGenderPicker: () => void;
  onOpenAgePicker: () => void;
  onAlbumChange: (mode: 'grid' | 'carousel' | null, idx: number, fromGrid: boolean) => void;
}

function getGenderEmoji(gender: UserGender | null): string {
  if (gender === 'male') return '♂️';
  if (gender === 'female') return '♀️';
  return '⚧️';
}

export function calcAgeFromIso(iso: string | null): number | null {
  if (!iso) return null;
  const parts = iso.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return null;
  const [y, m, d] = parts;
  const now = new Date();
  let age = now.getFullYear() - y;
  const curMonth = now.getMonth() + 1;
  const curDay = now.getDate();
  if (curMonth < m || (curMonth === m && curDay < d)) {
    age -= 1;
  }
  return age >= 0 ? age : null;
}

function formatBirthDateDigits(iso: string | null): string {
  if (!iso) return '';
  const [y, m, d] = iso.split('-');
  if (!y || !m || !d) return iso;
  return `${d}.${m}.${y}`;
}

export default function Stage({
  profileAuthor,
  photos,
  avatarUrl,
  city,
  gender,
  birthDate,
  isOwner,
  loading,
  onOpenCityPicker,
  onOpenGenderPicker,
  onOpenAgePicker,
  onAlbumChange,
}: Props) {
  const [guestDateVisible, setGuestDateVisible] = useState(false);

  useEffect(() => {
    setGuestDateVisible(false);
  }, [profileAuthor, birthDate]);

  useEffect(() => {
    if (!guestDateVisible) return;
    const hideTip = () => setGuestDateVisible(false);
    document.addEventListener('pointerdown', hideTip);
    return () => document.removeEventListener('pointerdown', hideTip);
  }, [guestDateVisible]);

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
  const age = calcAgeFromIso(birthDate);
  const hasAge = age !== null;
  const canClickAge = isOwner || hasAge;

  const handleAgeClick = () => {
    if (isOwner) {
      onOpenAgePicker();
    } else if (hasAge) {
      setGuestDateVisible((prev) => !prev);
    }
  };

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

          <span className="profile-meta-sep" aria-hidden="true">|</span>

          <div
            className="profile-age-anchor"
            onPointerDown={(e) => e.stopPropagation()}
          >
            {!isOwner && guestDateVisible && hasAge && (
              <div className="profile-age-popover" role="status">
                {formatBirthDateDigits(birthDate)}
              </div>
            )}

            {canClickAge ? (
              <button
                type="button"
                className={`profile-city-plain is-clickable ${!hasAge ? 'is-empty' : ''}`}
                onClick={handleAgeClick}
                aria-label={hasAge ? `Возраст: ${age}` : 'Указать дату рождения'}
              >
                {hasAge ? age : '🎂'}
              </button>
            ) : (
              <span className="profile-city-plain is-empty">🎂</span>
            )}
          </div>
        </div>
      )}
    </>
  );
}
