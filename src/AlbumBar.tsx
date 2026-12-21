import React, { useRef, useState } from 'react';
import { type UserPhoto } from './ProfileHook';
import { shareLink } from './Link';
import { downloadPhotosZip } from './Zip';
import Slide from './Slide';
import {
  IconCheck,
  IconClose,
  IconDownload,
  IconGrid,
  IconList,
  IconPlus,
  IconReset,
  IconShare,
  IconTrash,
  IconUndo,
} from './Icons';

interface Props {
  isOwner: boolean;
  profileAuthor: string;
  photos: UserPhoto[];
  reordering: boolean;
  isListView: boolean;
  hasOrderChanged: boolean;
  canUndo: boolean;
  viewMode: 'carousel' | 'grid';
  currentIndex: number;
  photosCount: number;
  activePhoto: UserPhoto | null;
  isActiveAvatar: boolean;
  uploadingPct: number | null;
  deletingId: string | null;
  deletingAll: boolean;
  savingOrder: boolean;
  settingAvatar: boolean;
  onPrev: () => void;
  onNext: () => void;
  onGoFirst: () => void;
  onShowGrid: () => void;
  onToggleSortView: () => void;
  onUndoReorder: () => void;
  onResetReorder: () => void;
  onCancelReorder: () => void;
  onConfirmReorder: () => void;
  onSetAvatar: (photo: UserPhoto) => void;
  onUploadFiles: (files: File[]) => void;
  onDelete: (photo: UserPhoto) => void;
  onDeleteAll: () => void;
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
  const [copiedAlbum, setCopiedAlbum] = useState(false);
  const [zipPct, setZipPct] = useState<number | null>(null);

  const handleFilesPick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = Array.from(e.target.files || []);
    e.target.value = '';
    props.onUploadFiles(raw);
  };

  const handleShareAlbum = () => {
    const base = window.location.origin + window.location.pathname;
    const params = new URLSearchParams();
    params.set('u', props.profileAuthor);
    params.set('album', 'grid');
    const url = `${base}#${params.toString()}`;

    shareLink(url, `Альбом пользователя ${props.profileAuthor}`, () => {
      setCopiedAlbum(true);
      setTimeout(() => setCopiedAlbum(false), 2000);
    });
  };

  const handleDownloadZip = async () => {
    if (zipPct !== null || props.photos.length === 0) return;
    if (!confirm(`Скачать все фото (${props.photos.length} шт.) в архив?`)) return;

    setZipPct(0);
    await downloadPhotosZip(
      props.photos.map((p) => p.url),
      `${props.profileAuthor}_photos.zip`,
      (pct) => setZipPct(pct)
    );
    setZipPct(null);
  };

  const addBtn = props.isOwner && (
    <button
      type="button"
      className="btn-pink album-bar-btn"
      disabled={props.uploadingPct !== null || props.deletingAll}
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

  const listToggleBtn = props.isOwner && (props.photosCount > 1 || props.isListView) && (
    <button
      type="button"
      className="btn-ghost album-bar-btn"
      disabled={props.savingOrder}
      onClick={props.onToggleSortView}
      aria-label={props.isListView ? 'Вид сеткой' : 'Вид списком'}
    >
      {props.isListView ? <IconGrid /> : <IconList />}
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
          props.hasOrderChanged ? (
            <div className="album-bar-row">
              {listToggleBtn}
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
                className="btn-ghost album-bar-btn"
                disabled={props.savingOrder || !props.canUndo}
                onClick={props.onUndoReorder}
                aria-label="Шаг назад"
              >
                <IconUndo />
              </button>
              <button
                type="button"
                className="btn-ghost album-bar-btn"
                disabled={props.savingOrder}
                onClick={props.onResetReorder}
                aria-label="Вернуть как было"
              >
                <IconReset />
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
          ) : (
            <div className="album-bar-row">
              {listToggleBtn}
              <button
                type="button"
                className="btn-ghost album-bar-btn"
                onClick={props.onCancelReorder}
                aria-label="Отменить"
              >
                <IconClose />
              </button>
              <div className="album-no-changes" style={{ flex: 2 }}>
                Нет изменений
              </div>
            </div>
          )
        ) : props.viewMode === 'carousel' ? (
          <Slide {...props} sortBtn={null} addBtn={addBtn} />
        ) : (
          <div className="album-bar-row">
            {props.photosCount > 0 && (
              <button
                type="button"
                className="btn-ghost album-bar-btn"
                disabled={zipPct !== null || props.deletingAll}
                onClick={handleDownloadZip}
                aria-label="Скачать архив"
              >
                {zipPct !== null ? (
                  <span className="album-pct-label">{zipPct}%</span>
                ) : (
                  <IconDownload />
                )}
              </button>
            )}
            {addBtn}
            {props.isOwner && props.photosCount > 0 && (
              <button
                type="button"
                className="btn-ghost album-bar-btn album-del-btn"
                disabled={props.deletingAll || props.uploadingPct !== null || Boolean(props.deletingId)}
                onClick={props.onDeleteAll}
                aria-label="Удалить все фото"
              >
                {props.deletingAll ? (
                  <span className="album-pct-label">...</span>
                ) : (
                  <IconTrash />
                )}
              </button>
            )}
            <button
              type="button"
              className={`btn-ghost album-bar-btn ${copiedAlbum ? 'album-copied-active' : ''}`}
              disabled={props.deletingAll}
              onClick={handleShareAlbum}
              aria-label="Поделиться альбомом"
            >
              {copiedAlbum ? <IconCheck /> : <IconShare />}
            </button>
          </div>
        )}
      </div>
    </>
  );
}
