import React, { useEffect, useState } from 'react';
import { useHistoryGuard } from './History';

interface Props {
  open: boolean;
  currentLogin: string | null;
  saving: boolean;
  onClose: () => void;
  onSave: (rawLogin: string | null) => Promise<{ ok: boolean; error?: string }>;
}

export default function Loginmodal({
  open,
  currentLogin,
  saving,
  onClose,
  onSave,
}: Props) {
  const [draftLogin, setDraftLogin] = useState(currentLogin || '');
  const [err, setErr] = useState('');

  useEffect(() => {
    if (open) {
      setDraftLogin(currentLogin || '');
      setErr('');
    }
  }, [open, currentLogin]);

  useHistoryGuard(open, '__loginModal', () => {
    if (saving) return false;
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
    setErr('');

    const clean = draftLogin.trim();
    if (!clean) {
      return setErr('Введите логин или нажмите «Удалить логин»');
    }

    const res = await onSave(clean);
    if (!res.ok) {
      if (res.error) setErr(res.error);
      return;
    }
    handleClose();
  };

  const handleRemove = async () => {
    if (saving) return;
    setErr('');
    const res = await onSave(null);
    if (!res.ok) {
      if (res.error) setErr(res.error);
      return;
    }
    handleClose();
  };

  return (
    <div className="city-modal-backdrop" onClick={handleClose}>
      <form
        className="glass-box city-modal-box"
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="city-modal-head">
          <h3 className="city-modal-title">
            {currentLogin ? 'Изменить логин' : 'Добавить логин'}
          </h3>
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
          type="text"
          className="input"
          style={{ marginBottom: 0 }}
          autoComplete="username"
          autoCapitalize="none"
          autoCorrect="off"
          placeholder="Например: master_pro"
          value={draftLogin}
          maxLength={20}
          autoFocus
          onChange={(e) => {
            setDraftLogin(e.target.value);
            if (err) setErr('');
          }}
        />

        {err && (
          <p className="error-text" style={{ marginTop: 0 }}>
            {err}
          </p>
        )}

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
            onClick={handleRemove}
          >
            {saving ? 'Удаляем...' : 'Удалить логин'}
          </button>
        )}
      </form>
    </div>
  );
}
