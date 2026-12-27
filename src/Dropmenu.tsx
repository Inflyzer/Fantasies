import React from 'react';
import { IconCheck, IconFirst, IconPlus, IconTop } from './Navicons';
import { IconAvatar, IconCopy, IconDownload, IconShare, IconTrash } from './Acticons';

export interface DropMenuProps {
  isOwner: boolean;
  photosCount: number;
  viewMode: 'grid' | 'carousel';
  currentIndex: number;
  savingOrder: boolean;
  uploadingPct?: number | null;
  zipPct?: number | null;
  deletingAll?: boolean;
  albumCopied?: boolean;
  isActiveAvatar?: boolean;
  downloadingSingle?: boolean;
  copyingImage?: boolean;
  imageCopied?: boolean;
  onCloseMenu: () => void;
  onAddPhotos?: () => void;
  onDownloadZip?: () => void;
  onShareAlbum?: () => void;
  onDeleteAll?: () => void;
  onMakeFirst?: () => void;
  onSetAvatar?: () => void;
  onEditAvatarArea?: () => void;
  onRemoveAvatar?: () => void;
  onDeleteCurrent?: () => void;
  onGoFirst?: () => void;
  onDownloadSingle?: () => void;
  onSharePhoto?: () => void;
  onCopyPhoto?: () => void;
}

export default function DropMenu(props: DropMenuProps) {
  const run = (fn?: () => void) => {
    props.onCloseMenu();
    fn?.();
  };

  if (props.viewMode === 'carousel') {
    return (
      <div className="album-dropdown-menu">
        {props.isOwner && props.photosCount > 1 && (
          <button
            type="button"
            className="album-dropdown-item"
            disabled={props.savingOrder || props.currentIndex === 0}
            onClick={() => run(props.onMakeFirst)}
          >
            <IconTop />
            <span>Сделать первой</span>
          </button>
        )}

        {props.isOwner && !props.isActiveAvatar && (
          <button
            type="button"
            className="album-dropdown-item"
            disabled={props.savingOrder}
            onClick={() => run(props.onSetAvatar)}
          >
            <IconAvatar />
            <span>Сделать аватаркой</span>
          </button>
        )}

        {props.isOwner && props.isActiveAvatar && (
          <>
            <button
              type="button"
              className="album-dropdown-item"
              disabled={props.savingOrder}
              onClick={() => run(props.onEditAvatarArea)}
            >
              <IconAvatar />
              <span>Изменить область</span>
            </button>

            <button
              type="button"
              className="album-dropdown-item"
              disabled={props.savingOrder}
              onClick={() => run(props.onRemoveAvatar)}
            >
              <IconAvatar />
              <span>Убрать с аватарки</span>
            </button>
          </>
        )}

        {props.photosCount > 1 && (
          <button
            type="button"
            className="album-dropdown-item"
            disabled={props.currentIndex === 0}
            onClick={() => run(props.onGoFirst)}
          >
            <IconFirst />
            <span>К первой</span>
          </button>
        )}

        <button
          type="button"
          className="album-dropdown-item"
          disabled={props.downloadingSingle}
          onClick={() => run(props.onDownloadSingle)}
        >
          <IconDownload />
          <span>{props.downloadingSingle ? 'Скачиваем...' : 'Скачать'}</span>
        </button>

        <button
          type="button"
          className="album-dropdown-item"
          onClick={() => run(props.onSharePhoto)}
        >
          {props.albumCopied ? <IconCheck /> : <IconShare />}
          <span>{props.albumCopied ? 'Ссылка скопирована' : 'Поделиться'}</span>
        </button>

        <button
          type="button"
          className="album-dropdown-item"
          disabled={props.copyingImage}
          onClick={() => run(props.onCopyPhoto)}
        >
          {props.imageCopied ? <IconCheck /> : <IconCopy />}
          <span>
            {props.copyingImage
              ? 'Копируем...'
              : props.imageCopied
              ? 'Скопировано в буфер'
              : 'Копировать'}
          </span>
        </button>

        {props.isOwner && (
          <button
            type="button"
            className="album-dropdown-item is-danger"
            disabled={props.savingOrder}
            onClick={() => run(props.onDeleteCurrent)}
          >
            <IconTrash />
            <span>Удалить</span>
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="album-dropdown-menu">
      {props.isOwner && (
        <button
          type="button"
          className="album-dropdown-item"
          disabled={props.uploadingPct !== null || props.deletingAll}
          onClick={() => run(props.onAddPhotos)}
        >
          <IconPlus />
          <span>
            {props.uploadingPct !== null ? `Загрузка (${props.uploadingPct}%)` : 'Добавить фото'}
          </span>
        </button>
      )}

      {props.photosCount > 0 && (
        <button
          type="button"
          className="album-dropdown-item"
          disabled={props.zipPct !== null || props.deletingAll}
          onClick={() => run(props.onDownloadZip)}
        >
          <IconDownload />
          <span>
            {props.zipPct !== null ? `Архив (${props.zipPct}%)` : 'Скачать все фото'}
          </span>
        </button>
      )}

      <button
        type="button"
        className="album-dropdown-item"
        disabled={props.deletingAll}
        onClick={() => run(props.onShareAlbum)}
      >
        {props.albumCopied ? <IconCheck /> : <IconShare />}
        <span>{props.albumCopied ? 'Ссылка скопирована' : 'Поделиться альбомом'}</span>
      </button>

      {props.isOwner && props.photosCount > 0 && (
        <button
          type="button"
          className="album-dropdown-item is-danger"
          disabled={props.deletingAll || props.uploadingPct !== null}
          onClick={() => run(props.onDeleteAll)}
        >
          <IconTrash />
          <span>{props.deletingAll ? 'Удаление...' : 'Удалить все фото'}</span>
        </button>
      )}
    </div>
  );
}
