import React, { useEffect, useState } from 'react';
import { type AvatarCropData, type UserPhoto } from './Types';
import { moveArrayItem } from './Order';
import { isSamePhotoUrl } from './Albumhook';
import Gallery from './Gallery';
import Pane from './Pane';
import AvatarCrop from './Avatarcrop';

interface Props {
  isOwner: boolean;
  profileAuthor: string;
  photos: UserPhoto[];
  avatarUrl: string | null;
  avatarCrop: AvatarCropData | null;
  viewMode: 'grid' | 'carousel';
  currentIndex: number;
  cameFromGrid: boolean;
  loading: boolean;
  uploadingPct: number | null;
  deletingId: string | null;
  savingOrder: boolean;
  settingAvatar: boolean;
  onRemoveAvatar: (silent?: boolean) => Promise<boolean> | boolean | void;
  onSaveCroppedAvatar: (photo: UserPhoto, crop: AvatarCropData) => Promise<boolean>;
  onUpload: (files: File[], onSuccess?: () => void) => void;
  onDelete: (photo: UserPhoto, silent?: boolean) => Promise<boolean> | boolean | void;
  onSaveOrder: (ordered: UserPhoto[]) => Promise<boolean>;
  onCommitDraft: (nextPhotos: UserPhoto[], deletedPhotos: UserPhoto[]) => Promise<boolean>;
  onStateChange: (mode: 'grid' | 'carousel' | null, idx: number, fromGrid: boolean) => void;
}

export default function Album(props: Props) {
  const [deletingAll, setDeletingAll] = useState(false);
  const [slideAnim, setSlideAnim] = useState<'none' | 'next' | 'prev'>('none');
  const [quickActionsEnabled, setQuickActionsEnabled] = useState(false);
  const [cropPhoto, setCropPhoto] = useState<UserPhoto | null>(null);

  useEffect(() => {
    if (props.viewMode !== 'carousel') setSlideAnim('none');
  }, [props.viewMode]);

  useEffect(() => {
    if (props.loading) return;
    if (props.photos.length === 0 && props.currentIndex !== 0) {
      props.onStateChange(props.viewMode, 0, props.cameFromGrid);
    } else if (props.photos.length > 0 && props.currentIndex >= props.photos.length) {
      props.onStateChange(props.viewMode, props.photos.length - 1, props.cameFromGrid);
    }
  }, [props.loading, props.photos.length, props.currentIndex, props.viewMode, props.cameFromGrid, props.onStateChange]);

  const activePhoto = props.photos[props.currentIndex] || null;
  const isActiveAvatar = activePhoto ? isSamePhotoUrl(props.avatarUrl, activePhoto.url) : false;
  const displayedCount = props.photos.length;
  const isCarouselActive = props.viewMode === 'carousel' && Boolean(activePhoto);

  const handleUpload = (files: File[]) =>
    props.onUpload(files, () => {
      props.onStateChange(props.viewMode, 0, props.cameFromGrid);
    });

  const handleMakeFirstAt = async (idx: number) => {
    if (!props.isOwner || props.savingOrder || props.photos.length <= 1 || idx <= 0 || idx >= props.photos.length) return false;
    if (!confirm('Сделать это фото первым?')) return false;

    const next = moveArrayItem(props.photos, idx, 0);
    const ok = await props.onSaveOrder(next);
    if (ok && props.viewMode === 'carousel') {
      setSlideAnim('prev');
      props.onStateChange('carousel', 0, props.cameFromGrid);
    }
    return ok;
  };

  const handleMakeFirst = () => handleMakeFirstAt(props.currentIndex);

  const handleDeleteAll = async () => {
    if (deletingAll || props.photos.length === 0) return;
    if (!confirm('Удалить все фото?')) return;

    setDeletingAll(true);
    for (const item of [...props.photos]) {
      await props.onDelete(item, true);
    }
    setDeletingAll(false);
  };

  const goPrev = () => {
    if (props.photos.length <= 1) return;
    setSlideAnim('prev');
    props.onStateChange(
      'carousel',
      props.currentIndex === 0 ? props.photos.length - 1 : props.currentIndex - 1,
      props.cameFromGrid
    );
  };

  const goNext = () => {
    if (props.photos.length <= 1) return;
    setSlideAnim('next');
    props.onStateChange(
      'carousel',
      props.currentIndex === props.photos.length - 1 ? 0 : props.currentIndex + 1,
      props.cameFromGrid
    );
  };

  const goFirst = () => {
    setSlideAnim('prev');
    props.onStateChange('carousel', 0, props.cameFromGrid);
  };

  const closeCropModal = () => {
    if (window.history.state?.__avatarCrop) {
      window.history.back();
      return;
    }
    setCropPhoto(null);
  };

  const handleConfirmCrop = async (crop: AvatarCropData) => {
    if (!cropPhoto) return;
    const target = cropPhoto;
    closeCropModal();
    await props.onSaveCroppedAvatar(target, crop);
  };

  return (
    <div className="album-overlay">
      {!isCarouselActive && (
        <Gallery
          isOwner={props.isOwner}
          profileAuthor={props.profileAuthor}
          photos={props.photos}
          avatarUrl={props.avatarUrl}
          loading={props.loading}
          currentIndex={props.currentIndex}
          displayedCount={displayedCount}
          uploadingPct={props.uploadingPct}
          deletingId={props.deletingId}
          deletingAll={deletingAll}
          savingOrder={props.savingOrder}
          quickActionsEnabled={quickActionsEnabled}
          onToggleQuickActions={() => setQuickActionsEnabled((prev) => !prev)}
          onSelectPhoto={(idx) => {
            setSlideAnim('none');
            props.onStateChange('carousel', idx, true);
          }}
          onOpenAvatarCrop={(photo) => setCropPhoto(photo)}
          onRemoveAvatar={() => props.onRemoveAvatar(false)}
          onMakeFirstAt={handleMakeFirstAt}
          onDelete={(photo) => props.onDelete(photo, false)}
          onQuickSaveOrder={props.onSaveOrder}
          onCommitDraft={props.onCommitDraft}
          onUploadFiles={handleUpload}
          onDeleteAll={handleDeleteAll}
        />
      )}

      {isCarouselActive && (
        <Pane
          isOwner={props.isOwner}
          profileAuthor={props.profileAuthor}
          photos={props.photos}
          currentIndex={props.currentIndex}
          displayedCount={displayedCount}
          activePhoto={activePhoto}
          isActiveAvatar={isActiveAvatar}
          deletingId={props.deletingId}
          deletingAll={deletingAll}
          savingOrder={props.savingOrder}
          settingAvatar={props.settingAvatar}
          slideAnim={slideAnim}
          onPrev={goPrev}
          onNext={goNext}
          onGoFirst={goFirst}
          onMakeFirst={handleMakeFirst}
          onShowGrid={() => props.onStateChange('grid', 0, false)}
          onOpenAvatarCrop={(photo) => setCropPhoto(photo)}
          onRemoveAvatar={() => props.onRemoveAvatar(false)}
          onDelete={props.onDelete}
        />
      )}

      {cropPhoto && props.isOwner && (
        <AvatarCrop
          photo={cropPhoto}
          initialCrop={isSamePhotoUrl(props.avatarUrl, cropPhoto.url) ? props.avatarCrop : null}
          saving={props.settingAvatar}
          onCancel={closeCropModal}
          onConfirm={handleConfirmCrop}
        />
      )}
    </div>
  );
}
