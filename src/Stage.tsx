import React, { useLayoutEffect, useRef } from 'react';
import { type UserPhoto } from './ProfileHook';
import { getActiveFlight, notifyFlightTargetMounted, savePhotoFlight } from './Flight';
import { MoonArt, SparkArt } from './Arts';

export type ProfileThemeId = 'malachite' | 'startups' | 'travel' | 'stories' | 'fantasies';

const THEME_IDS: { id: ProfileThemeId; label: string }[] = [
  { id: 'malachite', label: 'Изумруд' },
  { id: 'startups', label: 'Небоскрёбы' },
  { id: 'travel', label: 'Закат' },
  { id: 'stories', label: 'Тёмное дерево' },
  { id: 'fantasies', label: 'Фантазии' },
];

interface Props {
  isOwner: boolean;
  profileAuthor: string;
  photos: UserPhoto[];
  avatarUrl: string | null;
  loading: boolean;
  uploadingPct: number | null;
  profileTheme: ProfileThemeId;
  onSelectTheme: (theme: ProfileThemeId) => void;
  onUpload: (files: File[]) => void;
  onAlbumChange: (mode: 'grid' | 'carousel' | null, idx: number, fromGrid: boolean) => void;
}

export default function Stage({
  isOwner,
  profileAuthor,
  photos,
  avatarUrl,
  loading,
  uploadingPct,
  profileTheme,
  onSelectTheme,
  onUpload,
  onAlbumChange,
}: Props) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const avatarBoxRef = useRef<HTMLDivElement>(null);
  const secondaryBoxRef = useRef<HTMLButtonElement>(null);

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

  useLayoutEffect(() => {
    if (avatarBoxRef.current && avatarPhoto) {
      notifyFlightTargetMounted(avatarPhoto.id, avatarBoxRef.current);
    }
    if (secondaryBoxRef.current && secondaryPhoto) {
      notifyFlightTargetMounted(secondaryPhoto.id, secondaryBoxRef.current);
    }
  });

  const triggerUploadOrEmpty = () => {
    if (isOwner) {
      if (uploadingPct === null) fileInputRef.current?.click();
    } else {
      onAlbumChange('grid', 0, false);
    }
  };

  const handleOpenAvatar = () => {
    if (photos.length === 0 || !avatarPhoto) {
      triggerUploadOrEmpty();
      return;
    }
    savePhotoFlight(avatarPhoto.id, avatarPhoto.url, avatarBoxRef.current);
    onAlbumChange('carousel', resolvedAvatarIdx, false);
  };

  const handleOpenSecondary = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (photos.length === 0 || !secondaryPhoto) {
      triggerUploadOrEmpty();
      return;
    }
    savePhotoFlight(secondaryPhoto.id, secondaryPhoto.url, secondaryBoxRef.current);
    onAlbumChange('carousel', secondaryIndex, false);
  };

  const handleOpenGrid = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (photos.length === 0) {
      triggerUploadOrEmpty();
      return;
    }
    onAlbumChange('grid', 0, false);
  };

  const handleFilesPick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = Array.from(e.target.files || []);
    e.target.value = '';
    if (raw.length > 0) onUpload(raw);
  };

  const activeFlight = getActiveFlight();
  const hideAvatarForFlight = Boolean(
    activeFlight && avatarPhoto && activeFlight.photoId === avatarPhoto.id
  );
  const hideSecondaryForFlight = Boolean(
    activeFlight && secondaryPhoto && activeFlight.photoId === secondaryPhoto.id
  );

  return (
    <>
      {isOwner && (
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          multiple
          style={{ display: 'none' }}
          onChange={handleFilesPick}
        />
      )}

      <div className="profile-cascade-stage">
        <div className="profile-dm-bubble" aria-label="Личные сообщения">
          <svg width="76" height="72" viewBox="0 0 46 44" fill="none">
            <defs>
              <linearGradient id="dmBubbleGrad" x1="4" y1="2" x2="42" y2="40" gradientUnits="userSpaceOnUse">
                <stop offset="0%" style={{ stopColor: 'var(--c1)' }} />
                <stop offset="100%" style={{ stopColor: 'var(--c2)' }} />
              </linearGradient>
            </defs>
            <path
              d="M23 4C11.954 4 3 11.611 3 21c0 4.35 1.93 8.316 5.1 11.318-.57 3.09-2.18 5.792-2.25 5.908a1.2 1.2 0 0 0 1.24 1.8c3.67-.58 6.81-2.06 8.66-3.09A22.7 22.7 0 0 0 23 38c11.046 0 20-7.611 20-17S34.046 4 23 4Z"
              fill="url(#dmBubbleGrad)"
              style={{ stroke: 'var(--c-ring)' }}
              strokeWidth="1.4"
              strokeLinejoin="round"
            />
          </svg>
        </div>

        <div className="profile-avatar-anchor">
          {isOwner &&
            THEME_IDS.map((sw, idx) => {
              const active = sw.id === profileTheme;
              return (
                <button
                  key={sw.id}
                  type="button"
                  className={`profile-theme-dot swatch-${sw.id} arc-dot-${idx} ${active ? 'active' : ''}`}
                  onClick={() => onSelectTheme(sw.id)}
                  aria-label={sw.label}
                />
              );
            })}

          {isOwner && (
            <button
              type="button"
              className="profile-add-badge"
              disabled={uploadingPct !== null}
              onClick={(e) => {
                e.stopPropagation();
                fileInputRef.current?.click();
              }}
              aria-label="Добавить фото"
            >
              {uploadingPct !== null ? (
                <span className="profile-badge-pct">{uploadingPct}%</span>
              ) : (
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="12" y1="5" x2="12" y2="19" />
                  <line x1="5" y1="12" x2="19" y2="12" />
                </svg>
              )}
            </button>
          )}

          <div
            ref={avatarBoxRef}
            data-flight-id={avatarPhoto?.id}
            data-flight-circle="1"
            className={`profile-big-avatar clickable ${!avatarUrl ? 'is-placeholder' : ''} ${
              hideAvatarForFlight ? 'flight-target-hidden' : ''
            }`}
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
            ref={secondaryBoxRef}
            type="button"
            data-flight-id={secondaryPhoto?.id}
            data-flight-circle="1"
            className={`profile-secondary-circle ${!secondaryPhoto ? 'is-placeholder' : ''} ${
              hideSecondaryForFlight ? 'flight-target-hidden' : ''
            }`}
            onClick={handleOpenSecondary}
            aria-label="Второе фото"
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

        {!loading && (
          <button
            type="button"
            className="profile-photo-badge"
            onClick={handleOpenGrid}
            aria-label="Все фото"
          >
            {photos.length}
          </button>
        )}
      </div>
    </>
  );
}
