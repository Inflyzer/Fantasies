import React, { useState, useEffect, useRef } from 'react';
import { type UserPhoto } from './ProfileHook';
import AlbumGrid from './AlbumGrid';

interface Props {
  isOwner: boolean;
  photos: UserPhoto[];
  loading: boolean;
  uploadingPct: number | null;
  deletingId: string | null;
  savingOrder: boolean;
  onUpload: (files: File[], onSuccess?: () => void) => void;
  onDelete: (photo: UserPhoto) => void;
  onSaveOrder: (ordered: UserPhoto[]) => Promise<boolean>;
  onClose: () => void;
}

export default function Album({
  isOwner,
  photos,
  loading,
  uploadingPct,
  deletingId,
  savingOrder,
  onUpload,
  onDelete,
  onSaveOrder,
  onClose,
}: Props) {
  const [viewMode, setViewMode] = useState<'carousel' | 'grid'>('carousel');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [reordering, setReordering] = useState(false);
  const [draftPhotos, setDraftPhotos] = useState<UserPhoto[]>([]);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const touchStartX = useRef<number | null>(null);

  useEffect(() => {
    if (photos.length === 0) {
      setCurrentIndex(0);
    } else if (currentIndex >= photos.length) {
      setCurrentIndex(photos.length - 1);
    }
  }, [photos.length, currentIndex]);

  const handleFilesPick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = Array.from(e.target.files || []);
    e.target.value = '';
    onUpload(raw, () => setCurrentIndex(0));
  };

  const startReordering = () => {
    setDraftPhotos([...photos]);
    setReordering(true);
  };

  const cancelReordering = () => {
    setReordering(false);
    setDraftPhotos([]);
  };

  const confirmReordering = async () => {
    const ok = await onSaveOrder(draftPhotos);
    if (ok) {
      setReordering(false);
      setDraftPhotos([]);
    }
  };

  const goPrev = () => {
    if (photos.length <= 1) return;
    setCurrentIndex((prev) => (prev === 0 ? photos.length - 1 : prev - 1));
  };

  const goNext = () => {
    if (photos.length <= 1) return;
    setCurrentIndex((prev) => (prev === photos.length - 1 ? 0 : prev + 1));
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const diff = touchStartX.current - e.changedTouches[0].clientX;
    touchStartX.current = null;
    if (Math.abs(diff) > 40) {
      if (diff > 0) goNext();
      else goPrev();
    }
  };

  const activePhoto = photos[currentIndex] || null;

  return (
    <div className="album-overlay">
      <div className="album-inner">
        <div className="album-top-bar">
          <button
            type="button"
            className="btn-ghost chat-back-btn"
            onClick={() => {
              if (reordering) cancelReordering();
              else onClose();
            }}
          >
            {reordering ? 'Отмена' : '← Назад'}
          </button>
          <div className="breadcrumbs" style={{ flex: 1 }}>
            {reordering
              ? 'Порядок фото'
              : photos.length === 0
              ? isOwner
                ? 'Мои фото'
                : 'Фото'
              : viewMode === 'carousel'
              ? `Фото ${currentIndex + 1} из ${photos.length}`
              : `Все фото (${photos.length})`}
          </div>
        </div>

        {loading ? (
          <div className="album-empty-box">
            <p className="empty-text">Загружаем фотографии...</p>
          </div>
        ) : photos.length === 0 ? (
          <div className="album-empty-box">
            <p className="empty-text">
              {isOwner
                ? 'Фотографий пока нет. Нажми «+ Добавить» внизу, чтобы загрузить.'
                : 'Пользователь пока не добавил ни одной фотографии.'}
            </p>
          </div>
        ) : !reordering && viewMode === 'carousel' && activePhoto ? (
          <div
            className="album-carousel-stage"
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
          >
            {photos.length > 1 && (
              <button
                type="button"
                className="carousel-nav-btn carousel-prev"
                onClick={goPrev}
                aria-label="Предыдущее фото"
              >
                ‹
              </button>
            )}

            <img src={activePhoto.url} alt="" className="album-carousel-img" />

            {photos.length > 1 && (
              <button
                type="button"
                className="carousel-nav-btn carousel-next"
                onClick={goNext}
                aria-label="Следующее фото"
              >
                ›
              </button>
            )}
          </div>
        ) : (
          <AlbumGrid
            isOwner={isOwner}
            photos={photos}
            reordering={reordering}
            draftPhotos={draftPhotos}
            deletingId={deletingId}
            onSelectPhoto={(idx) => {
              setCurrentIndex(idx);
              setViewMode('carousel');
            }}
            onDeletePhoto={onDelete}
            onDraftChange={setDraftPhotos}
          />
        )}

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
                onClick={cancelReordering}
              >
                Отмена
              </button>
              <button
                type="button"
                className="btn-pink album-bar-btn"
                disabled={savingOrder}
                onClick={confirmReordering}
              >
                {savingOrder ? 'Сохраняем...' : '✓ Готово'}
              </button>
            </>
          ) : viewMode === 'carousel' ? (
            <>
              {photos.length > 0 && (
                <button
                  type="button"
                  className="btn-ghost album-bar-btn"
                  onClick={() => setViewMode('grid')}
                >
                  ⊞ Плитка
                </button>
              )}

              {isOwner && photos.length > 1 && (
                <button
                  type="button"
                  className="btn-ghost album-bar-btn"
                  onClick={startReordering}
                >
                  ⇅ Порядок
                </button>
              )}

              {isOwner && (
                <button
                  type="button"
                  className="btn-pink album-bar-btn"
                  disabled={uploadingPct !== null}
                  onClick={() => fileInputRef.current?.click()}
                >
                  {uploadingPct !== null ? `${uploadingPct}%...` : '+ Добавить'}
                </button>
              )}

              {isOwner && activePhoto && (
                <button
                  type="button"
                  className="btn-ghost album-bar-btn album-del-btn"
                  disabled={deletingId === activePhoto.id}
                  onClick={() => onDelete(activePhoto)}
                >
                  {deletingId === activePhoto.id ? '...' : 'Удалить'}
                </button>
              )}
            </>
          ) : (
            <>
              {isOwner && (
                <button
                  type="button"
                  className="btn-pink album-bar-btn"
                  disabled={uploadingPct !== null}
                  onClick={() => fileInputRef.current?.click()}
                >
                  {uploadingPct !== null ? `${uploadingPct}%...` : '+ Добавить'}
                </button>
              )}

              {isOwner && photos.length > 1 && (
                <button
                  type="button"
                  className="btn-ghost album-bar-btn"
                  onClick={startReordering}
                >
                  ⇅ Порядок
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
