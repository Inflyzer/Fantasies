import React, { useState, useEffect } from 'react';
import { buildProfileShareUrl, shareLink } from './Link';
import { useProfilePhotos } from './ProfileHook';
import Album from './Album';

interface Props {
  profileAuthor: string;
  currentAuthor: string;
  onAvatarUpdated?: (url: string | null) => void;
  onGoFeed: () => void;
}

export default function Profile({
  profileAuthor,
  currentAuthor,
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

  const [albumOpen, setAlbumOpen] = useState(false);
  const [albumInitialIndex, setAlbumInitialIndex] = useState(0);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setAlbumOpen(false);
    setAlbumInitialIndex(0);
  }, [profileAuthor]);

  const handleOpenFromStart = () => {
    setAlbumInitialIndex(0);
    setAlbumOpen(true);
  };

  const handleOpenAvatar = () => {
    if (!avatarUrl || photos.length === 0) return;
    const foundIdx = photos.findIndex((p) => p.url === avatarUrl);
    setAlbumInitialIndex(foundIdx !== -1 ? foundIdx : 0);
    setAlbumOpen(true);
  };

  const handleShare = () => {
    const url = buildProfileShareUrl(profileAuthor);
    shareLink(url, `Страница пользователя ${profileAuthor}`, () => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const canOpenAvatar = Boolean(avatarUrl && photos.length > 0);

  return (
    <div className="feed-container">
      <div className="profile-banner">
        <div className="profile-banner-top">
          <div
            className={`profile-big-avatar ${canOpenAvatar ? 'clickable' : ''}`}
            onClick={canOpenAvatar ? handleOpenAvatar : undefined}
          >
            {avatarUrl ? (
              <img src={avatarUrl} alt={profileAuthor} className="profile-big-avatar-img" />
            ) : (
              profileAuthor[0]?.toUpperCase()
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
            className="btn-pink profile-upload-btn"
            onClick={handleOpenFromStart}
          >
            {isOwner ? 'Мои фото' : 'Фото'} {!loading && `(${photos.length})`}
          </button>

          <button
            type="button"
            className="btn-ghost profile-share-btn"
            onClick={handleShare}
            title="Поделиться страницей"
          >
            {copied ? '✓ Скопировано' : '↗ Поделиться'}
          </button>
        </div>

        {!isOwner && (
          <button type="button" className="btn-ghost profile-own-btn" onClick={onGoFeed}>
            В главное меню
          </button>
        )}
      </div>

      {albumOpen && (
        <Album
          isOwner={isOwner}
          photos={photos}
          avatarUrl={avatarUrl}
          initialIndex={albumInitialIndex}
          loading={loading}
          uploadingPct={uploadingPct}
          deletingId={deletingId}
          savingOrder={savingOrder}
          settingAvatar={settingAvatar}
          onSetAvatar={setAsAvatar}
          onUpload={uploadPhotos}
          onDelete={deletePhoto}
          onSaveOrder={savePhotosOrder}
          onClose={() => setAlbumOpen(false)}
        />
      )}
    </div>
  );
}
