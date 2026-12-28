import React, { useEffect, useState } from 'react';
import { supabase } from './Client';
import { useHistoryGuard } from './History';

interface Props {
  open: boolean;
  onClose: () => void;
}

export default function Passmodal({ open, onClose }: Props) {
  const [pass, setPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState('');
  const [vvBox, setVvBox] = useState<{ top: number; height: number } | null>(null);

  useEffect(() => {
    if (open) {
      setPass('');
      setConfirmPass('');
      setShowPass(false);
      setErr('');
    }
  }, [open]);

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

  useHistoryGuard(open, '__passModal', () => {
    onClose();
    return true;
  });

  if (!open) return null;

  const handleClose = () => {
    if (window.history.state?.__passModal) {
      window.history.back();
      return;
    }
    onClose();
  };

  const handleSave = async () => {
    if (saving) return;
    setErr('');

    if (pass.length < 6) return setErr('Пароль должен быть от 6 символов');
    if (pass !== confirmPass) return setErr('Пароли не совпадают');

    setSaving(true);
    const { error } = await supabase.auth.updateUser({ password: pass });
    setSaving(false);

    if (error) {
      setErr('Ошибка: ' + error.message);
    } else {
      handleClose();
    }
  };

  return (
    <div
      className="bio-modal-backdrop"
      style={vvBox ? { top: `${vvBox.top}px`, height: `${vvBox.height}px` } : undefined}
      onClick={handleClose}
    >
      <div
        className="glass-box bio-modal-box"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="city-modal-head">
          <h3 className="city-modal-title">Смена пароля</h3>
          <button
            type="button"
            className="city-modal-close"
            onClick={handleClose}
            aria-label="Закрыть"
          >
            ✕
          </button>
        </div>

        <div className="input-wrapper">
          <input
            className="input password-input"
            type={showPass ? 'text' : 'password'}
            autoComplete="new-password"
            placeholder="Новый пароль (от 6 символов)"
            value={pass}
            autoFocus
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                void handleSave();
              }
            }}
            onChange={(e) => setPass(e.target.value)}
          />
          <button
            type="button"
            className="eye-btn"
            onClick={() => setShowPass((p) => !p)}
            aria-label="Показать пароль"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              {showPass ? (
                <>
                  <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                  <circle cx="12" cy="12" r="3" />
                </>
              ) : (
                <>
                  <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                  <line x1="1" y1="1" x2="23" y2="23" />
                </>
              )}
            </svg>
          </button>
        </div>

        <div className="input-wrapper">
          <input
            className="input password-input"
            type={showPass ? 'text' : 'password'}
            autoComplete="new-password"
            placeholder="Повторите новый пароль"
            value={confirmPass}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                void handleSave();
              }
            }}
            onChange={(e) => setConfirmPass(e.target.value)}
          />
        </div>

        {err && <p className="error-text" style={{ margin: 0 }}>{err}</p>}

        <button
          type="button"
          className="btn-pink"
          style={{ padding: '11px', fontSize: 15 }}
          disabled={saving}
          onClick={handleSave}
        >
          {saving ? 'Сохраняем...' : 'Сохранить'}
        </button>
      </div>
    </div>
  );
}
