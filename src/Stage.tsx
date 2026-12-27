import React, { useEffect, useState } from 'react';
import { type UserGender, type UserPhoto } from './Types';
import { SparkArt } from './Arts';
import { isPhotoAvatarSource } from './Avacrop';
import {
  getGenderEmoji,
  calcAgeFromIso,
  formatBirthDateDigits,
  formatLastSeenLabel,
  formatLastSeenExact,
} from './Usermeta';

interface Props {
  profileAuthor: string;
  photos: UserPhoto[];
  avatarUrl: string | null;
  city: string | null;
  gender: UserGender | null;
  birthDate: string | null;
  lastSeenAt: string | null;
  bioText: string;
  isOwner: boolean;
  loading: boolean;
  onOpenCityPicker: () => void;
  onOpenGenderPicker: () => void;
  onOpenAgePicker: () => void;
  onOpenBioEditor: () => void;
  onAlbumChange: (mode: 'grid' | 'carousel' | null, idx: number, fromGrid: boolean) => void;
}

export default function Stage({
  profileAuthor,
  photos,
  avatarUrl,
  city,
  gender,
  birthDate,
  lastSeenAt,
  bioText,
  isOwner,
  loading,
  onOpenCityPicker,
  onOpenGenderPicker,
  onOpenAgePicker,
  onOpenBioEditor,
  onAlbumChange,
}: Props) {
  const [activeTip, setActiveTip] = useState<'age' | 'seen' | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    setActiveTip(null);
  }, [profileAuthor, birthDate, lastSeenAt]);

  useEffect(() => {
    if (!activeTip) return;
    const hideTip = () => setActiveTip(null);
    document.addEventListener('pointerdown', hideTip);
    return () => document.removeEventListener('pointerdown', hideTip);
  }, [activeTip]);

  useEffect(() => {
    if (isOwner) return;
    const timer = window.setInterval(() => setNowMs(Date.now()), 30000);
    return () => window.clearInterval(timer);
  }, [isOwner]);

  const avatarIdx = avatarUrl ? photos.findIndex((p) => isPhotoAvatarSource(avatarUrl, p)) : -1;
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
      setActiveTip((prev) => (prev === 'age' ? null : 'age'));
    }
  };

  const seenInfo = formatLastSeenLabel(lastSeenAt, nowMs);
  const hasLastSeen = Boolean(lastSeenAt && seenInfo.text !== '—');
  const trimmedBio = bioText.trim();
  const showBioCard = isOwner || Boolean(trimmedBio);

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
        <>
          <div className="profile-city-row">
            {isOwner ? (
              <button
                type="button"
                className={`profile-city-plain profile-city-name is-clickable ${!city ? 'is-empty' : ''}`}
                onClick={onOpenCityPicker}
                aria-label={city ? `Город: ${city}` : 'Выбрать город'}
              >
                {city || '🏙️'}
              </button>
            ) : (
              <span className={`profile-city-plain profile-city-name ${!city ? 'is-empty' : ''}`}>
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
              {!isOwner && activeTip === 'age' && hasAge && (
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

            {!isOwner && (
              <>
                <span className="profile-meta-sep" aria-hidden="true">|</span>

                <div
                  className="profile-age-anchor"
                  onPointerDown={(e) => e.stopPropagation()}
                >
                  {activeTip === 'seen' && hasLastSeen && (
                    <div className="profile-age-popover" role="status">
                      {formatLastSeenExact(lastSeenAt)}
                    </div>
                  )}

                  <button
                    type="button"
                    className={`profile-seen-pill ${seenInfo.isOnline ? 'is-online' : ''} ${
                      hasLastSeen ? 'is-clickable' : ''
                    }`}
                    disabled={!hasLastSeen}
                    onClick={() => {
                      if (hasLastSeen) {
                        setActiveTip((prev) => (prev === 'seen' ? null : 'seen'));
                      }
                    }}
                  >
                    {seenInfo.text}
                  </button>
                </div>
              </>
            )}
          </div>

          {showBioCard && (
            <div className="profile-bio-wrap">
              {isOwner ? (
                <button
                  type="button"
                  className={`profile-bio-card is-owner ${!trimmedBio ? 'is-empty' : ''}`}
                  onClick={onOpenBioEditor}
                >
                  <div className="profile-bio-text">
                    {trimmedBio || 'Напиши о себе'}
                  </div>
                </button>
              ) : (
                <div className="profile-bio-card">
                  <div className="profile-bio-text">{trimmedBio}</div>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </>
  );
}
