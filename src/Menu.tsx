import React, { useState } from 'react';
import { type UserPhoto } from './ProfileHook';
import { shareLink } from './Link';
import { downloadPhotoFile } from './AlbumBar';
import { IconAvatar, IconCheck, IconDownload, IconShare, IconTrash } from './Icons';

interface Props {
  photo: UserPhoto;
  index: number;
  isOwner: boolean;
  isAvatar: boolean;
  profileAuthor: string;
  settingAvatar: boolean;
  deletingId: string | null;
  onClose: () => void;
  onSetAvatar: (photo: UserPhoto) => void;
  onDelete: (photo: UserPhoto) => void;
}

export default function Menu({
  photo,
  index,
  isOwner,
  isAvatar,
  profileAuthor,
  settingAvatar,
  deletingId,
  onClose,
  onSetAvatar,
  onDelete,
}: Props) {
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const handleShare = () => {
    const base = window.location.origin + window.location.pathname;
    const params = new URLSearchParams();
    params.set('u', profileAuthor);
    params.set('album', 'carousel');
    if (index > 0) params.set('idx', String(index));
    const url = `${base}#${params.toString()}`;

    shareLink(url, `Фото пользователя ${profileAuthor}`, () => {
      setCopied(true);
      setTimeout(() => {
        setCopied(false);
        onClose();
      }, 900);
    });
  };

  const handleDownload = async () => {
    if (downloading) return;
    setDownloading(true);
    await downloadPhotoFile(photo.url);
    setDownloading(false);
    onClose();
  };

  return (
    <div className="tile-menu-backdrop" onClick={onClose}>
      <div className="tile-menu-box" onClick={(e) => e.stopPropagation()}>
        {isOwner && (
          <button
            type="button"
            className="btn-ghost tile-menu-btn"
            disabled={settingAvatar}
            onClick={() => {
              onClose();
              onSetAvatar(photo);
            }}
          >
            <IconAvatar />
            <span>{isAvatar ? 'Убрать с аватара' : 'Сделать аватаркой'}</span>
          </button>
        )}

        <button type="button" className="btn-ghost tile-menu-btn" onClick={handleShare}>
          {copied ? <IconCheck /> : <IconShare />}
          <span>{copied ? 'Ссылка скопирована' : 'Поделиться'}</span>
        </button>

        <button
          type="button"
          className="btn-ghost tile-menu-btn"
          disabled={downloading}
          onClick={handleDownload}
        >
          <IconDownload />
          <span>{downloading ? 'Скачиваем...' : 'Скачать'}</span>
        </button>

        {isOwner && (
          <button
            type="button"
            className="btn-ghost tile-menu-btn album-del-btn"
            disabled={deletingId === photo.id}
            onClick={() => {
              onClose();
              onDelete(photo);
            }}
          >
            <IconTrash />
            <span>Удалить</span>
          </button>
        )}
      </div>
    </div>
  );
}
