import React, { useEffect, useState } from 'react';
import { useHistoryGuard } from './History';

interface Props {
  open: boolean;
  initialText: string;
  saving: boolean;
  onClose: () => void;
  onSave: (text: string) => Promise<boolean>;
  onClear: () => Promise<boolean>;
}

export default function Biomodal({
  open,
  initialText,
  saving,
  onClose,
  onSave,
  onClear,
}: Props) {
  const [draftBio, setDraftBio] = useState(initialText);
  const [vvBox, setVvBox] = useState<{ top: number; height: number } | null>(null);

  useEffect(() => {
    if (open) setDraftBio(initialText);
  }, [open, initialText]);

  useEffect(() => {
    if (!open) {
      setVvBox(null);
      return;
    }

    const syncViewport = () => {
      const vv = window.visualViewport;
      if (vv) {
        setVvBox({ top: vv.offsetTop, height: vv.height });
      } else {
        setVvBox({ top: 0, height: window.innerHeight });
      }
    };

    syncViewport();
    const vv = window.visualViewport;
    vv?.addEventListener('resize', syncViewport);
    vv?.addEventListener('scroll', syncViewport);
    window.addEventListener('resize', syncViewport);

    return () => {
      vv?.removeEventListener('resize', syncViewport);
      vv?.removeEventListener('scroll', syncViewport);
      window.removeEventListener('resize', syncViewport);
    };
  }, [open]);

  useHistoryGuard(open, '__bioModal', () => {
    onClose();
    return true;
  });

  if (!open) return null;

  const handleClose = () => {
    if (window.history.state?.__bioModal) {
      window.history.back();
      return;
    }
    onClose();
  };

  const handleSave = async () => {
    const ok = await onSave(draftBio);
    if (ok) handleClose();
  };

  const handleClear = async () => {
    const ok = await onClear();
    if (ok) handleClose();
  };

  return (
    <div
      className="bio-modal-backdrop"
      style={vvBox ? { top: `${vvBox.top}px`, height: `${vvBox.height}px` } : undefined}
      onClick={handleClose}
    >
      <div className="glass-box bio-modal-box" onClick={(e) => e.stopPropagation()}>
        <div className="city-modal-head">
          <h3 className="city-modal-title">О себе</h3>
          <button
            type="button"
            className="city-modal-close"
            onClick={handleClose}
            aria-label="Закрыть"
          >
            ✕
          </button>
        </div>

        <div className="bio-textarea-wrap">
          <textarea
            className="input bio-textarea"
            name="no_autofill_bio"
            autoComplete="one-time-code"
            autoCorrect="off"
            spellCheck={false}
            data-form-type="other"
            data-lpignore="true"
            data-1p-ignore="true"
            data-bwignore="true"
            placeholder="Напиши о себе..."
            value={draftBio}
            maxLength={1000}
            rows={4}
            autoFocus
            onChange={(e) => setDraftBio(e.target.value)}
          />
          <div className="bio-char-counter">{draftBio.length} / 1000</div>
        </div>

        <button
          type="button"
          className="btn-pink"
          style={{ padding: '11px', fontSize: 15 }}
          disabled={saving}
          onClick={handleSave}
        >
          {saving ? 'Сохраняем...' : 'Сохранить'}
        </button>

        {initialText && (
          <button
            type="button"
            className="btn-ghost city-clear-btn"
            disabled={saving}
            onClick={handleClear}
          >
            {saving ? 'Сохраняем...' : 'Очистить'}
          </button>
        )}
      </div>
    </div>
  );
}
