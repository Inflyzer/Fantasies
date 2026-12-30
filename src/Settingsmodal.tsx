import React from 'react';
import { useHistoryGuard } from './History';

interface Props {
  open: boolean;
  childOpen?: boolean;
  currentLogin: string | null;
  currentEmail: string;
  onClose: () => void;
  onOpenLogin: () => void;
  onOpenEmail: () => void;
  onOpenPassword: () => void;
  onDeleteAccount: () => void;
}

export default function Settingsmodal({
  open,
  childOpen = false,
  currentLogin,
  currentEmail,
  onClose,
  onOpenLogin,
  onOpenEmail,
  onOpenPassword,
  onDeleteAccount,
}: Props) {
  useHistoryGuard(open && !childOpen, '__settingsModal', () => {
    onClose();
    return true;
  });

  if (!open) return null;

  const handleClose = () => {
    if (window.history.state?.__settingsModal) {
      window.history.back();
      return;
    }
    onClose();
  };

  return (
    <div className="city-modal-backdrop" onClick={handleClose}>
      <div
        className="glass-box city-modal-box"
        style={{ maxHeight: '85dvh', overflowY: 'auto' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="city-modal-head">
          <h3 className="city-modal-title">Настройки</h3>
          <button
            type="button"
            className="city-modal-close"
            onClick={handleClose}
            aria-label="Закрыть"
          >
            ✕
          </button>
        </div>

        <div style={{ fontSize: 12, fontWeight: 700, opacity: 0.72, paddingLeft: 2 }}>
          Вход и безопасность
        </div>

        <div className="gender-options-list">
          <button
            type="button"
            className="city-option-btn"
            style={{ padding: '11px 12px' }}
            onClick={onOpenLogin}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0, textAlign: 'left' }}>
              <span style={{ fontWeight: 700, fontSize: 14 }}>Логин</span>
              <span style={{ fontSize: 12, opacity: 0.78, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {currentLogin || 'Не задан (нажми, чтобы добавить)'}
              </span>
            </div>
            <span style={{ opacity: 0.65, fontSize: 15 }}>›</span>
          </button>

          <button
            type="button"
            className="city-option-btn"
            style={{ padding: '11px 12px' }}
            onClick={onOpenEmail}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0, textAlign: 'left' }}>
              <span style={{ fontWeight: 700, fontSize: 14 }}>Почта</span>
              <span style={{ fontSize: 12, opacity: 0.78, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {currentEmail || 'Не указана'}
              </span>
            </div>
            <span style={{ opacity: 0.65, fontSize: 15 }}>›</span>
          </button>

          <button
            type="button"
            className="city-option-btn"
            style={{ padding: '11px 12px' }}
            onClick={onOpenPassword}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0, textAlign: 'left' }}>
              <span style={{ fontWeight: 700, fontSize: 14 }}>Пароль</span>
              <span style={{ fontSize: 12, opacity: 0.78 }}>Изменить пароль от аккаунта</span>
            </div>
            <span style={{ opacity: 0.65, fontSize: 15 }}>›</span>
          </button>
        </div>

        <button
          type="button"
          className="btn-ghost city-clear-btn"
          style={{ marginTop: 4 }}
          onClick={() => {
            onClose();
            onDeleteAccount();
          }}
        >
          Удалить аккаунт
        </button>
      </div>
    </div>
  );
}
