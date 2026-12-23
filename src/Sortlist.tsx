import React, { useLayoutEffect, useRef } from 'react';
import { type UserPhoto } from './ProfileHook';
import { notifyFlightTargetMounted } from './Flight';
import { IconTrash } from './Icons';

interface Props {
  draftPhotos: UserPhoto[];
  avatarUrl: string | null;
  focusPhotoId?: string | null;
  onDraftChange: (next: UserPhoto[]) => void;
  onToggleAvatar: (photo: UserPhoto) => void;
  onMarkDelete: (photo: UserPhoto) => void;
}

export default function Sortlist({
  draftPhotos,
  avatarUrl,
  focusPhotoId,
  onDraftChange,
  onToggleAvatar,
  onMarkDelete,
}: Props) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const scrolledOnceRef = useRef(false);

  useLayoutEffect(() => {
    if (!scrollRef.current) return;

    if (!scrolledOnceRef.current && focusPhotoId) {
      const targetRow = scrollRef.current.querySelector(
        `[data-sort-photo-id="${focusPhotoId}"]`
      ) as HTMLElement | null;
      if (targetRow) {
        scrolledOnceRef.current = true;
        targetRow.scrollIntoView({ block: 'center', behavior: 'instant' as ScrollBehavior });
      }
    }

    const flightTargets = scrollRef.current.querySelectorAll('[data-flight-id]');
    flightTargets.forEach((el) => {
      const id = el.getAttribute('data-flight-id');
      if (id) notifyFlightTargetMounted(id, el as HTMLElement);
    });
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
                data-flight-id={photo.id}
                className={`photo-sort-thumb-wrap clickable ${isAvatar ? 'is-avatar' : ''}`}
                onClick={() => onToggleAvatar(photo)}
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
                  onClick={() => onMarkDelete(photo)}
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
