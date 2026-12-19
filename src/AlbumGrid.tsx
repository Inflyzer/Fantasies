import React, { useState } from 'react';
import { type UserPhoto } from './ProfileHook';
import { moveBlockInFloors } from './Move';
import { downloadPhotoFile } from './AlbumBar';
import { shareLink } from './Link';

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
  onDraftChange: React.Dispatch<React.SetStateAction<UserPhoto[]>>;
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

  const movePhoto = (idx: number, dir: -1 | 1) => {
    onDraftChange((prev) => {
      const asFloor = [prev.map((p) => ({ text: p.id, locked: true }))];
      const { nextFloors } = moveBlockInFloors(asFloor, 0, idx, dir);
      const orderIds = nextFloors[0].map((b) => b.text);
      return orderIds.map((id) => prev.find((p) => p.id === id)!);
    });
  };

  const handleSharePhoto = (photo: UserPhoto, idx: number) => {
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

  if (reordering) {
    return (
      <div className="album-grid-scroll">
        <div className="photo-sort-list">
          {draftPhotos.map((photo, idx) => (
            <div key={photo.id} className="photo-sort-row">
              <div className="photo-sort-thumb-wrap">
                <img src={photo.url} alt="" className="photo-sort-thumb" />
                <span className="photo-sort-badge">{idx + 1}</span>
              </div>

              <div className="photo-sort-arrows">
                <button
                  type="button"
                  className="photo-sort-arrow-btn"
                  disabled={idx === 0}
                  onClick={() => movePhoto(idx, -1)}
                  aria-label="Поднять выше"
                >
                  ↑
                </button>
                <button
                  type="button"
                  className="photo-sort-arrow-btn"
                  disabled={idx === draftPhotos.length - 1}
                  onClick={() => movePhoto(idx, 1)}
                  aria-label="Опустить ниже"
                >
                  ↓
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="album-grid-scroll">
      <div className="photo-grid">
        {photos.map((photo, idx) => {
          const isCurrentAvatar = avatarUrl === photo.url;
          const isCopied = copiedId === photo.id;

          return (
            <div
              key={photo.id}
              className={`photo-grid-item ${isCurrentAvatar ? 'is-avatar' : ''}`}
              onClick={() => onSelectPhoto(idx)}
            >
              <img src={photo.url} alt="" loading="lazy" />

              {toolsActive && (
                <>
                  {isOwner && (
                    <button
                      type="button"
                      className={`photo-tile-btn pos-tl ${isCurrentAvatar ? 'avatar-active' : ''}`}
                      disabled={settingAvatar}
                      onClick={(e) => {
                        e.stopPropagation();
                        onSetAvatar(photo);
                      }}
                      aria-label="Сделать аватаром"
                    >
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
                        <circle cx="12" cy="8" r="4" />
                        <path d="M5 20a7 7 0 0 1 14 0" />
                      </svg>
                    </button>
                  )}

                  {isOwner && (
                    <button
                      type="button"
                      className="photo-tile-btn pos-tr del"
                      disabled={deletingId === photo.id}
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeletePhoto(photo);
                      }}
                      aria-label="Удалить фото"
                    >
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="3 6 5 6 21 6" />
                        <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                        <path d="M10 11v6M14 11v6" />
                      </svg>
                    </button>
                  )}

                  <button
                    type="button"
                    className="photo-tile-btn pos-bl"
                    onClick={(e) => {
                      e.stopPropagation();
                      downloadPhotoFile(photo.url);
                    }}
                    aria-label="Скачать фото"
                  >
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                      <polyline points="7 10 12 15 17 10" />
                      <line x1="12" y1="15" x2="12" y2="3" />
                    </svg>
                  </button>

                  <button
                    type="button"
                    className={`photo-tile-btn pos-br ${isCopied ? 'copied' : ''}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleSharePhoto(photo, idx);
                    }}
                    aria-label="Поделиться фото"
                  >
                    {isCopied ? (
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                    ) : (
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                        <line x1="7" y1="17" x2="17" y2="7" />
                        <polyline points="7 7 17 7 17 17" />
                      </svg>
                    )}
                  </button>
                </>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
