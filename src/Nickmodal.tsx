import React, { useEffect, useState } from 'react';
import { useHistoryGuard } from './History';

interface Props {
  open: boolean;
  initialNick: string;
  defaultNick: string;
  saving: boolean;
  onClose: () => void;
  onSave: (text: string) => Promise<boolean>;
}

export default function Nickmodal({
  open,
  initialNick,
  defaultNick,
  saving,
  onClose,
  onSave,
}: Props) {
  const [draftNick, setDraftNick] = useState(initialNick);
  const [vvBox, setVvBox] = useState<{ top: number; height: number } | null>(null);

  useEffect(() => {
    if (open) setDraftNick(initialNick);
  }, [open, initialNick]);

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

  useHistoryGuard(open, '__nickModal', () => {
    onClose();
    return true;
  });

  if (!open) return null;

  const handleClose = () => {
    if (window.history.state?.__nickModal) {
      window.history.back();
      return;
    }
    onClose();
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await onSave(draftNick);
    if (ok) handleClose();
  };

  return (
    <div
      className="bio-modal-backdrop"
      style={vvBox ? { top: `${vvBox.top}px`, height: `${vvBox.height}px` } : undefined}
      onClick={handleClose}
    >
      <form
        className="glass-box bio-modal-box"
        onSubmit={handleSave}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="city-modal-head">
          <h3 className="city-modal-title">Ник для темы</h3>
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
          <input
            type="text"
            className="input"
            style={{ marginBottom: 0 }}
            placeholder={defaultNick}
            value={draftNick}
            maxLength={32}
            autoFocus
            onChange={(e) => setDraftNick(e.target.value)}
          />
          <div className="bio-char-counter">{draftNick.length} / 32</div>
        </div>

        <button
          type="submit"
          className="btn-pink"
          style={{ padding: '11px', fontSize: 15 }}
          disabled={saving}
        >
          {saving ? 'Сохраняем...' : 'Сохранить'}
        </button>
      </form>
    </div>
  );
}
