import React from 'react';
import { type UserGender } from './Types';
import { useHistoryGuard } from './History';

const GENDER_OPTIONS: { id: UserGender; emoji: string; label: string }[] = [
  { id: 'male', emoji: '♂️', label: 'Мужчина' },
  { id: 'female', emoji: '♀️', label: 'Женщина' },
];

interface Props {
  open: boolean;
  currentGender: UserGender | null;
  saving: boolean;
  onClose: () => void;
  onSelect: (gender: UserGender | null) => Promise<boolean>;
}

export default function Gendermodal({
  open,
  currentGender,
  saving,
  onClose,
  onSelect,
}: Props) {
  useHistoryGuard(open, '__genderPicker', () => {
    onClose();
    return true;
  });

  if (!open) return null;

  const handleClose = () => {
    if (window.history.state?.__genderPicker) {
      window.history.back();
      return;
    }
    onClose();
  };

  const handlePick = async (selected: UserGender | null) => {
    const ok = await onSelect(selected);
    if (ok) handleClose();
  };

  return (
    <div className="city-modal-backdrop" onClick={handleClose}>
      <div className="glass-box city-modal-box" onClick={(e) => e.stopPropagation()}>
        <div className="city-modal-head">
          <h3 className="city-modal-title">Выбор пола</h3>
          <button
            type="button"
            className="city-modal-close"
            onClick={handleClose}
            aria-label="Закрыть"
          >
            ✕
          </button>
        </div>

        <div className="gender-options-list">
          {GENDER_OPTIONS.map((opt) => {
            const isSelected = currentGender === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                className={`city-option-btn ${isSelected ? 'is-selected' : ''}`}
                disabled={saving}
                onClick={() => handlePick(opt.id)}
              >
                <span className="gender-option-left">
                  <span className="gender-option-emoji">{opt.emoji}</span>
                  <span>{opt.label}</span>
                </span>
                {isSelected && <span className="city-option-check">✓</span>}
              </button>
            );
          })}
        </div>

        {currentGender && (
          <button
            type="button"
            className="btn-ghost city-clear-btn"
            disabled={saving}
            onClick={() => handlePick(null)}
          >
            {saving ? 'Сохраняем...' : 'Не указывать'}
          </button>
        )}
      </div>
    </div>
  );
}
