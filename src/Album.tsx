import React, { useEffect, useState } from 'react';
import { type UserPhoto } from './Types';
import { moveArrayItem } from './Order';
import { isPhotoAvatarSource, type NormalizedCrop } from './Avacrop';
import Gallery from './Gallery';
import Pane from './Pane';

interface Props {
  isOwner: boolean;
  profileAuthor: string;
  photos: UserPhoto[];
  avatarUrl: string | null;
  viewMode: 'grid' | 'carousel';
  currentIndex: number;
  cameFromGrid: boolean;
  loading: boolean;
  uploadingPct: number | null;
  deletingId: string | null;
  savingOrder: boolean;
  settingAvatar: boolean;
  onSetAvatar: (
    photo: UserPhoto,
    silent?: boolean,
    croppedFile?: File,
    cropMeta?: NormalizedCrop
  ) => Promise<void> | void;
  onUpload: (files: File[], onSuccess?: () => void) => void;
  onDelete: (photo: UserPhoto, silent?: boolean) => Promise<void> | void;
  onSaveOrder: (ordered: UserPhoto[]) => Promise<boolean>;
  onCommitDraft: (nextPhotos: UserPhoto[], deletedPhotos: UserPhoto[]) => Promise<boolean>;
  onStateChange: (mode: 'grid' | 'carousel' | null, idx: number, fromGrid: boolean) => void;
}

export default function Album(props: Props) {
  const [deletingAll, setDeletingAll] = useState(false);
  const [slideAnim, setSlideAnim] = useState<'none' | 'next' | 'prev'>('none');
  const [quickActionsEnabled, setQuickActionsEnabled] = useState(false);
  const [focusPhotoId, setFocusPhotoId] = useState<string | null>(null);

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
  const isActiveAvatar = isPhotoAvatarSource(props.avatarUrl, activePhoto);
  const displayedCount = props.photos.length;
  const isCarouselActive = props.viewMode === 'carousel' && Boolean(activePhoto);

  useEffect(() => {
    if (isCarouselActive && activePhoto) {
      setFocusPhotoId(activePhoto.id);
    }
  }, [isCarouselActive, activePhoto]);

  const handleUpload = (files: File[]) =>
    props.onUpload(files, () => {
      setFocusPhotoId(null);
      props.onStateChange(props.viewMode, 0, props.cameFromGrid);
    });

  const handleMakeFirst = async () => {
    if (!props.isOwner || props.savingOrder || props.photos.length <= 1 || props.currentIndex === 0) return;
    if (!confirm('Сделать это фото первым?')) return;

    const next = moveArrayItem(props.photos, props.currentIndex, 0);
    const ok = await props.onSaveOrder(next);
    if (ok) {
      setSlideAnim('prev');
      props.onStateChange('carousel', 0, props.cameFromGrid);
    }
  };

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
          focusPhotoId={focusPhotoId}
          onFocusHandled={() => setFocusPhotoId(null)}
          displayedCount={displayedCount}
          uploadingPct={props.uploadingPct}
          deletingId={props.deletingId}
          deletingAll={deletingAll}
          savingOrder={props.savingOrder}
          settingAvatar={props.settingAvatar}
          quickActionsEnabled={quickActionsEnabled}
          onToggleQuickActions={() => setQuickActionsEnabled((prev) => !prev)}
          onSelectPhoto={(idx) => {
            setSlideAnim('none');
            props.onStateChange('carousel', idx, true);
          }}
          onSetAvatar={props.onSetAvatar}
          onDelete={props.onDelete}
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
          avatarUrl={props.avatarUrl}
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
          onShowGrid={() => {
            if (activePhoto) setFocusPhotoId(activePhoto.id);
            props.onStateChange('grid', props.currentIndex, false);
          }}
          onSetAvatar={(photo, silent = false, croppedFile, cropMeta) =>
            props.onSetAvatar(photo, silent, croppedFile, cropMeta)
          }
          onDelete={props.onDelete}
        />
      )}
    </div>
  );
}
