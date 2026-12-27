import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { type UserPhoto } from './Types';
import { IconCheck, IconClose } from './Navicons';
import { useHistoryGuard } from './History';

interface Props {
  photo: UserPhoto | null;
  saving?: boolean;
  onCancel: () => void;
  onConfirm: (photo: UserPhoto) => void;
}

export default function AvaCrop({
  photo,
  saving = false,
  onCancel,
  onConfirm,
}: Props) {
  useHistoryGuard(Boolean(photo), '__avaCropModal', () => {
    if (saving) return false;
    onCancel();
    return true;
  });

  useEffect(() => {
    if (!photo) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [photo]);

  if (!photo) return null;

  const handleClose = () => {
    if (saving) return;
    if (window.history.state?.__avaCropModal) {
      window.history.back();
      return;
    }
    onCancel();
  };

  const handleApply = () => {
    if (saving) return;
    if (window.history.state?.__avaCropModal) {
      window.history.back();
    }
    onConfirm(photo);
  };

  const themeTarget = document.querySelector('.page-app') || document.body;

  return createPortal(
    <div className="avacrop-overlay">
      <div className="avacrop-stage">
        <img
          src={photo.url}
          alt=""
          className="avacrop-img"
          draggable={false}
        />
        <div className="avacrop-mask" aria-hidden="true">
          <div className="avacrop-frame" />
        </div>
      </div>

      <div className="avacrop-bar">
        <button
          type="button"
          className="avacrop-btn avacrop-btn-cancel"
          disabled={saving}
          onClick={handleClose}
          aria-label="Отменить"
        >
          <IconClose />
        </button>

        <button
          type="button"
          className="avacrop-btn avacrop-btn-confirm"
          disabled={saving}
          onClick={handleApply}
          aria-label="Сохранить аватарку"
        >
          <IconCheck />
        </button>
      </div>
    </div>,
    themeTarget
  );
}
