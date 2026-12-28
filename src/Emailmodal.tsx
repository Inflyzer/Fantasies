import React, { useEffect, useState } from 'react';
import { supabase } from './Client';
import { useHistoryGuard } from './History';

interface Props {
  open: boolean;
  currentEmail: string;
  onClose: () => void;
  onUpdated: (nextEmail: string) => void;
}

export default function Emailmodal({
  open,
  currentEmail,
  onClose,
  onUpdated,
}: Props) {
  const [newEmail, setNewEmail] = useState('');
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState('');
  const [info, setInfo] = useState('');

  useEffect(() => {
    if (open) {
      setNewEmail(currentEmail);
      setErr('');
      setInfo('');
      setSaving(false);
    }
  }, [open, currentEmail]);

  useHistoryGuard(open, '__emailModal', () => {
    if (saving) return false;
    onClose();
    return true;
  });

  if (!open) return null;

  const handleClose = () => {
    if (saving) return;
    if (window.history.state?.__emailModal) {
      window.history.back();
      return;
    }
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setErr('');
    setInfo('');

    const clean = newEmail.trim().toLowerCase();
    if (!clean) return setErr('Введите адрес почты');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) {
      return setErr('Введите корректный адрес электронной почты');
    }
    if (clean === currentEmail.trim().toLowerCase()) {
      handleClose();
      return;
    }

    setSaving(true);
    const { data, error } = await supabase.auth.updateUser({ email: clean });
    setSaving(false);

    if (error) {
      const msg = error.message.toLowerCase();
      if (msg.includes('already') || msg.includes('registered')) {
        setErr('Эта почта уже привязана к другому аккаунту');
      } else if (msg.includes('rate limit') || msg.includes('too many')) {
        setErr('Слишком много попыток. Попробуйте позже');
      } else {
        setErr('Ошибка: ' + error.message);
      }
      return;
    }

    if (data?.user?.email && data.user.email.toLowerCase() === clean) {
      onUpdated(clean);
      handleClose();
    } else {
      setInfo('Письмо для подтверждения отправлено на новую почту. Перейдите по ссылке в письме.');
    }
  };

  return (
    <div className="city-modal-backdrop" onClick={handleClose}>
      <form
        className="glass-box city-modal-box"
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="city-modal-head">
          <h3 className="city-modal-title">Изменить почту</h3>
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
          className="input"
          style={{ marginBottom: 0 }}
          autoComplete="email"
          autoCapitalize="none"
          placeholder="Новая почта"
          value={newEmail}
          autoFocus
          onChange={(e) => {
            setNewEmail(e.target.value);
            if (err) setErr('');
          }}
        />

        {err && (
          <p className="error-text" style={{ marginTop: 0 }}>
            {err}
          </p>
        )}

        {info && (
          <p
            style={{
              margin: 0,
              fontSize: 13,
              lineHeight: 1.4,
              color: 'var(--t-accent)',
              textAlign: 'center',
            }}
          >
            {info}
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
      </form>
    </div>
  );
}
