import React, { useState } from 'react';
import { type UserPhoto } from './ProfileHook';
import { shareLink } from './Link';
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
  settingAvatar: boolean;
  sortBtn: React.ReactNode;
  addBtn: React.ReactNode;
  onPrev: () => void;
  onNext: () => void;
  onGoFirst: () => void;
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
  settingAvatar,
  sortBtn,
  addBtn,
  onPrev,
  onNext,
  onGoFirst,
  onShowGrid,
  onSetAvatar,
  onDelete,
}: Props) {
  const [downloading, setDownloading] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleDownload = async () => {
    if (!activePhoto || downloading) return;
    setDownloading(true);
    await downloadPhotoFile(activePhoto.url);
    setDownloading(false);
  };

  const handleShare = () => {
    if (!activePhoto) return;
    const base = window.location.origin + window.location.pathname;
    const params = new URLSearchParams();
    params.set('u', profileAuthor);
    params.set('album', 'carousel');
    if (currentIndex > 0) params.set('idx', String(currentIndex));
    const url = `${base}#${params.toString()}`;

    shareLink(url, `Фото пользователя ${profileAuthor}`, () => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  return (
    <div className="album-carousel-dock">
      {photosCount > 1 && (
        <button
          type="button"
          className="album-side-nav"
          onClick={onPrev}
          aria-label="Предыдущее"
        >
          <IconPrev />
        </button>
      )}

      <div className="album-dock-center">
        {isOwner && (
          <div className="album-bar-row">
            {sortBtn}

            {activePhoto && (
              <button
                type="button"
                className={`btn-ghost album-bar-btn ${isActiveAvatar ? 'album-avatar-active' : ''}`}
                disabled={settingAvatar}
                onClick={() => onSetAvatar(activePhoto)}
                aria-label="Сделать аватаром"
              >
                <IconAvatar />
              </button>
            )}

            {addBtn}

            {activePhoto && (
              <button
                type="button"
                className="btn-ghost album-bar-btn album-del-btn"
                disabled={deletingId === activePhoto.id}
                onClick={() => onDelete(activePhoto)}
                aria-label="Удалить"
              >
                <IconTrash />
              </button>
            )}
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

          {photosCount > 0 && (
            <button
              type="button"
              className="btn-ghost album-bar-btn"
              onClick={onShowGrid}
              aria-label="Плитка"
            >
              <IconGrid />
            </button>
          )}

          {activePhoto && (
            <button
              type="button"
              className="btn-ghost album-bar-btn"
              disabled={downloading}
              onClick={handleDownload}
              aria-label="Скачать"
            >
              <IconDownload />
            </button>
          )}

          {activePhoto && (
            <button
              type="button"
              className={`btn-ghost album-bar-btn ${copied ? 'album-copied-active' : ''}`}
              onClick={handleShare}
              aria-label="Поделиться"
            >
              {copied ? <IconCheck /> : <IconShare />}
            </button>
          )}
        </div>
      </div>

      {photosCount > 1 && (
        <button
          type="button"
          className="album-side-nav"
          onClick={onNext}
          aria-label="Следующее"
        >
          <IconNext />
        </button>
      )}
    </div>
  );
}
