import React from 'react';
import { type UserPhoto } from './ProfileHook';
import { moveBlockInFloors } from './Move';

interface Props {
  isOwner: boolean;
  photos: UserPhoto[];
  reordering: boolean;
  draftPhotos: UserPhoto[];
  deletingId: string | null;
  onSelectPhoto: (idx: number) => void;
  onDeletePhoto: (photo: UserPhoto) => void;
  onDraftChange: React.Dispatch<React.SetStateAction<UserPhoto[]>>;
}

export default function AlbumGrid({
  isOwner,
  photos,
  reordering,
  draftPhotos,
  deletingId,
  onSelectPhoto,
  onDeletePhoto,
  onDraftChange,
}: Props) {
  const movePhoto = (idx: number, dir: -1 | 1) => {
    onDraftChange((prev) => {
      const asFloor = [prev.map((p) => ({ text: p.id, locked: true }))];
      const { nextFloors } = moveBlockInFloors(asFloor, 0, idx, dir);
      const orderIds = nextFloors[0].map((b) => b.text);
      return orderIds.map((id) => prev.find((p) => p.id === id)!);
    });
  };

  if (reordering) {
    return (
      <div className="album-grid-scroll">
        <div className="photo-sort-list">
          {draftPhotos.map((photo, idx) => (
            <div key={photo.id} className="photo-sort-row">
              <div className="photo-sort-left">
                <span className="photo-sort-num">#{idx + 1}</span>
                <img src={photo.url} alt="" className="photo-sort-thumb" />
              </div>

              <div className="move-arrows">
                {idx > 0 && (
                  <button
                    type="button"
                    className="move-arrow-btn"
                    onClick={() => movePhoto(idx, -1)}
                    title="Вверх"
                  >
                    ↑
                  </button>
                )}
                {idx < draftPhotos.length - 1 && (
                  <button
                    type="button"
                    className="move-arrow-btn"
                    onClick={() => movePhoto(idx, 1)}
                    title="Вниз"
                  >
                    ↓
                  </button>
                )}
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
        {photos.map((photo, idx) => (
          <div
            key={photo.id}
            className="photo-grid-item"
            onClick={() => onSelectPhoto(idx)}
          >
            <img src={photo.url} alt="" loading="lazy" />
            {isOwner && (
              <button
                type="button"
                className="photo-del-btn"
                disabled={deletingId === photo.id}
                onClick={(e) => {
                  e.stopPropagation();
                  onDeletePhoto(photo);
                }}
                title="Удалить фото"
              >
                {deletingId === photo.id ? '…' : '✕'}
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
