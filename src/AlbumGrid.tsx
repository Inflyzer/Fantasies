import React, { useState } from 'react';
import { type UserPhoto } from './ProfileHook';
import { shareLink } from './Link';
import { downloadPhotoFile } from './AlbumBar';

interface Props {
  isOwner: boolean;
  profileAuthor: string;
  photos: UserPhoto[];
  avatarUrl: string | null;
  toolsActive: boolean;
  reordering: boolean;
  draftPhotos: UserPhoto[];
  deletingId: string | null;
  settingAvatar: boolean;
  onSelectPhoto: (idx: number) => void;
  onSetAvatar: (photo: UserPhoto) => void;
  onDeletePhoto: (photo: UserPhoto) => void;
  onDraftChange: (next: UserPhoto[]) => void;
}

export default function AlbumGrid({
  isOwner,
  profileAuthor,
  photos,
  avatarUrl,
  toolsActive,
  reordering,
  draftPhotos,
  deletingId,
  settingAvatar,
  onSelectPhoto,
  onSetAvatar,
  onDeletePhoto,
  onDraftChange,
}: Props) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const moveDraft = (fromIdx: number, toIdx: number) => {
    if (toIdx < 0 || toIdx >= draftPhotos.length) return;
    const next = [...draftPhotos];
    const [item] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, item);
    onDraftChange(next);
  };

  const handleDownload = async (photo: UserPhoto) => {
    if (downloadingId) return;
    setDownloadingId(photo.id);
    await downloadPhotoFile(photo.url);
    setDownloadingId(null);
  };

  const handleShare = (photo: UserPhoto, idx: number) => {
    const base = window.location.origin + window.location.pathname;
    const params = new URLSearchParams();
    params.set('u', profileAuthor);
    params.set('album', 'carousel');
    if (idx > 0) params.set('idx', String(idx));
    const url = `${base}#${params.toString()}`;

    shareLink(url, `Фото пользователя ${profileAuthor}`, () => {
      setCopiedId(photo.id);
      setTimeout(() => setCopiedId((prev) => (prev === photo.id ? null : prev)), 2000);
    });
  };

  return (
    <div className="album-grid-scroll">
      {reordering ? (
        <div className="photo-sort-list">
          {draftPhotos.map((photo, idx) => (
            <div key={photo.id} className="photo-sort-row">
              <div className="photo-sort-thumb-wrap">
                <img src={photo.url} alt="" className="photo-sort-thumb" />
              </div>

              <span className="photo-sort-badge">{idx + 1}</span>

              <div className="photo-sort-arrows">
                <button
                  type="button"
                  className="photo-sort-arrow-btn"
                  disabled={idx === 0}
                  onClick={() => moveDraft(idx, idx - 1)}
                  aria-label="Выше"
                >
                  ↑
                </button>
                <button
                  type="button"
                  className="photo-sort-arrow-btn"
                  disabled={idx === draftPhotos.length - 1}
                  onClick={() => moveDraft(idx, idx + 1)}
                  aria-label="Ниже"
                >
                  ↓
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="photo-grid">
          {photos.map((photo, idx) => {
            const isAvatar = avatarUrl === photo.url;
            const isCopied = copiedId === photo.id;

            return (
              <div
                key={photo.id}
                className={`photo-grid-item ${isAvatar ? 'is-avatar' : ''}`}
                onClick={() => onSelectPhoto(idx)}
              >
                <img src={photo.url} alt="" loading="lazy" />

                {toolsActive && (
                  <>
                    <button
                      type="button"
                      className="photo-tile-btn pos-tl"
                      disabled={downloadingId === photo.id}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDownload(photo);
                      }}
                      aria-label="Скачать"
                    >
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                        <polyline points="7 10 12 15 17 10" />
                        <line x1="12" y1="15" x2="12" y2="3" />
                      </svg>
                    </button>

                    <button
                      type="button"
                      className={`photo-tile-btn pos-tr ${isCopied ? 'copied' : ''}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleShare(photo, idx);
                      }}
                      aria-label="Поделиться"
                    >
                      {isCopied ? (
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                          <polyline points="20 6 9 17 4 12" />
                        </svg>
                      ) : (
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                          <line x1="7" y1="17" x2="17" y2="7" />
                          <polyline points="7 7 17 7 17 17" />
                        </svg>
                      )}
                    </button>

                    {isOwner && (
                      <>
                        <button
                          type="button"
                          className={`photo-tile-btn pos-bl ${isAvatar ? 'avatar-active' : ''}`}
                          disabled={settingAvatar}
                          onClick={(e) => {
                            e.stopPropagation();
                            onSetAvatar(photo);
                          }}
                          aria-label="Сделать аватаром"
                        >
                          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                            <circle cx="12" cy="8" r="4" />
                            <path d="M5 20a7 7 0 0 1 14 0" />
                          </svg>
                        </button>

                        <button
                          type="button"
                          className="photo-tile-btn pos-br del"
                          disabled={deletingId === photo.id}
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeletePhoto(photo);
                          }}
                          aria-label="Удалить"
                        >
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                            <polyline points="3 6 5 6 21 6" />
                            <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                            <path d="M10 11v6M14 11v6" />
                          </svg>
                        </button>
                      </>
                    )}
                  </>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
