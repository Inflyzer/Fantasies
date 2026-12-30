import React, { useEffect, useState } from 'react';
import { supabase } from './Client';
import { useHistoryGuard } from './History';

interface Props {
  open: boolean;
  currentEmail: string;
  onClose: () => void;
}

export default function Emailmodal({ open, currentEmail, onClose }: Props) {
  const [draftEmail, setDraftEmail] = useState(currentEmail);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState('');
  const [doneMsg, setDoneMsg] = useState('');
  const [vvBox, setVvBox] = useState<{ top: number; height: number } | null>(null);

  useEffect(() => {
    if (open) {
      setDraftEmail(currentEmail);
      setErr('');
      setDoneMsg('');
    }
  }, [open, currentEmail]);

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

  useHistoryGuard(open, '__emailModal', () => {
    onClose();
    return true;
  });

  if (!open) return null;

  const handleClose = () => {
    if (window.history.state?.__emailModal) {
      window.history.back();
      return;
    }
    onClose();
  };

  const handleSave = async () => {
    if (saving) return;
    setErr('');
    setDoneMsg('');

    const clean = draftEmail.trim().toLowerCase();
    if (!clean) return setErr('Введите новую почту');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) {
      return setErr('Введите корректный адрес электронной почты');
    }
    if (clean === currentEmail.trim().toLowerCase()) {
      handleClose();
      return;
    }

    setSaving(true);
    const { error } = await supabase.auth.updateUser({ email: clean });
    setSaving(false);

    if (error) {
      const msg = error.message.toLowerCase();
      if (msg.includes('already') || msg.includes('registered') || msg.includes('exists')) {
        setErr('Эта почта уже занята другим аккаунтом');
      } else if (msg.includes('rate limit') || msg.includes('too many')) {
        setErr('Слишком много попыток. Попробуйте позже');
      } else {
        setErr('Ошибка: ' + error.message);
      }
    } else {
      setDoneMsg('Письмо для подтверждения отправлено на новую почту.');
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
          <h3 className="city-modal-title">Смена почты</h3>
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
          type="email"
          autoComplete="email"
          className="input"
          style={{ marginBottom: 0 }}
          placeholder="Новая почта"
          value={draftEmail}
          autoFocus
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              void handleSave();
            }
          }}
          onChange={(e) => setDraftEmail(e.target.value)}
        />

        {err && <p className="error-text" style={{ margin: 0 }}>{err}</p>}
        {doneMsg && (
          <p style={{ margin: 0, fontSize: 13, color: '#6ee7b7', textAlign: 'center' }}>
            {doneMsg}
          </p>
        )}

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
