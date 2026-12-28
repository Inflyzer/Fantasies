import React, { useEffect, useState } from 'react';
import { useHistoryGuard } from './History';

interface Props {
  open: boolean;
  currentLogin: string | null;
  saving: boolean;
  onClose: () => void;
  onSave: (login: string | null) => Promise<boolean>;
}

export default function Loginmodal({
  open,
  currentLogin,
  saving,
  onClose,
  onSave,
}: Props) {
  const [draftLogin, setDraftLogin] = useState(currentLogin || '');
  const [vvBox, setVvBox] = useState<{ top: number; height: number } | null>(null);

  useEffect(() => {
    if (open) setDraftLogin(currentLogin || '');
  }, [open, currentLogin]);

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

  useHistoryGuard(open, '__loginModal', () => {
    onClose();
    return true;
  });

  if (!open) return null;

  const handleClose = () => {
    if (window.history.state?.__loginModal) {
      window.history.back();
      return;
    }
    onClose();
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await onSave(draftLogin);
    if (ok) handleClose();
  };

  const handleClear = async () => {
    const ok = await onSave(null);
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
        autoComplete="off"
        onSubmit={handleSave}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="city-modal-head">
          <h3 className="city-modal-title">Логин для входа</h3>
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
            rows={1}
            name="account_handle_caption"
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            enterKeyHint="done"
            data-form-type="other"
            data-lpignore="true"
            className="input"
            style={{
              marginBottom: 0,
              fontFamily: 'inherit',
              lineHeight: 1.35,
              resize: 'none',
              overflow: 'hidden',
              whiteSpace: 'nowrap',
            }}
            placeholder="Например: slesar_pro"
            value={draftLogin}
            maxLength={20}
            autoFocus
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                if (!saving) {
                  void handleSave(e as unknown as React.FormEvent);
                }
              }
            }}
            onChange={(e) =>
              setDraftLogin(e.target.value.replace(/\r?\n/g, '').replace(/\s+/g, '').slice(0, 20))
            }
          />
          <div className="bio-char-counter">{draftLogin.length} / 20</div>
        </div>

        <button
          type="submit"
          className="btn-pink"
          style={{ padding: '11px', fontSize: 15 }}
          disabled={saving}
        >
          {saving ? 'Сохраняем...' : 'Сохранить'}
        </button>

        {currentLogin && (
          <button
            type="button"
            className="btn-ghost city-clear-btn"
            disabled={saving}
            onClick={handleClear}
          >
            {saving ? 'Сохраняем...' : 'Удалить логин'}
          </button>
        )}
      </form>
    </div>
  );
}
