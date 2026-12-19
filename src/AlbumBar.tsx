import React, { useRef, useState } from 'react';
import { type UserPhoto } from './ProfileHook';

interface Props {
  isOwner: boolean;
  reordering: boolean;
  viewMode: 'carousel' | 'grid';
  hideGridActions: boolean;
  photosCount: number;
  activePhoto: UserPhoto | null;
  isActiveAvatar: boolean;
  uploadingPct: number | null;
  deletingId: string | null;
  savingOrder: boolean;
  settingAvatar: boolean;
  onShowGrid: () => void;
  onToggleHideActions: () => void;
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
  hideGridActions,
  photosCount,
  activePhoto,
  isActiveAvatar,
  uploadingPct,
  deletingId,
  savingOrder,
  settingAvatar,
  onShowGrid,
  onToggleHideActions,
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
                className={`btn-ghost album-bar-btn ${hideGridActions ? 'album-eye-hidden' : ''}`}
                onClick={onToggleHideActions}
                aria-label="Скрыть или показать кнопки"
              >
                {hideGridActions ? (
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                    <line x1="1" y1="1" x2="23" y2="23" />
                  </svg>
                ) : (
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                    <circle cx="12" cy="12" r="3" />
                  </svg>
                )}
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
