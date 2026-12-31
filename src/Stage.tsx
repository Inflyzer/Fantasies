import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { type UserGender, type UserPhoto } from './Types';
import { NightCatArt } from './Nightcat';
import { isPhotoAvatarSource } from './Avacrop';
import { useHistoryGuard } from './History';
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

function openYandexMapForCity(cityName: string | null) {
  const clean = cityName?.trim();
  if (!clean) return;
  const url = `https://yandex.ru/maps/?text=${encodeURIComponent(clean)}`;
  window.open(url, '_blank', 'noopener,noreferrer');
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

  useHistoryGuard(Boolean(activeTip), '__metaTipModal', () => {
    setActiveTip(null);
    return true;
  });

  useEffect(() => {
    if (isOwner) return;
    const timer = window.setInterval(() => setNowMs(Date.now()), 30000);
    return () => window.clearInterval(timer);
  }, [isOwner]);

  const closeTip = () => {
    if (window.history.state?.__metaTipModal) {
      window.history.back();
      return;
    }
    setActiveTip(null);
  };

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

  const hasCity = Boolean(city && city.trim());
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

  const tipValue =
    activeTip === 'age' && hasAge
      ? formatBirthDateDigits(birthDate)
      : activeTip === 'seen' && hasLastSeen
      ? formatLastSeenExact(lastSeenAt)
      : null;

  const themeTarget = document.querySelector('.page-app') || document.body;

  return (
    <>
      <div
        className={`profile-big-avatar clickable ${!avatarUrl ? 'is-placeholder' : ''}`}
        onClick={handleOpenAvatar}
      >
        {avatarUrl ? (
          <img src={avatarUrl} alt={profileAuthor} className="profile-big-avatar-img" />
        ) : (
          <NightCatArt />
        )}
      </div>

      {!loading && (
        <>
          <div className="profile-city-row">
            {isOwner ? (
              <button
                type="button"
                className={`profile-city-plain profile-city-name is-clickable ${!hasCity ? 'is-empty' : ''}`}
                onClick={onOpenCityPicker}
                aria-label={hasCity ? `Город: ${city}` : 'Выбрать город'}
              >
                {city || '🏙️'}
              </button>
            ) : hasCity ? (
              <button
                type="button"
                className="profile-city-plain profile-city-name is-clickable"
                onClick={() => openYandexMapForCity(city)}
                aria-label={`Открыть ${city} на Яндекс Картах`}
              >
                {city}
              </button>
            ) : (
              <span className="profile-city-plain profile-city-name is-empty">🏙️</span>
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

            <span className="profile-meta-sep" aria-hidden="true">|</span>

            {isOwner ? (
              <button
                type="button"
                className={`profile-seen-pill ${hasCity ? 'is-map is-clickable' : ''}`}
                disabled={!hasCity}
                onClick={() => openYandexMapForCity(city)}
                aria-label={hasCity ? `Открыть ${city} на Яндекс Картах` : 'Город не выбран'}
              >
                карта
              </button>
            ) : (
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

      {tipValue &&
        createPortal(
          <div className="meta-tip-backdrop" onClick={closeTip}>
            <div className="glass-box meta-tip-card">{tipValue}</div>
          </div>,
          themeTarget
        )}
    </>
  );
}
