import React, { useRef, useState } from 'react';
import { buildProfileShareUrl, shareLink, type RouteView } from './Link';
import { useProfilePhotos } from './ProfileHook';
import Album from './Album';

interface Props {
  profileAuthor: string;
  currentAuthor: string;
  albumMode: 'grid' | 'carousel' | null;
  albumIndex: number;
  albumFromGrid: boolean;
  myCount: number;
  totalUnread: number;
  onGoTo: (nextView: RouteView) => void;
  onSignOut: () => void;
  onDeleteAccount: () => void;
  onAlbumChange: (mode: 'grid' | 'carousel' | null, idx: number, fromGrid: boolean) => void;
  onAvatarUpdated?: (url: string | null) => void;
  onGoFeed: () => void;
}

function AvatarPlaceholder() {
  return (
    <svg
      className="avatar-placeholder-svg"
      viewBox="0 0 120 120"
      fill="none"
      aria-hidden="true"
    >
      {/* Тонкие спокойные орбиты */}
      <circle cx="60" cy="60" r="44" stroke="currentColor" strokeOpacity="0.14" strokeWidth="1" strokeDasharray="3 4" />
      <circle cx="60" cy="60" r="30" stroke="currentColor" strokeOpacity="0.12" strokeWidth="1" />

      {/* Минималистичная четырёхлучевая искра идеи по центру */}
      <path
        d="M60 36C61.2 49.5 70.5 58.8 84 60C70.5 61.2 61.2 70.5 60 84C58.8 70.5 49.5 61.2 36 60C49.5 58.8 58.8 49.5 60 36Z"
        stroke="currentColor"
        strokeOpacity="0.45"
        strokeWidth="1.6"
        strokeLinejoin="round"
        fill="currentColor"
        fillOpacity="0.06"
      />

      {/* Маленькие спутники-мысли */}
      <circle cx="83" cy="39" r="2.2" fill="currentColor" fillOpacity="0.35" />
      <circle cx="38" cy="80" r="1.8" fill="currentColor" fillOpacity="0.28" />
    </svg>
  );
}

