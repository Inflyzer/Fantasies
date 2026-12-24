import React from 'react';
import { type UserPhoto } from './ProfileHook';
import { useAlbumFlow } from './Flow';
import Gallery from './Gallery';
import Pane from './Pane';
import './Trash.css';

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
  onSetAvatar: (photo: UserPhoto, silent?: boolean) => Promise<void> | void;
  onUpload: (files: File[], onSuccess?: () => void) => void;
  onDelete: (photo: UserPhoto, silent?: boolean) => Promise<void> | void;
  onSaveOrder: (ordered: UserPhoto[]) => Promise<boolean>;
  onStateChange: (mode: 'grid' | 'carousel' | null, idx: number, fromGrid: boolean) => void;
}

export default function Album(props: Props) {
  const flow = useAlbumFlow(props);

  const activePhoto = props.photos[props.currentIndex] || null;
  const isActiveAvatar = activePhoto ? props.avatarUrl === activePhoto.url : false;
  const displayedCount = props.photos.length;
  const isCarouselActive = props.viewMode === 'carousel' && Boolean(activePhoto);

  const handleUpload = (files: File[]) =>
    props.onUpload(files, () => {
      props.onStateChange(props.viewMode, 0, props.cameFromGrid);
    });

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
          deletingAll={flow.deletingAll}
          savingOrder={props.savingOrder}
          onSelectPhoto={(idx) => flow.openFromTile(idx)}
          onSetAvatar={(photo) => props.onSetAvatar(photo, false)}
          onDelete={(photo) => props.onDelete(photo, false)}
          onQuickSaveOrder={props.onSaveOrder}
          onUploadFiles={handleUpload}
          onDeleteAll={flow.deleteAll}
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
          deletingAll={flow.deletingAll}
          savingOrder={props.savingOrder}
          settingAvatar={props.settingAvatar}
          slideAnim={flow.slideAnim}
          onPrev={flow.goPrev}
          onNext={flow.goNext}
          onGoFirst={flow.goFirst}
          onMakeFirst={flow.makeFirst}
          onShowGrid={flow.closeToGrid}
          onSetAvatar={(photo) => props.onSetAvatar(photo, false)}
          onDelete={props.onDelete}
        />
      )}
    </div>
  );
}
