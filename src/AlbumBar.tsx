import React, { useRef, useState } from 'react';
import { type UserPhoto } from './ProfileHook';

interface Props {
  isOwner: boolean;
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

export default function AlbumBar({
  isOwner,
  reordering,
  viewMode,
  currentIndex,
  toolsActive,
  photosCount,
  activePhoto,
  isActiveAvatar,
  uploadingPct,
  deletingId,
  savingOrder,
  settingAvatar,
  onGoFirst,
  onShowGrid,
  onToggleTools,
  onStartReorder,
  onCancelReorder,
  onConfirmReorder,
  onSetAvatar,
  onUploadFiles,
  onDelete,
}: Props) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [downloading, setDownloading] = useState(false);

  const handleFilesPick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = Array.from(e.target.files || []);
    e.target.value = '';
    onUploadFiles(raw);
  };

  const handleDownload = async () => {
    if (!activePhoto || downloading) return;
    setDownloading(true);
    await downloadPhotoFile(activePhoto.url);
    setDownloading(false);
  };

  const addBtn = isOwner && (
    <button
      type="button"
      className="btn-pink album-bar-btn"
      disabled={uploadingPct !== null}
      onClick={() => fileInputRef.current?.click()}
      aria-label="Добавить"
    >
      {uploadingPct !== null ? (
        <span className="album-pct-label">{uploadingPct}%</span>
      ) : (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <line x1="12" y1="5" x2="12" y2="19" />
          <line x1="5" y1="12" x2="19" y2="12" />
        </svg>
      )}
    </button>
  );

  const sortBtn = isOwner && photosCount > 1 && (
    <button
      type="button"
      className="btn-ghost album-bar-btn"
      onClick={onStartReorder}
      aria-label="Порядок"
    >
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
        <path d="M11 15l-4 4-4-4" />
        <path d="M7 3v16" />
        <path d="M21 9l-4-4-4 4" />
        <path d="M17 5v16" />
      </svg>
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
        {reordering ? (
          <>
            <button
              type="button"
              className="btn-ghost album-bar-btn"
              disabled={savingOrder}
              onClick={onCancelReorder}
              aria-label="Отменить"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
            <button
              type="button"
              className="btn-pink album-bar-btn"
              disabled={savingOrder}
              onClick={onConfirmReorder}
              aria-label="Сохранить"
            >
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="20 6 9 17 4 12" />
              </svg>
            </button>
          </>
        ) : viewMode === 'carousel' ? (
          <>
            {photosCount > 1 && (
              <button
                type="button"
                className="btn-ghost album-bar-btn"
                disabled={currentIndex === 0}
                onClick={onGoFirst}
                aria-label="К первому фото"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="6" y1="5" x2="6" y2="19" />
                  <polyline points="18 18 10 12 18 6" />
                </svg>
              </button>
            )}

            {photosCount > 0 && (
              <button
                type="button"
                className="btn-ghost album-bar-btn"
                onClick={onShowGrid}
                aria-label="Плитка"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="3" width="7" height="7" rx="1.5" />
                  <rect x="14" y="3" width="7" height="7" rx="1.5" />
                  <rect x="3" y="14" width="7" height="7" rx="1.5" />
                  <rect x="14" y="14" width="7" height="7" rx="1.5" />
                </svg>
              </button>
            )}

            {sortBtn}

            {isOwner && activePhoto && (
              <button
                type="button"
                className={`btn-ghost album-bar-btn ${isActiveAvatar ? 'album-avatar-active' : ''}`}
                disabled={settingAvatar}
                onClick={() => onSetAvatar(activePhoto)}
                aria-label="Сделать аватаром"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="8" r="4" />
                  <path d="M5 20a7 7 0 0 1 14 0" />
                </svg>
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
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                  <polyline points="7 10 12 15 17 10" />
                  <line x1="12" y1="15" x2="12" y2="3" />
                </svg>
              </button>
            )}

            {addBtn}

            {isOwner && activePhoto && (
              <button
                type="button"
                className="btn-ghost album-bar-btn album-del-btn"
                disabled={deletingId === activePhoto.id}
                onClick={() => onDelete(activePhoto)}
                aria-label="Удалить"
              >
                <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="3 6 5 6 21 6" />
                  <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                  <path d="M10 11v6M14 11v6" />
                </svg>
              </button>
            )}
          </>
        ) : (
          <>
            {photosCount > 0 && (
              <button
                type="button"
                className={`btn-ghost album-bar-btn ${toolsActive ? 'album-tools-active' : ''}`}
                onClick={onToggleTools}
                aria-label="Режим действий"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="3" />
                  <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
                </svg>
              </button>
            )}
            {addBtn}
            {sortBtn}
          </>
        )}
      </div>
    </>
  );
}
