import React, { useState } from 'react';
import { type UserPhoto } from './ProfileHook';
import { type SortMode } from './Sort';
import { buildAlbumShareUrl, useShareCopy } from './Link';
import { copyPhotoToClipboard, downloadPhotoFile } from './Zip';
import Top from './Top';
import Deck from './Deck';

interface Props {
  isOwner: boolean;
  profileAuthor: string;
  photos: UserPhoto[];
  currentIndex: number;
  displayedCount: number;
  activePhoto: UserPhoto | null;
  isActiveAvatar: boolean;
  sortMode: SortMode;
  reordering: boolean;
  uploadingPct: number | null;
  deletingId: string | null;
  deletingAll: boolean;
  savingOrder: boolean;
  settingAvatar: boolean;
  slideAnim: 'none' | 'next' | 'prev';
  onStartEdit: () => void;
  onCancelEdit: () => void;
  onToggleSortView: () => void;
  onPrev: () => void;
  onNext: () => void;
  onGoFirst: () => void;
  onMakeFirst: () => void;
  onShowGrid: () => void;
  onSetAvatar: (photo: UserPhoto) => void;
  onUploadFiles: (files: File[]) => void;
  onDelete: (photo: UserPhoto) => void;
}

export default function Pane(props: Props) {
  const { isCopied, triggerShare } = useShareCopy();
  const [downloadingSingle, setDownloadingSingle] = useState(false);
  const [copyingImage, setCopyingImage] = useState(false);
  const [imageCopied, setImageCopied] = useState(false);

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
      window.setTimeout(() => setImageCopied(false), 2000);
    } else {
      alert('Браузер не разрешил скопировать картинку в буфер обмена');
    }
  };

  return (
    <div className="album-carousel-layer">
      <div className="album-inner">
        <Top
          isOwner={props.isOwner}
          loading={false}
          photosCount={props.photos.length}
          displayedCount={props.displayedCount}
          viewMode="carousel"
          currentIndex={props.currentIndex}
          sortMode={props.sortMode}
          reordering={props.reordering}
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
          onStartEdit={props.onStartEdit}
          onCancelEdit={props.onCancelEdit}
          onToggleSortView={props.onToggleSortView}
          onBack={() => window.history.back()}
          onMakeFirst={props.onMakeFirst}
          onSetAvatar={() => props.onSetAvatar(activePhoto)}
          onGoFirst={props.onGoFirst}
          onShowGrid={props.onShowGrid}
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
    </div>
  );
}
