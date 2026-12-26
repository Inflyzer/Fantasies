import React, { useRef, useState } from 'react';
import { type UserPhoto } from './Types';
import { buildAlbumShareUrl } from './Routes';
import { useShareCopy } from './Share';
import { downloadPhotosZip } from './Zip';
import TopBar from './Topbar';
import Grid from './Grid';

interface Props {
  isOwner: boolean;
  profileAuthor: string;
  photos: UserPhoto[];
  avatarUrl: string | null;
  loading: boolean;
  currentIndex: number;
  displayedCount: number;
  uploadingPct: number | null;
  deletingId: string | null;
  deletingAll: boolean;
  savingOrder: boolean;
  showQuickActions: boolean;
  onToggleQuickActions: () => void;
  onSelectPhoto: (idx: number) => void;
  onSetAvatar: (photo: UserPhoto) => void;
  onMakeFirst: (idx: number) => void;
  onDelete: (photo: UserPhoto) => void;
  onQuickSaveOrder: (ordered: UserPhoto[]) => Promise<boolean>;
  onUploadFiles: (files: File[]) => void;
  onDeleteAll: () => void;
}

export default function Gallery(props: Props) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { copiedKey, triggerShare } = useShareCopy();
  const [zipPct, setZipPct] = useState<number | null>(null);
  const [isDraggingTile, setIsDraggingTile] = useState(false);

  const handleFilesPick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = Array.from(e.target.files || []);
    e.target.value = '';
    props.onUploadFiles(raw);
  };

  const handleShareAlbum = () => {
    triggerShare(
      buildAlbumShareUrl(props.profileAuthor, 'grid'),
      `Альбом пользователя ${props.profileAuthor}`,
      'album'
    );
  };

  const handleDownloadZip = async () => {
    if (zipPct !== null || props.photos.length === 0) return;
    if (!confirm(`Скачать все фото (${props.photos.length} шт.) в архив?`)) return;

    setZipPct(0);
    await downloadPhotosZip(
      props.photos.map((p) => p.url),
      `${props.profileAuthor}_photos.zip`,
      (pct) => setZipPct(pct)
    );
    setZipPct(null);
  };

  const totalCount = props.photos.length;

  return (
    <div className="album-inner">
      <TopBar
        isOwner={props.isOwner}
        loading={props.loading}
        photosCount={totalCount}
        displayedCount={totalCount}
        viewMode="grid"
        currentIndex={props.currentIndex}
        savingOrder={props.savingOrder || props.deletingAll}
        isDraggingTile={isDraggingTile}
        uploadingPct={props.uploadingPct}
        zipPct={zipPct}
        deletingAll={props.deletingAll}
        albumCopied={copiedKey === 'album'}
        onBack={() => window.history.back()}
        onCounterClick={props.onToggleQuickActions}
        onAddPhotos={() => fileInputRef.current?.click()}
        onDownloadZip={handleDownloadZip}
        onShareAlbum={handleShareAlbum}
        onDeleteAll={props.onDeleteAll}
      />

      {props.loading ? (
        <div className="album-empty-box">
          <p className="empty-text">Загружаем...</p>
        </div>
      ) : totalCount === 0 ? (
        <div className="album-empty-box">
          <p className="empty-text">
            {props.isOwner ? 'Нажми на меню сверху, чтобы добавить фото' : 'Фотографий пока нет'}
          </p>
        </div>
      ) : (
        <Grid
          isOwner={props.isOwner}
          profileAuthor={props.profileAuthor}
          photos={props.photos}
          avatarUrl={props.avatarUrl}
          deletingId={props.deletingId}
          savingOrder={props.savingOrder}
          showQuickActions={props.showQuickActions && !isDraggingTile}
          onSelectPhoto={props.onSelectPhoto}
          onSetAvatar={props.onSetAvatar}
          onMakeFirst={props.onMakeFirst}
          onDelete={props.onDelete}
          onQuickSaveOrder={props.onQuickSaveOrder}
          onDragStateChange={(dragging) => setIsDraggingTile(dragging)}
        />
      )}

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        style={{ display: 'none' }}
        onChange={handleFilesPick}
      />
    </div>
  );
}
