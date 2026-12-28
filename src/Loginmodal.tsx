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
  const [draft, setDraft] = useState(currentLogin || '');

  useEffect(() => {
    if (open) setDraft(currentLogin || '');
  }, [open, currentLogin]);

  useHistoryGuard(open, '__loginModal', () => {
    onClose();
    return true;
  });

  if (!open) return null;

  const handleClose = () => {
    if (saving) return;
    if (window.history.state?.__loginModal) {
      window.history.back();
      return;
    }
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    const clean = draft.trim();
    if (!clean) return;
    const ok = await onSave(clean);
    if (ok) handleClose();
  };

  const handleDelete = async () => {
    if (saving) return;
    if (!confirm('Удалить логин? Входить можно будет только по почте.')) return;
    const ok = await onSave(null);
    if (ok) handleClose();
  };

  return (
    <div className="city-modal-backdrop" onClick={handleClose}>
      <form
        className="glass-box city-modal-box"
        autoComplete="off"
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="city-modal-head">
          <h3 className="city-modal-title">Логин</h3>
          <button
            type="button"
            className="city-modal-close"
            onClick={handleClose}
            aria-label="Закрыть"
          >
            ✕
          </button>
        </div>

        <input
          className="input"
          type="text"
          name="account_handle_caption"
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="none"
          spellCheck={false}
          data-form-type="other"
          data-lpignore="true"
          style={{ marginBottom: 0 }}
          placeholder="От 3 до 20 символов (без @)"
          value={draft}
          maxLength={20}
          autoFocus
          onChange={(e) => setDraft(e.target.value)}
        />

        <button
          type="submit"
          className="btn-pink"
          style={{ padding: '12px', fontSize: 15 }}
          disabled={saving || !draft.trim()}
        >
          {saving ? 'Сохраняем...' : 'Сохранить'}
        </button>

        {currentLogin && (
          <button
            type="button"
            className="btn-ghost city-clear-btn"
            disabled={saving}
            onClick={handleDelete}
          >
            {saving ? 'Удаляем...' : 'Удалить логин'}
          </button>
        )}
      </form>
    </div>
  );
}
