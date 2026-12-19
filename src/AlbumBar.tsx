import React, { useRef } from 'react';
import { type UserPhoto } from './ProfileHook';
import Slide from './Slide';
import { IconCheck, IconClose, IconGear, IconPlus, IconSort } from './Icons';

interface Props {
  isOwner: boolean;
  profileAuthor: string;
  reordering: boolean;
  viewMode: 'carousel' | 'grid';
  currentIndex: number;
  toolsActive: boolean;
  photosCount: number;
  activePhoto: UserPhoto | null;
  isActiveAvatar: boolean;
  uploadingPct: number | null;
  deletingId: string | null;
  savingOrder: boolean;
  settingAvatar: boolean;
  onGoFirst: () => void;
  onShowGrid: () => void;
  onToggleTools: () => void;
  onStartReorder: () => void;
  onCancelReorder: () => void;
  onConfirmReorder: () => void;
  onSetAvatar: (photo: UserPhoto) => void;
  onUploadFiles: (files: File[]) => void;
  onDelete: (photo: UserPhoto) => void;
}

export async function downloadPhotoFile(url: string) {
  try {
    const res = await fetch(url);
    const blob = await res.blob();
    const blobUrl = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = blobUrl;
    const ext = blob.type.split('/')[1] || 'jpg';
    a.download = `photo_${Date.now()}.${ext}`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
  } catch {
    window.open(url, '_blank');
  }
}

export default function AlbumBar(props: Props) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFilesPick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = Array.from(e.target.files || []);
    e.target.value = '';
    props.onUploadFiles(raw);
  };

  const addBtn = props.isOwner && (
    <button
      type="button"
      className="btn-pink album-bar-btn"
      disabled={props.uploadingPct !== null}
      onClick={() => fileInputRef.current?.click()}
      aria-label="Добавить"
    >
      {props.uploadingPct !== null ? (
        <span className="album-pct-label">{props.uploadingPct}%</span>
      ) : (
        <IconPlus />
      )}
    </button>
  );

  const sortBtn = props.isOwner && props.photosCount > 1 && (
    <button
      type="button"
      className="btn-ghost album-bar-btn"
      onClick={props.onStartReorder}
      aria-label="Порядок"
    >
      <IconSort />
    </button>
  );

  return (
    <>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        style={{ display: 'none' }}
        onChange={handleFilesPick}
      />

      <div className="album-bottom-bar">
        {props.reordering ? (
          <div className="album-bar-row">
            <button
              type="button"
              className="btn-ghost album-bar-btn"
              disabled={props.savingOrder}
              onClick={props.onCancelReorder}
              aria-label="Отменить"
            >
              <IconClose />
            </button>
            <button
              type="button"
              className="btn-pink album-bar-btn"
              disabled={props.savingOrder}
              onClick={props.onConfirmReorder}
              aria-label="Сохранить"
            >
              <IconCheck />
            </button>
          </div>
        ) : props.viewMode === 'carousel' ? (
          <Slide {...props} sortBtn={sortBtn} addBtn={addBtn} />
        ) : (
          <div className="album-bar-row">
            {props.photosCount > 0 && (
              <button
                type="button"
                className={`btn-ghost album-bar-btn ${props.toolsActive ? 'album-tools-active' : ''}`}
                onClick={props.onToggleTools}
                aria-label="Режим действий"
              >
                <IconGear />
              </button>
            )}
            {addBtn}
            {sortBtn}
          </div>
        )}
      </div>
    </>
  );
}
