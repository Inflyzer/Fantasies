import React, { useEffect, useRef } from 'react';
import { type UserPhoto } from './ProfileHook';
import { IconTrash } from './Icons';

interface Props {
  draftPhotos: UserPhoto[];
  avatarUrl: string | null;
  focusPhotoId?: string | null;
  deletingId: string | null;
  settingAvatar: boolean;
  onDraftChange: (next: UserPhoto[]) => void;
  onSetAvatar: (photo: UserPhoto) => void;
  onDeletePhoto: (photo: UserPhoto) => void;
}

export default function Sortlist({
  draftPhotos,
  avatarUrl,
  focusPhotoId,
  deletingId,
  settingAvatar,
  onDraftChange,
  onSetAvatar,
  onDeletePhoto,
}: Props) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const scrolledOnceRef = useRef(false);

  useEffect(() => {
    if (scrolledOnceRef.current || !focusPhotoId || !scrollRef.current) return;
    const target = scrollRef.current.querySelector(
      `[data-sort-photo-id="${focusPhotoId}"]`
    ) as HTMLElement | null;
    if (target) {
      scrolledOnceRef.current = true;
      target.scrollIntoView({ block: 'center' });
    }
  }, [focusPhotoId, draftPhotos.length]);

  const moveDraft = (fromIdx: number, toIdx: number) => {
    if (toIdx < 0 || toIdx >= draftPhotos.length || fromIdx === toIdx) return;
    const next = [...draftPhotos];
    const [item] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, item);
    onDraftChange(next);
  };

  return (
    <div ref={scrollRef} className="album-grid-scroll">
      <div className="photo-sort-list">
        {draftPhotos.map((photo, idx) => {
          const isAvatar = avatarUrl === photo.url;
          return (
            <div
              key={photo.id}
              data-sort-photo-id={photo.id}
              className="photo-sort-row"
            >
              <span className={`photo-sort-badge ${isAvatar ? 'is-avatar' : ''}`}>
                {idx + 1}
              </span>

              <div
                className={`photo-sort-thumb-wrap clickable ${isAvatar ? 'is-avatar' : ''}`}
                onClick={() => {
                  if (!settingAvatar) onSetAvatar(photo);
                }}
              >
                <img src={photo.url} alt="" className="photo-sort-thumb" />
              </div>

              <div className="photo-sort-quad">
                <button
                  type="button"
                  className="photo-sort-arrow-btn"
                  disabled={idx === 0}
                  onClick={() => moveDraft(idx, 0)}
                  aria-label="Сделать первой"
                  title="Сделать первой"
                >
                  ⤒
                </button>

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
                  className="photo-sort-arrow-btn album-del-btn"
                  disabled={deletingId === photo.id}
                  onClick={() => onDeletePhoto(photo)}
                  aria-label="Удалить"
                  title="Удалить"
                >
                  <IconTrash />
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
          );
        })}
      </div>
    </div>
  );
}
