import React, { useState } from 'react';
import { type UserPhoto } from './ProfileHook';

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
  const [dragIdx, setDragIdx] = useState<number | null>(null);

  const list = reordering ? draftPhotos : photos;

  const moveItem = (fromIdx: number, toIdx: number) => {
    if (toIdx < 0 || toIdx >= list.length || fromIdx === toIdx) return;
    onDraftChange((prev) => {
      const copy = [...prev];
      const [moved] = copy.splice(fromIdx, 1);
      copy.splice(toIdx, 0, moved);
      return copy;
    });
  };

  return (
    <div className="album-grid-scroll">
      <div className="photo-grid">
        {list.map((photo, idx) => (
          <div
            key={photo.id}
            className={`photo-grid-item ${reordering ? 'reordering' : ''} ${dragIdx === idx ? 'dragging' : ''}`}
            draggable={reordering}
            onDragStart={() => reordering && setDragIdx(idx)}
            onDragOver={(e) => reordering && e.preventDefault()}
            onDrop={() => {
              if (reordering && dragIdx !== null) {
                moveItem(dragIdx, idx);
                setDragIdx(null);
              }
            }}
            onDragEnd={() => setDragIdx(null)}
            onClick={() => {
              if (!reordering) onSelectPhoto(idx);
            }}
          >
            <img src={photo.url} alt="" loading="lazy" />

            {reordering ? (
              <div className="photo-order-controls" onClick={(e) => e.stopPropagation()}>
                <button
                  type="button"
                  className="photo-order-btn"
                  disabled={idx === 0}
                  onClick={() => moveItem(idx, idx - 1)}
                  title="Сдвинуть влево"
                >
                  ‹
                </button>
                <span className="photo-order-num">{idx + 1}</span>
                <button
                  type="button"
                  className="photo-order-btn"
                  disabled={idx === list.length - 1}
                  onClick={() => moveItem(idx, idx + 1)}
                  title="Сдвинуть вправо"
                >
                  ›
                </button>
              </div>
            ) : (
              isOwner && (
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
              )
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
