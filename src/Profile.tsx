import React, { useCallback, useState } from 'react';
import { type ProfileThemeId, type RouteView } from './Types';
import { resolveUserNick } from './Nicks';
import { buildProfileShareUrl } from './Routes';
import { useShareCopy } from './Share';
import { useProfilePhotos } from './Albumhook';
import Profilehead from './Profilehead';
import Stage from './Stage';
import Profilemodals from './Profilemodals';
import Album from './Album';

interface Props {
  profileAuthor: string;
  currentAuthor: string;
  currentEmail: string;
  albumMode: 'grid' | 'carousel' | null;
  albumIndex: number;
  albumFromGrid: boolean;
  myCount: number;
  totalUnread: number;
  directUnread: number;
  profileTheme: ProfileThemeId;
  onSelectTheme: (theme: ProfileThemeId) => void;
  onSelectGuestTheme: (theme: ProfileThemeId) => void;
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
  currentEmail,
  albumMode,
  albumIndex,
  albumFromGrid,
  myCount,
  profileTheme,
  onSelectTheme,
  onSelectGuestTheme,
  onGoTo,
  onOpenDirectWith,
  onSignOut,
  onDeleteAccount,
  onAlbumChange,
  onAvatarUpdated,
  onGoFeed,
}: Props) {
  const [cityPickerOpen, setCityPickerOpen] = useState(false);
  const [genderPickerOpen, setGenderPickerOpen] = useState(false);
  const [ageModalOpen, setAgeModalOpen] = useState(false);
  const [bioModalOpen, setBioModalOpen] = useState(false);
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);

  const isOwnPage = profileAuthor.toLowerCase() === currentAuthor.toLowerCase();

  const handleOwnerThemeLoaded = useCallback(
    (loadedTheme: ProfileThemeId) => {
      if (!isOwnPage) {
        onSelectGuestTheme(loadedTheme);
      }
    },
    [isOwnPage, onSelectGuestTheme]
  );

  const {
    isOwner,
    photos,
    avatarUrl,
    login,
    city,
    gender,
    birthDate,
    lastSeenAt,
    bio,
    nick,
    savingLogin,
    savingCity,
    savingGender,
    savingBirthDate,
    savingBio,
    savingNick,
    updateLogin,
    updateCity,
    updateGender,
    updateBirthDate,
    updateBio,
    updateNick,
    updateOwnerTheme,
    loading,
    uploadingPct,
    deletingId,
    savingOrder,
    settingAvatar,
    setAsAvatar,
    uploadPhotos,
    deletePhoto,
    savePhotosOrder,
    commitDraftChanges,
  } = useProfilePhotos(profileAuthor, currentAuthor, onAvatarUpdated, handleOwnerThemeLoaded);

  const handleThemeSelect = (nextId: ProfileThemeId) => {
    if (!isOwner) return;
    onSelectTheme(nextId);
    updateOwnerTheme(nextId);
  };

  const currentDisplayNick = resolveUserNick(nick);
  const currentBioText = bio || '';
  const { isCopied, triggerShare } = useShareCopy();

  const handleShare = () => {
    triggerShare(buildProfileShareUrl(profileAuthor), `Страница пользователя ${currentDisplayNick}`);
  };

  const handleBack = () => {
    if (window.history.length > 1) {
      window.history.back();
    } else {
      onGoFeed();
    }
  };

  return (
    <div className="feed-container profile-page-wrap">
      <Profilehead
        displayNick={currentDisplayNick}
        isOwner={isOwner}
        myCount={myCount}
        profileTheme={profileTheme}
        savingNick={savingNick}
        copied={isCopied()}
        onBack={handleBack}
        onOpenGallery={() => onAlbumChange('grid', 0, false)}
        onSaveNick={updateNick}
        onSelectTheme={handleThemeSelect}
        onGoTo={onGoTo}
        onOpenSettings={() => setSettingsModalOpen(true)}
        onOpenDirect={() => onOpenDirectWith(profileAuthor)}
        onShare={handleShare}
        onSignOut={onSignOut}
      />

      <Stage
        profileAuthor={profileAuthor}
        photos={photos}
        avatarUrl={avatarUrl}
        city={city}
        gender={gender}
        birthDate={birthDate}
        lastSeenAt={lastSeenAt}
        bioText={currentBioText}
        isOwner={isOwner}
        loading={loading}
        onOpenCityPicker={() => isOwner && setCityPickerOpen(true)}
        onOpenGenderPicker={() => isOwner && setGenderPickerOpen(true)}
        onOpenAgePicker={() => isOwner && setAgeModalOpen(true)}
        onOpenBioEditor={() => isOwner && setBioModalOpen(true)}
        onAlbumChange={onAlbumChange}
      />

      {isOwner && (
        <Profilemodals
          currentEmail={currentEmail}
          login={login}
          city={city}
          gender={gender}
          birthDate={birthDate}
          currentBioText={currentBioText}
          savingLogin={savingLogin}
          savingCity={savingCity}
          savingGender={savingGender}
          savingBirthDate={savingBirthDate}
          savingBio={savingBio}
          settingsOpen={settingsModalOpen}
          bioOpen={bioModalOpen}
          cityOpen={cityPickerOpen}
          genderOpen={genderPickerOpen}
          ageOpen={ageModalOpen}
          onCloseSettings={() => setSettingsModalOpen(false)}
          onCloseBio={() => setBioModalOpen(false)}
          onCloseCity={() => setCityPickerOpen(false)}
          onCloseGender={() => setGenderPickerOpen(false)}
          onCloseAge={() => setAgeModalOpen(false)}
          onUpdateLogin={updateLogin}
          onUpdateCity={updateCity}
          onUpdateGender={updateGender}
          onUpdateBirthDate={updateBirthDate}
          onUpdateBio={updateBio}
          onDeleteAccount={onDeleteAccount}
        />
      )}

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
          onCommitDraft={commitDraftChanges}
          onStateChange={onAlbumChange}
        />
      )}
    </div>
  );
}
