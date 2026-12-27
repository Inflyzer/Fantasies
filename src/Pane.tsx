import React, { useEffect, useRef, useState } from 'react';
import { type UserPhoto } from './Types';
import { buildAlbumShareUrl } from './Routes';
import { useShareCopy } from './Share';
import { copyPhotoToClipboard, downloadPhotoFile } from './Zip';
import { useHistoryGuard } from './History';
import AvaCrop, { parseCropFromAvatarUrl, type AvatarCropMeta } from './Avacrop';
import TopBar from './Topbar';
import Deck from './Deck';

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
  const [cropOpen, setCropOpen] = useState(false);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  useHistoryGuard(cropOpen, '__avaCropCarousel', () => {
    if (props.settingAvatar) return false;
    setCropOpen(false);
    return true;
  });

  if (!props.activePhoto) return null;
  const activePhoto = props.activePhoto;

  const closeCrop = () => {
    if (props.settingAvatar) return;
    if (window.history.state?.__avaCropCarousel) {
      window.history.back();
      return;
    }
    setCropOpen(false);
  };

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
          onSetAvatar={() => {
            if (props.isActiveAvatar) {
              props.onSetAvatar(activePhoto, false);
            } else {
              setCropOpen(true);
            }
          }}
          onEditAvatarArea={() => {
            if (props.isActiveAvatar) {
              setCropOpen(true);
            }
          }}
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

        {cropOpen && (
          <AvaCrop
            photo={activePhoto}
            initialCrop={parseCropFromAvatarUrl(props.avatarUrl, activePhoto.id)}
            saving={props.settingAvatar}
            onCancel={closeCrop}
            onConfirm={async (croppedFile, cropMeta) => {
              await props.onSetAvatar(activePhoto, true, croppedFile, cropMeta);
              if (window.history.state?.__avaCropCarousel) {
                window.history.back();
              } else {
                setCropOpen(false);
              }
            }}
          />
        )}
      </div>
    </div>
  );
}
