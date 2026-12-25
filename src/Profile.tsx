import React from 'react';
import { type ProfileThemeId, type RouteView } from './Types';
import { buildProfileShareUrl } from './Routes';
import { useShareCopy } from './Share';
import { useProfilePhotos } from './Albumhook';
import Album from './Album';
import Stage from './Stage';

interface Props {
  profileAuthor: string;
  currentAuthor: string;
  albumMode: 'grid' | 'carousel' | null;
  albumIndex: number;
  albumFromGrid: boolean;
  myCount: number;
  totalUnread: number;
  directUnread: number;
  profileTheme: ProfileThemeId;
  onSelectTheme: (theme: ProfileThemeId) => void;
  onGoTo: (nextView: RouteView) => void;
  onOpenDirectWith: (peerAuthor: string) => void;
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
  directUnread,
  profileTheme,
  onSelectTheme,
  onGoTo,
  onOpenDirectWith,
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

  const { isCopied, triggerShare } = useShareCopy();

  const handleShare = () => {
    triggerShare(buildProfileShareUrl(profileAuthor), `Страница пользователя ${profileAuthor}`);
  };

  return (
    <div className="feed-container">
      <div className="profile-banner">
        <button
          type="button"
          className={`btn-ghost profile-top-share ${isCopied() ? 'copied' : ''}`}
          onClick={handleShare}
          aria-label="Поделиться страницей"
        >
          {isCopied() ? (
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
          <Stage
            isOwner={isOwner}
            profileAuthor={profileAuthor}
            photos={photos}
            avatarUrl={avatarUrl}
            loading={loading}
            uploadingPct={uploadingPct}
            profileTheme={profileTheme}
            onSelectTheme={onSelectTheme}
            onUpload={uploadPhotos}
            onAlbumChange={onAlbumChange}
            onOpenDirect={() => onOpenDirectWith(profileAuthor)}
          />

          <div className="profile-banner-info">
            <div className="profile-banner-name">{profileAuthor}</div>
          </div>
        </div>

        {isOwner ? (
          <div className="profile-owner-menu">
            <button type="button" className="btn-ghost profile-menu-btn" onClick={() => onGoTo('manage')}>
              Мои публикации ({myCount})
            </button>
            <button type="button" className="btn-ghost profile-menu-btn" onClick={() => onGoTo('bookmarks')}>
              Мои закладки
            </button>
            <button type="button" className="btn-ghost profile-menu-btn profile-menu-chats" onClick={() => onGoTo('direct')}>
              <span>Личные сообщения</span>
              {directUnread > 0 && <span className="unread-pill">+{directUnread}</span>}
            </button>
            <button type="button" className="btn-ghost profile-menu-btn profile-menu-chats" onClick={() => onGoTo('chats')}>
              <span>Мои чаты</span>
              {totalUnread > 0 && <span className="unread-pill">+{totalUnread}</span>}
            </button>

            <div className="profile-menu-divider" />

            <button type="button" className="btn-ghost profile-menu-btn" onClick={onSignOut}>
              Выйти из аккаунта
            </button>
            <button type="button" className="btn-ghost profile-menu-btn profile-menu-danger" onClick={onDeleteAccount}>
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
