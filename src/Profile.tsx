import React, { useState } from 'react';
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

  // Индекс для второго кругляшка: 1-е фото, а если оно и есть аватар — то 2-е фото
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

  const handleOpenSecondary = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (secondaryIdx >= 0) {
      onAlbumChange('carousel', secondaryIdx, false);
    } else {
      onAlbumChange('grid', 0, false);
    }
  };

  const handleOpenGrid = (e: React.MouseEvent) => {
    e.stopPropagation();
    onAlbumChange('grid', 0, false);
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
      <div className="profile-banner">
        <div className="profile-banner-top">
          <div className="profile-cascade-stage">
            <div className="profile-big-avatar clickable" onClick={handleOpenAvatar}>
              {avatarUrl ? (
                <img src={avatarUrl} alt={profileAuthor} className="profile-big-avatar-img" />
              ) : (
                profileAuthor[0]?.toUpperCase()
              )}
            </div>

            {!loading && secondaryPhoto && (
              <button
                type="button"
                className="profile-secondary-circle"
                onClick={handleOpenSecondary}
                title="Открыть фото"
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
            <div className="profile-banner-sub">
              {isOwner ? 'Моя страница' : 'Страница пользователя'}
            </div>
          </div>
        </div>

        <div className="profile-banner-actions">
          <button
            type="button"
            className="btn-ghost profile-share-btn"
            onClick={handleShare}
            title="Поделиться страницей"
          >
            {copied ? '✓ Скопировано' : '↗ Поделиться'}
          </button>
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
