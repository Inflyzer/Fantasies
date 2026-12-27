import React, { useEffect, useRef, useState } from 'react';
import { type UserPhoto } from './Types';
import { buildAlbumShareUrl } from './Routes';
import { useShareCopy } from './Share';
import { useHistoryGuard } from './History';
import { copyPhotoToClipboard, downloadPhotoFile } from './Zip';
import { parseCropFromAvatarUrl, type AvatarCropMeta } from './Avacrop';
import TopBar from './Topbar';
import Deck from './Deck';
import AvaCrop from './Avacrop';

interface Props {
  isOwner: boolean;
  profileAuthor: string;
  photos: UserPhoto[];
  avatarUrl: string | null;
  currentIndex: number;
  displayedCount: number;
  activePhoto: UserPhoto | null;
  isActiveAvatar: boolean;
  deletingId: string | null;
  deletingAll: boolean;
  savingOrder: boolean;
  settingAvatar: boolean;
  slideAnim: 'none' | 'next' | 'prev';
  onPrev: () => void;
  onNext: () => void;
  onGoFirst: () => void;
  onMakeFirst: () => void;
  onShowGrid: () => void;
  onSetAvatar: (
    photo: UserPhoto,
    silent?: boolean,
    croppedFile?: File,
    cropMeta?: AvatarCropMeta
  ) => Promise<void> | void;
  onDelete: (photo: UserPhoto) => void;
}

export default function Pane(props: Props) {
  const { isCopied, triggerShare } = useShareCopy();
  const [downloadingSingle, setDownloadingSingle] = useState(false);
  const [copyingImage, setCopyingImage] = useState(false);
  const [imageCopied, setImageCopied] = useState(false);
  const [cropState, setCropState] = useState<{
    photo: UserPhoto;
    initialCrop: AvatarCropMeta | null;
  } | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  useHistoryGuard(Boolean(cropState), '__avaCropModal', () => {
    if (props.settingAvatar) return false;
    setCropState(null);
    return true;
  });

  const closeCropModal = () => {
    if (props.settingAvatar) return;
    if (window.history.state?.__avaCropModal) {
      window.history.back();
      return;
    }
    setCropState(null);
  };

  if (!props.activePhoto) return null;
  const activePhoto = props.activePhoto;

  const handleDownloadSingle = async () => {
    if (downloadingSingle) return;
    setDownloadingSingle(true);
    await downloadPhotoFile(activePhoto.url);
    setDownloadingSingle(false);
  };

  const handleCopyPhoto = async () => {
    if (copyingImage) return;
    setCopyingImage(true);
    const ok = await copyPhotoToClipboard(activePhoto.url);
    setCopyingImage(false);
    if (ok) {
      setImageCopied(true);
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => setImageCopied(false), 2000);
    } else {
      alert('Браузер не разрешил скопировать картинку в буфер обмена');
    }
  };

  const handleSetAvatarAction = () => {
    if (!props.isActiveAvatar) {
      setCropState({ photo: activePhoto, initialCrop: null });
      return;
    }
    props.onSetAvatar(activePhoto, false);
  };

  const handleEditAvatarAreaAction = () => {
    const savedCrop = parseCropFromAvatarUrl(props.avatarUrl, activePhoto.id);
    setCropState({ photo: activePhoto, initialCrop: savedCrop });
  };

  return (
    <div className="album-carousel-layer">
      <div className="album-inner is-carousel-view">
        <TopBar
          isOwner={props.isOwner}
          loading={false}
          photosCount={props.photos.length}
          displayedCount={props.displayedCount}
          viewMode="carousel"
          currentIndex={props.currentIndex}
          savingOrder={
            props.savingOrder ||
            props.deletingAll ||
            props.settingAvatar ||
            props.deletingId === activePhoto.id
          }
          isActiveAvatar={props.isActiveAvatar}
          albumCopied={isCopied()}
          downloadingSingle={downloadingSingle}
          copyingImage={copyingImage}
          imageCopied={imageCopied}
          onBack={() => window.history.back()}
          onCounterClick={props.onShowGrid}
          onMakeFirst={props.onMakeFirst}
          onSetAvatar={handleSetAvatarAction}
          onEditAvatarArea={handleEditAvatarAreaAction}
          onGoFirst={props.onGoFirst}
          onDownloadSingle={handleDownloadSingle}
          onSharePhoto={() =>
            triggerShare(
              buildAlbumShareUrl(props.profileAuthor, 'carousel', props.currentIndex),
              `Фото пользователя ${props.profileAuthor}`
            )
          }
          onCopyPhoto={handleCopyPhoto}
          onDeleteCurrent={() => props.onDelete(activePhoto)}
        />

        <Deck
          photos={props.photos}
          currentIndex={props.currentIndex}
          slideAnim={props.slideAnim}
          onPrev={props.onPrev}
          onNext={props.onNext}
        />
      </div>

      {cropState && (
        <AvaCrop
          photo={cropState.photo}
          initialCrop={cropState.initialCrop}
          saving={props.settingAvatar}
          onCancel={closeCropModal}
          onConfirm={async (file, cropMeta) => {
            await props.onSetAvatar(cropState.photo, true, file, cropMeta);
            closeCropModal();
          }}
        />
      )}
    </div>
  );
}
