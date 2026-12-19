import React, { useState, useEffect, useCallback } from 'react';
import { buildProfileShareUrl, shareLink } from './Link';
import { useProfilePhotos } from './ProfileHook';
import Album from './Album';

interface Props {
  profileAuthor: string;
  currentAuthor: string;
  onAvatarUpdated?: (url: string | null) => void;
  onGoFeed: () => void;
}

function readAlbumStateFromHash() {
  const raw = window.location.hash.replace(/^#/, '');
  const params = new URLSearchParams(raw);
  const albumParam = params.get('album');
  if (!albumParam) {
    return { open: false, mode: 'grid' as const, index: 0, fromGrid: false };
  }
  const idx = Math.max(0, parseInt(params.get('idx') || '0', 10) || 0);
  const fromGrid = params.get('from') === 'grid';
  return {
    open: true,
    mode: albumParam === 'carousel' ? ('carousel' as const) : ('grid' as const),
    index: idx,
    fromGrid,
  };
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

  const [initialAlbum] = useState(() => readAlbumStateFromHash());
  const [albumOpen, setAlbumOpen] = useState(initialAlbum.open);
  const [albumInitialMode, setAlbumInitialMode] = useState<'grid' | 'carousel'>(initialAlbum.mode);
  const [albumInitialIndex, setAlbumInitialIndex] = useState(initialAlbum.index);
  const [albumFromGrid, setAlbumFromGrid] = useState(initialAlbum.fromGrid);
  const [copied, setCopied] = useState(false);

  const syncAlbumHash = useCallback(
    (open: boolean, mode: 'grid' | 'carousel', idx: number, fromGrid: boolean) => {
      const base = window.location.pathname + window.location.search;
      const params = new URLSearchParams();
      params.set('u', profileAuthor);
      if (open) {
        params.set('album', mode);
        if (mode === 'carousel') {
          if (idx > 0) params.set('idx', String(idx));
          if (fromGrid) params.set('from', 'grid');
        }
      }
      const nextUrl = `${base}#${params.toString()}`;
      if (window.location.pathname + window.location.search + window.location.hash !== nextUrl) {
        window.history.replaceState(window.history.state, '', nextUrl);
      }
    },
    [profileAuthor]
  );

  useEffect(() => {
    const hashState = readAlbumStateFromHash();
    setAlbumOpen(hashState.open);
    setAlbumInitialMode(hashState.mode);
    setAlbumInitialIndex(hashState.index);
    setAlbumFromGrid(hashState.fromGrid);
  }, [profileAuthor]);

  const handleOpenGrid = () => {
    setAlbumInitialMode('grid');
    setAlbumInitialIndex(0);
    setAlbumFromGrid(false);
    setAlbumOpen(true);
    syncAlbumHash(true, 'grid', 0, false);
  };

  const handleOpenAvatar = () => {
    if (!avatarUrl || photos.length === 0) return;
    const foundIdx = photos.findIndex((p) => p.url === avatarUrl);
    const targetIdx = foundIdx !== -1 ? foundIdx : 0;
    setAlbumInitialMode('carousel');
    setAlbumInitialIndex(targetIdx);
    setAlbumFromGrid(false);
    setAlbumOpen(true);
    syncAlbumHash(true, 'carousel', targetIdx, false);
  };

  const handleCloseAlbum = () => {
    setAlbumOpen(false);
    syncAlbumHash(false, 'grid', 0, false);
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
            onClick={handleOpenGrid}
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
          initialMode={albumInitialMode}
          initialIndex={albumInitialIndex}
          openedFromGrid={albumFromGrid}
          loading={loading}
          uploadingPct={uploadingPct}
          deletingId={deletingId}
          savingOrder={savingOrder}
          settingAvatar={settingAvatar}
          onSetAvatar={setAsAvatar}
          onUpload={uploadPhotos}
          onDelete={deletePhoto}
          onSaveOrder={savePhotosOrder}
          onStateChange={(mode, idx, fromGrid) => syncAlbumHash(true, mode, idx, fromGrid)}
          onClose={handleCloseAlbum}
        />
      )}
    </div>
  );
}
