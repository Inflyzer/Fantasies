import React from 'react';
import { createPortal } from 'react-dom';
import { type UserPhoto } from './Types';
import { IconCheck, IconTop } from './Navicons';
import { IconAvatar, IconCopy, IconDownload, IconEdit, IconShare, IconTrash } from './Acticons';

interface Props {
  photo: UserPhoto;
  index: number;
  total: number;
  isOwner: boolean;
  isAvatar: boolean;
  savingOrder: boolean;
  isDeleting: boolean;
  isDownloading: boolean;
  isCopiedImg: boolean;
  isCopiedLink: boolean;
  onClose: () => void;
  onMakeFirst: () => void;
  onSetAvatar: () => void;
  onEditAvatarCrop?: () => void;
  onDownload: () => void;
  onShare: () => void;
  onCopy: () => void;
  onDelete: () => void;
}

export default function PhotoModal({
  photo,
  index,
  total,
  isOwner,
  isAvatar,
  savingOrder,
  isDeleting,
  isDownloading,
  isCopiedImg,
  isCopiedLink,
  onClose,
  onMakeFirst,
  onSetAvatar,
  onEditAvatarCrop,
  onDownload,
  onShare,
  onCopy,
  onDelete,
}: Props) {
  const themeTarget = document.querySelector('.page-app') || document.body;

  return createPortal(
    <div className="photo-modal-backdrop" onClick={onClose}>
      <div className="photo-modal-card" onClick={(e) => e.stopPropagation()}>
        <div
          className="photo-modal-square"
          onClick={onClose}
          role="button"
          tabIndex={0}
          aria-label="Закрыть предпросмотр"
        >
          <img src={photo.url} alt="" draggable={false} />
        </div>

        <div className="photo-modal-actions">
          {isOwner && total > 1 && (
            <button
              type="button"
              className="album-dropdown-item"
              disabled={savingOrder || index <= 0}
              onClick={onMakeFirst}
            >
              <IconTop />
              <span>Сделать первой</span>
            </button>
          )}

          {isOwner && isAvatar && onEditAvatarCrop && (
            <button
              type="button"
              className="album-dropdown-item"
              disabled={savingOrder}
              onClick={onEditAvatarCrop}
            >
              <IconEdit />
              <span>Изменить область</span>
            </button>
          )}

          {isOwner && (
            <button
              type="button"
              className="album-dropdown-item"
              disabled={savingOrder}
              onClick={onSetAvatar}
            >
              <IconAvatar />
              <span>{isAvatar ? 'Убрать с аватарки' : 'Сделать аватаркой'}</span>
            </button>
          )}

          <button
            type="button"
            className="album-dropdown-item"
            disabled={isDownloading}
            onClick={onDownload}
          >
            <IconDownload />
            <span>{isDownloading ? 'Скачиваем...' : 'Скачать'}</span>
          </button>

          <button type="button" className="album-dropdown-item" onClick={onShare}>
            {isCopiedLink ? <IconCheck /> : <IconShare />}
            <span>{isCopiedLink ? 'Ссылка скопирована' : 'Поделиться'}</span>
          </button>

          <button type="button" className="album-dropdown-item" onClick={onCopy}>
            {isCopiedImg ? <IconCheck /> : <IconCopy />}
            <span>{isCopiedImg ? 'Скопировано в буфер' : 'Копировать'}</span>
          </button>

          {isOwner && (
            <>
              <div className="album-dropdown-divider" />
              <button
                type="button"
                className="album-dropdown-item is-danger"
                disabled={savingOrder || isDeleting}
                onClick={onDelete}
              >
                <IconTrash />
                <span>Удалить</span>
              </button>
            </>
          )}
        </div>
      </div>
    </div>,
    themeTarget
  );
}
