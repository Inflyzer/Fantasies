import React, { useRef } from 'react';
import { type UserPhoto } from './ProfileHook';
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
  onOpenDirect?: (peer: string) => void;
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
  onOpenDirect,
  onUpload,
  onAlbumChange,
}: Props) {
  const fileInputRef = useRef<HTMLInputElement>(null);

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
    onAlbumChange('carousel', resolvedAvatarIdx, false);
  };

  const handleOpenSecondary = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (photos.length === 0 || !secondaryPhoto) {
      triggerUploadOrEmpty();
      return;
    }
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

  const handleOpenDm = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onOpenDirect) {
      onOpenDirect(profileAuthor);
    } else {
      window.dispatchEvent(new CustomEvent('app:open-direct', { detail: profileAuthor }));
    }
  };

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
        {!isOwner && (
          <button
            type="button"
            className="profile-dm-bubble"
            style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer' }}
            onClick={handleOpenDm}
            aria-label="Написать личное сообщение"
          >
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
          </button>
        )}

        <div className="profile-avatar-anchor">
          {isOwner &&
            THEME_IDS.map((sw, idx) => {
              const active = sw.id === profileTheme;
              const angle = -132 - idx * 13.5;
              return (
                <button
                  key={sw.id}
                  type="button"
                  style={{ '--dot-angle': `${angle}deg` } as React.CSSProperties}
                  className={`profile-theme-dot swatch-${sw.id} ${active ? 'active' : ''}`}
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
