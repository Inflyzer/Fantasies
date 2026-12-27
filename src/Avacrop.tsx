import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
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
  const frameRef = useRef<HTMLDivElement>(null);
  const [naturalSize, setNaturalSize] = useState<{ w: number; h: number } | null>(null);
  const [frameSize, setFrameSize] = useState(0);

  useHistoryGuard(Boolean(photo), '__avaCropModal', () => {
    if (saving) return false;
    onCancel();
    return true;
  });

  useEffect(() => {
    setNaturalSize(null);
  }, [photo?.id]);

  useEffect(() => {
    if (!photo) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [photo]);

  useLayoutEffect(() => {
    if (!photo) return;

    const measure = () => {
      if (frameRef.current) {
        setFrameSize(frameRef.current.clientWidth);
      }
    };

    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [photo]);

  if (!photo) return null;

  let imgStyle: React.CSSProperties | undefined;
  if (naturalSize && naturalSize.w > 0 && naturalSize.h > 0 && frameSize > 0) {
    const scale = frameSize / Math.min(naturalSize.w, naturalSize.h);
    imgStyle = {
      width: `${Math.round(naturalSize.w * scale)}px`,
      height: `${Math.round(naturalSize.h * scale)}px`,
    };
  }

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
          style={imgStyle}
          onLoad={(e) => {
            const el = e.currentTarget;
            if (el.naturalWidth > 0 && el.naturalHeight > 0) {
              setNaturalSize({ w: el.naturalWidth, h: el.naturalHeight });
            }
          }}
          draggable={false}
        />
        <div className="avacrop-mask" aria-hidden="true">
          <div ref={frameRef} className="avacrop-frame" />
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