export default function Profile({
  profileAuthor,
  currentAuthor,
  albumMode,
  albumIndex,
  albumFromGrid,
  myCount,
  totalUnread,
  onGoTo,
  onSignOut,
  onDeleteAccount,
  onAlbumChange,
  onAvatarUpdated,
  onGoFeed,
}: Props) {
  const {
    isOwner,
    photos,
    avatarUrl,
    loading,
    uploadingPct,
    deletingId,
    savingOrder,
    settingAvatar,
    setAsAvatar,
    uploadPhotos,
    deletePhoto,
    savePhotosOrder,
  } = useProfilePhotos(profileAuthor, currentAuthor, onAvatarUpdated);

  const [copied, setCopied] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Превью для среднего кругляшка: 1-е фото, а если оно и есть аватар — то 2-е фото
  const secondaryIdx =
    photos.length === 0
      ? -1
      : avatarUrl && photos[0]?.url === avatarUrl
      ? photos.length > 1
        ? 1
        : 0
      : 0;

  const secondaryPhoto = secondaryIdx >= 0 ? photos[secondaryIdx] : null;

  const handleOpenAvatar = () => {
    if (photos.length === 0) {
      onAlbumChange('grid', 0, false);
      return;
    }
    const foundIdx = avatarUrl ? photos.findIndex((p) => p.url === avatarUrl) : -1;
    onAlbumChange('carousel', foundIdx !== -1 ? foundIdx : 0, false);
  };

  // Нажатие на средний кружок всегда открывает карусель с первого фото (индекс 0)
  const handleOpenSecondary = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (photos.length > 0) {
      onAlbumChange('carousel', 0, false);
    } else {
      onAlbumChange('grid', 0, false);
    }
  };

  const handleOpenGrid = (e: React.MouseEvent) => {
    e.stopPropagation();
    onAlbumChange('grid', 0, false);
  };

  const handleFilesPick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = Array.from(e.target.files || []);
    e.target.value = '';
    if (raw.length > 0) {
      uploadPhotos(raw);
    }
  };

  const handleShare = () => {
    const url = buildProfileShareUrl(profileAuthor);
    shareLink(url, `Страница пользователя ${profileAuthor}`, () => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  return (
    <div className="feed-container">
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

      <div className="profile-banner">
        <button
          type="button"
          className={`btn-ghost profile-top-share ${copied ? 'copied' : ''}`}
          onClick={handleShare}
          title="Поделиться страницей"
          aria-label="Поделиться страницей"
        >
          {copied ? (
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="20 6 9 17 4 12" />
            </svg>
          ) : (
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="7" y1="17" x2="17" y2="7" />
              <polyline points="7 7 17 7 17 17" />
            </svg>
          )}
        </button>

        <div className="profile-banner-top">
          <div className="profile-cascade-stage">
            {isOwner && (
              <button
                type="button"
                className="profile-add-badge"
                disabled={uploadingPct !== null}
                onClick={(e) => {
                  e.stopPropagation();
                  fileInputRef.current?.click();
                }}
                title="Добавить фото"
                aria-label="Добавить фото"
              >
                {uploadingPct !== null ? (
                  <span className="profile-badge-pct">{uploadingPct}%</span>
                ) : (
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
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
                <AvatarPlaceholder />
              )}
            </div>

            {!loading && secondaryPhoto && (
              <button
                type="button"
                className="profile-secondary-circle"
                onClick={handleOpenSecondary}
                title="Открыть с первого фото"
              >
                <img src={secondaryPhoto.url} alt="" />
              </button>
            )}

            {!loading && (
              <button
                type="button"
                className={`profile-photo-badge ${!secondaryPhoto ? 'no-secondary' : ''}`}
                onClick={handleOpenGrid}
                title="Все фото (плитка)"
              >
                {photos.length}
              </button>
            )}
          </div>

          <div className="profile-banner-info">
            <div className="profile-banner-name">{profileAuthor}</div>
          </div>
        </div>

        {isOwner ? (
          <div className="profile-owner-menu">
            <button
              type="button"
              className="btn-pink profile-menu-primary"
              onClick={() => onGoTo('create')}
            >
              + Создать фантазию
            </button>

            <button
              type="button"
              className="btn-ghost profile-menu-btn"
              onClick={() => onGoTo('manage')}
            >
              Мои фантазии ({myCount})
            </button>

            <button
              type="button"
              className="btn-ghost profile-menu-btn"
              onClick={() => onGoTo('bookmarks')}
            >
              Мои закладки
            </button>

            <button
              type="button"
              className="btn-ghost profile-menu-btn profile-menu-chats"
              onClick={() => onGoTo('chats')}
            >
              <span>Мои чаты</span>
              {totalUnread > 0 && <span className="unread-pill">+{totalUnread}</span>}
            </button>

            <div className="profile-menu-divider" />

            <button
              type="button"
              className="btn-ghost profile-menu-btn"
              onClick={onSignOut}
            >
              Выйти из аккаунта
            </button>

            <button
              type="button"
              className="btn-ghost profile-menu-btn profile-menu-danger"
              onClick={onDeleteAccount}
            >
              Удалить аккаунт
            </button>
          </div>
        ) : (
          <button type="button" className="btn-ghost profile-own-btn" onClick={onGoFeed}>
            В главное меню
          </button>
        )}
      </div>

      {albumMode !== null && (
        <Album
          isOwner={isOwner}
          profileAuthor={profileAuthor}
          photos={photos}
          avatarUrl={avatarUrl}
          viewMode={albumMode}
          currentIndex={albumIndex}
          cameFromGrid={albumFromGrid}
          loading={loading}
          uploadingPct={uploadingPct}
          deletingId={deletingId}
          savingOrder={savingOrder}
          settingAvatar={settingAvatar}
          onSetAvatar={setAsAvatar}
          onUpload={uploadPhotos}
          onDelete={deletePhoto}
          onSaveOrder={savePhotosOrder}
          onStateChange={onAlbumChange}
        />
      )}
    </div>
  );
}
