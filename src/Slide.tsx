import React, { useState } from 'react';
import { type UserPhoto } from './ProfileHook';
import { buildAlbumShareUrl, useShareCopy } from './Link';
import { downloadPhotoFile } from './AlbumBar';
import {
  IconAvatar,
  IconCheck,
  IconDownload,
  IconFirst,
  IconGrid,
  IconNext,
  IconPrev,
  IconShare,
  IconTop,
  IconTrash,
} from './Icons';

interface Props {
  isOwner: boolean;
  profileAuthor: string;
  currentIndex: number;
  photosCount: number;
  activePhoto: UserPhoto | null;
  isActiveAvatar: boolean;
  deletingId: string | null;
  savingOrder: boolean;
  settingAvatar: boolean;
  addBtn: React.ReactNode;
  onPrev: () => void;
  onNext: () => void;
  onGoFirst: () => void;
  onMakeFirst: () => void;
  onShowGrid: () => void;
  onSetAvatar: (photo: UserPhoto) => void;
  onDelete: (photo: UserPhoto) => void;
}

export default function Slide({
  isOwner,
  profileAuthor,
  currentIndex,
  photosCount,
  activePhoto,
  isActiveAvatar,
  deletingId,
  savingOrder,
  settingAvatar,
  addBtn,
  onPrev,
  onNext,
  onGoFirst,
  onMakeFirst,
  onShowGrid,
  onSetAvatar,
  onDelete,
}: Props) {
  const { isCopied, triggerShare } = useShareCopy();
  const [downloadingSingle, setDownloadingSingle] = useState(false);

  const handleDownloadSingle = async () => {
    if (!activePhoto || downloadingSingle) return;
    setDownloadingSingle(true);
    await downloadPhotoFile(activePhoto.url);
    setDownloadingSingle(false);
  };

  const handleShareSingle = () => {
    triggerShare(
      buildAlbumShareUrl(profileAuthor, 'carousel', currentIndex),
      `Фото пользователя ${profileAuthor}`
    );
  };

  return (
    <div className="album-carousel-dock">
      {photosCount > 1 && (
        <button type="button" className="album-side-nav" onClick={onPrev} aria-label="Предыдущее">
          <IconPrev />
        </button>
      )}

      <div className="album-dock-center">
        {isOwner && activePhoto && (
          <div className="album-bar-row">
            {photosCount > 1 && (
              <button
                type="button"
                className="btn-ghost album-bar-btn"
                disabled={savingOrder || currentIndex === 0}
                onClick={onMakeFirst}
                aria-label="Сделать первой"
              >
                <IconTop />
              </button>
            )}
            <button
              type="button"
              className={`btn-ghost album-bar-btn ${isActiveAvatar ? 'album-avatar-active' : ''}`}
              disabled={settingAvatar}
              onClick={() => onSetAvatar(activePhoto)}
              aria-label="Аватарка"
            >
              <IconAvatar />
            </button>
            {addBtn}
            <button
              type="button"
              className="btn-ghost album-bar-btn album-del-btn"
              disabled={deletingId === activePhoto.id}
              onClick={() => onDelete(activePhoto)}
              aria-label="Удалить"
            >
              <IconTrash />
            </button>
          </div>
        )}

        <div className="album-bar-row">
          {photosCount > 1 && (
            <button
              type="button"
              className="btn-ghost album-bar-btn"
              disabled={currentIndex === 0}
              onClick={onGoFirst}
              aria-label="К первому фото"
            >
              <IconFirst />
            </button>
          )}
          <button
            type="button"
            className="btn-ghost album-bar-btn"
            onClick={onShowGrid}
            aria-label="Все фото"
          >
            <IconGrid />
          </button>
          {activePhoto && (
            <button
              type="button"
              className="btn-ghost album-bar-btn"
              disabled={downloadingSingle}
              onClick={handleDownloadSingle}
              aria-label="Скачать фото"
            >
              <IconDownload />
            </button>
          )}
          <button
            type="button"
            className={`btn-ghost album-bar-btn ${isCopied() ? 'album-copied-active' : ''}`}
            onClick={handleShareSingle}
            aria-label="Поделиться фото"
          >
            {isCopied() ? <IconCheck /> : <IconShare />}
          </button>
        </div>
      </div>

      {photosCount > 1 && (
        <button type="button" className="album-side-nav" onClick={onNext} aria-label="Следующее">
          <IconNext />
        </button>
      )}
    </div>
  );
}
