import React, { useEffect, useState } from 'react';
import { type AvatarCropData, type UserGender, type UserPhoto } from './Types';
import { SparkArt } from './Arts';
import CropImg from './Cropimg';

interface Props {
  profileAuthor: string;
  photos: UserPhoto[];
  avatarUrl: string | null;
  avatarCrop?: AvatarCropData | null;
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

function pluralRu(n: number, one: string, few: string, many: string): string {
  const mod100 = n % 100;
  if (mod100 >= 11 && mod100 <= 14) return many;
  const mod10 = n % 10;
  if (mod10 === 1) return one;
  if (mod10 >= 2 && mod10 <= 4) return few;
  return many;
}

function formatLastSeenLabel(iso: string | null, nowMs: number): { text: string; isOnline: boolean } {
  if (!iso) return { text: '—', isOnline: false };
  const ts = Date.parse(iso);
  if (Number.isNaN(ts)) return { text: '—', isOnline: false };

  const diffSec = Math.max(0, Math.floor((nowMs - ts) / 1000));
  const diffMin = Math.floor(diffSec / 60);

  if (diffMin < 4) return { text: 'онлайн', isOnline: true };
  if (diffMin < 60) return { text: `${diffMin} мин`, isOnline: false };

  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) {
    return { text: `${diffHours} ${pluralRu(diffHours, 'час', 'часа', 'часов')}`, isOnline: false };
  }

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 30) {
    return { text: `${diffDays} ${pluralRu(diffDays, 'день', 'дня', 'дней')}`, isOnline: false };
  }

  const diffMonths = Math.floor(diffDays / 30);
  if (diffMonths < 12) {
    return { text: `${Math.max(1, diffMonths)} мес`, isOnline: false };
  }

  const diffYears = Math.floor(diffDays / 365);
  const y = Math.max(1, diffYears);
  return { text: `${y} ${pluralRu(y, 'год', 'года', 'лет')}`, isOnline: false };
}

function formatLastSeenExact(iso: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const datePart = d.toLocaleDateString('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
  const timePart = d.toLocaleTimeString('ru-RU', {
    hour: '2-digit',
    minute: '2-digit',
  });
  return `${datePart}, ${timePart}`;
}

export default function Stage({
  profileAuthor,
  photos,
  avatarUrl,
  avatarCrop,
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
          <CropImg
            src={avatarUrl}
            alt={profileAuthor}
            crop={avatarCrop}
            className="profile-big-avatar-img"
          />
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
