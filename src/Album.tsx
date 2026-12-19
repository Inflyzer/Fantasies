import React, { useState, useEffect, useRef } from 'react';
import { type UserPhoto } from './ProfileHook';
import AlbumGrid from './AlbumGrid';
import AlbumBar from './AlbumBar';

interface Props {
  isOwner: boolean;
  photos: UserPhoto[];
  avatarUrl: string | null;
  initialMode?: 'grid' | 'carousel';
  initialIndex?: number;
  openedFromGrid?: boolean;
  loading: boolean;
  uploadingPct: number | null;
  deletingId: string | null;
  savingOrder: boolean;
  settingAvatar: boolean;
  onSetAvatar: (photo: UserPhoto) => void;
  onUpload: (files: File[], onSuccess?: () => void) => void;
  onDelete: (photo: UserPhoto) => void;
  onSaveOrder: (ordered: UserPhoto[]) => Promise<boolean>;
  onStateChange?: (mode: 'grid' | 'carousel', idx: number, fromGrid: boolean) => void;
  onClose: () => void;
}

export default function Album({
  isOwner,
  photos,
  avatarUrl,
  initialMode = 'grid',
  initialIndex = 0,
  openedFromGrid = false,
  loading,
  uploadingPct,
  deletingId,
  savingOrder,
  settingAvatar,
  onSetAvatar,
  onUpload,
  onDelete,
  onSaveOrder,
  onStateChange,
  onClose,
}: Props) {
  const [viewMode, setViewMode] = useState<'carousel' | 'grid'>(initialMode);
  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const [cameFromGrid, setCameFromGrid] = useState(openedFromGrid);
  const [hideGridActions, setHideGridActions] = useState(true);
  const [reordering, setReordering] = useState(false);
  const [draftPhotos, setDraftPhotos] = useState<UserPhoto[]>([]);

  const touchStartX = useRef<number | null>(null);
  const reorderingRef = useRef(reordering);
  reorderingRef.current = reordering;

  const viewModeRef = useRef(viewMode);
  viewModeRef.current = viewMode;

  const cameFromGridRef = useRef(cameFromGrid);
  cameFromGridRef.current = cameFromGrid;

  const hasOrderChanged =
    reordering &&
    (draftPhotos.length !== photos.length ||
      draftPhotos.some((p, i) => p.id !== photos[i]?.id));

  const hasOrderChangedRef = useRef(hasOrderChanged);
  hasOrderChangedRef.current = hasOrderChanged;

  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (loading) return;
    onStateChange?.(viewMode, currentIndex, cameFromGrid);
  }, [loading, viewMode, currentIndex, cameFromGrid, onStateChange]);

  // Настраиваем пошаговую историю для системной кнопки «Назад»
  useEffect(() => {
    if (!window.history.state?.__albumBase) {
      window.history.pushState({ __inApp: true, __albumBase: true }, '', window.location.href);
    }
    if (openedFromGrid && initialMode === 'carousel' && !window.history.state?.__albumSub) {
      window.history.pushState({ __inApp: true, __albumSub: true }, '', window.location.href);
    }

    const handlePop = (e: PopStateEvent) => {
      if (reorderingRef.current) {
        e.stopImmediatePropagation();
        if (hasOrderChangedRef.current && !confirm('Изменения не сохранятся. Выйти без сохранения?')) {
          window.history.pushState({ __inApp: true, __albumSort: true }, '', window.location.href);
          return;
        }
        setReordering(false);
        setDraftPhotos([]);
        return;
      }

      if (viewModeRef.current === 'carousel' && cameFromGridRef.current) {
        e.stopImmediatePropagation();
        setViewMode('grid');
        setCameFromGrid(false);
        return;
      }

      if (!e.state?.__albumBase) {
        e.stopImmediatePropagation();
        onCloseRef.current();
      }
    };

    window.addEventListener('popstate', handlePop, true);
    return () => window.removeEventListener('popstate', handlePop, true);
  }, [openedFromGrid, initialMode]);

  const handleTopBack = () => {
    if (reordering) {
      cancelReordering();
      return;
    }
    if (viewMode === 'carousel' && cameFromGrid) {
      if (window.history.state?.__albumSub) {
        window.history.back();
      } else {
        setViewMode('grid');
        setCameFromGrid(false);
      }
      return;
    }
    if (window.history.state?.__albumBase) {
      window.history.back();
    } else {
      onClose();
    }
  };

  useEffect(() => {
    if (loading) return;
    if (photos.length === 0) {
      setCurrentIndex(0);
    } else if (currentIndex >= photos.length) {
      setCurrentIndex(photos.length - 1);
    }
  }, [loading, photos.length, currentIndex]);

  const startReordering = () => {
    setDraftPhotos([...photos]);
    setReordering(true);
    window.history.pushState({ __inApp: true, __albumSort: true }, '', window.location.href);
  };

  const cancelReordering = () => {
    if (hasOrderChanged && !confirm('Изменения не сохранятся. Выйти без сохранения?')) {
      return;
    }
    if (window.history.state?.__albumSort) {
      window.history.back();
    } else {
      setReordering(false);
      setDraftPhotos([]);
    }
  };

  const confirmReordering = async () => {
    const ok = await onSaveOrder(draftPhotos);
    if (ok) {
      if (window.history.state?.__albumSort) {
        window.history.back();
      } else {
        setReordering(false);
        setDraftPhotos([]);
      }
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
  const isActiveAvatar = activePhoto ? avatarUrl === activePhoto.url : false;

  return (
    <div className="album-overlay">
      <div className="album-inner">
        <div className="album-top-bar">
          <button
            type="button"
            className="btn-ghost chat-back-btn"
            onClick={handleTopBack}
          >
            ←
          </button>
          <div className="breadcrumbs" style={{ flex: 1 }}>
            {reordering
              ? 'Порядок фото'
              : photos.length === 0
              ? isOwner
                ? 'Мои фото'
                : 'Фото'
              : viewMode === 'carousel'
              ? `${currentIndex + 1} / ${photos.length}`
              : `${photos.length}`}
          </div>
        </div>

        {loading ? (
          <div className="album-empty-box">
            <p className="empty-text">Загружаем...</p>
          </div>
        ) : photos.length === 0 ? (
          <div className="album-empty-box">
            <p className="empty-text">
              {isOwner ? 'Нажми +, чтобы добавить фото' : 'Фотографий пока нет'}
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
                aria-label="Предыдущее"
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
                aria-label="Следующее"
              >
                ›
              </button>
            )}
          </div>
        ) : (
          <AlbumGrid
            isOwner={isOwner}
            photos={photos}
            avatarUrl={avatarUrl}
            hideActions={hideGridActions}
            reordering={reordering}
            draftPhotos={draftPhotos}
            deletingId={deletingId}
            settingAvatar={settingAvatar}
            onSelectPhoto={(idx) => {
              setCurrentIndex(idx);
              setCameFromGrid(true);
              setViewMode('carousel');
              window.history.pushState({ __inApp: true, __albumSub: true }, '', window.location.href);
            }}
            onSetAvatar={onSetAvatar}
            onDeletePhoto={onDelete}
            onDraftChange={setDraftPhotos}
          />
        )}

        <AlbumBar
          isOwner={isOwner}
          reordering={reordering}
          viewMode={viewMode}
          hideGridActions={hideGridActions}
          photosCount={photos.length}
          activePhoto={activePhoto}
          isActiveAvatar={isActiveAvatar}
          uploadingPct={uploadingPct}
          deletingId={deletingId}
          savingOrder={savingOrder}
          settingAvatar={settingAvatar}
          onShowGrid={() => {
            if (cameFromGrid && window.history.state?.__albumSub) {
              window.history.back();
            } else {
              setViewMode('grid');
              setCameFromGrid(false);
            }
          }}
          onToggleHideActions={() => setHideGridActions((v) => !v)}
          onStartReorder={startReordering}
          onCancelReorder={cancelReordering}
          onConfirmReorder={confirmReordering}
          onSetAvatar={onSetAvatar}
          onUploadFiles={(files) => onUpload(files, () => setCurrentIndex(0))}
          onDelete={onDelete}
        />
      </div>
    </div>
  );
}
