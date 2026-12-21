import React from 'react';
import { type UserPhoto } from './ProfileHook';

interface Props {
  draftPhotos: UserPhoto[];
  onDraftChange: (next: UserPhoto[]) => void;
}

export default function Sortlist({ draftPhotos, onDraftChange }: Props) {
  const moveDraft = (fromIdx: number, toIdx: number) => {
    if (toIdx < 0 || toIdx >= draftPhotos.length || fromIdx === toIdx) return;
    const next = [...draftPhotos];
    const [item] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, item);
    onDraftChange(next);
  };

  return (
    <div className="album-grid-scroll">
      <div className="photo-sort-list">
        {draftPhotos.map((photo, idx) => (
          <div key={photo.id} className="photo-sort-row">
            <span className="photo-sort-badge">{idx + 1}</span>

            <div className="photo-sort-thumb-wrap">
              <img src={photo.url} alt="" className="photo-sort-thumb" />
            </div>

            <div className="photo-sort-controls">
              <button
                type="button"
                className="photo-sort-arrow-btn photo-sort-first-btn"
                disabled={idx === 0}
                onClick={() => moveDraft(idx, 0)}
                aria-label="Сделать первой"
                title="Сделать первой"
              >
                ⤒
              </button>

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
          </div>
        ))}
      </div>
    </div>
  );
}
