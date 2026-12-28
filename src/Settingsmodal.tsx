import React from 'react';
import { type NickDisplayMode } from './Types';
import { useHistoryGuard } from './History';

interface Props {
  open: boolean;
  nickMode: NickDisplayMode;
  currentLogin: string | null;
  currentEmail: string;
  saving: boolean;
  onClose: () => void;
  onSelectMode: (mode: NickDisplayMode) => Promise<boolean>;
  onOpenLogin: () => void;
  onOpenEmail: () => void;
  onOpenPassword: () => void;
  onDeleteAccount: () => void;
}

const MODE_OPTIONS: { id: NickDisplayMode; title: string; desc: string }[] = [
  {
    id: 'category',
    title: 'По категориям',
    desc: 'В каждой категории подставляется ник её темы, в личке — из основной',
  },
  {
    id: 'theme',
    title: 'По выбранной теме',
    desc: 'Везде отображается ник текущей активной темы профиля',
  },
];

export default function Settingsmodal({
  open,
  nickMode,
  currentLogin,
  currentEmail,
  saving,
  onClose,
  onSelectMode,
  onOpenLogin,
  onOpenEmail,
  onOpenPassword,
  onDeleteAccount,
}: Props) {
  useHistoryGuard(open, '__settingsModal', () => {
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

  const handlePick = async (next: NickDisplayMode) => {
    if (next === nickMode) return;
    await onSelectMode(next);
  };

  return (
    <div className="city-modal-backdrop" onClick={handleClose}>
      <div className="glass-box city-modal-box" onClick={(e) => e.stopPropagation()}>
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

        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
            overflowY: 'auto',
            paddingRight: 2,
          }}
        >
          {MODE_OPTIONS.map((opt) => {
            const isSelected = nickMode === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                className={`city-option-btn ${isSelected ? 'is-selected' : ''}`}
                style={{ alignItems: 'flex-start', gap: 10, padding: '11px 12px' }}
                disabled={saving}
                onClick={() => handlePick(opt.id)}
              >
                <div style={{ display: 'flex', flexDirection: 'column', gap: 3, minWidth: 0 }}>
                  <span style={{ fontWeight: 700, fontSize: 14 }}>{opt.title}</span>
                  <span style={{ fontSize: 12, opacity: 0.78, lineHeight: 1.35, fontWeight: 400 }}>
                    {opt.desc}
                  </span>
                </div>
                {isSelected && <span className="city-option-check">✓</span>}
              </button>
            );
          })}

          <div style={{ height: 1, background: 'var(--t-border)', margin: '4px 0' }} />

          <button
            type="button"
            className="city-option-btn"
            style={{ padding: '11px 12px', gap: 10 }}
            onClick={onOpenLogin}
          >
            <span style={{ fontWeight: 700, fontSize: 14 }}>Логин</span>
            <span
              style={{
                fontSize: 13,
                color: currentLogin ? 'var(--t-accent)' : 'var(--t-text)',
                opacity: currentLogin ? 1 : 0.6,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
                maxWidth: 165,
              }}
            >
              {currentLogin || 'Не задан'}
            </span>
          </button>

          <button
            type="button"
            className="city-option-btn"
            style={{ padding: '11px 12px', gap: 10 }}
            onClick={onOpenEmail}
          >
            <span style={{ fontWeight: 700, fontSize: 14 }}>Почта</span>
            <span
              style={{
                fontSize: 13,
                color: 'var(--t-accent)',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
                maxWidth: 165,
              }}
            >
              {currentEmail || '—'}
            </span>
          </button>

          <button
            type="button"
            className="city-option-btn"
            style={{ padding: '11px 12px', gap: 10 }}
            onClick={onOpenPassword}
          >
            <span style={{ fontWeight: 700, fontSize: 14 }}>Пароль</span>
            <span style={{ fontSize: 13, color: 'var(--t-accent)' }}>Изменить</span>
          </button>
        </div>

        <button
          type="button"
          className="btn-ghost city-clear-btn"
          onClick={() => {
            handleClose();
            onDeleteAccount();
          }}
        >
          Удалить аккаунт
        </button>
      </div>
    </div>
  );
}
