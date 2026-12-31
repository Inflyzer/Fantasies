import React, { useEffect, useMemo, useState } from 'react';
import { CITIES_LIST } from './Cities';
import { useHistoryGuard } from './History';

interface Props {
  open: boolean;
  currentCity: string | null;
  saving: boolean;
  onClose: () => void;
  onSelect: (city: string | null) => Promise<boolean>;
}

export default function Citymodal({
  open,
  currentCity,
  saving,
  onClose,
  onSelect,
}: Props) {
  const [cityQuery, setCityQuery] = useState('');

  useEffect(() => {
    if (open) setCityQuery('');
  }, [open]);

  useHistoryGuard(open, '__cityPicker', () => {
    onClose();
    return true;
  });

  const filteredCities = useMemo(() => {
    const q = cityQuery.trim().toLowerCase();
    if (!q) return CITIES_LIST;
    return CITIES_LIST.filter((c) => c.toLowerCase().includes(q));
  }, [cityQuery]);

  if (!open) return null;

  const handleClose = () => {
    if (window.history.state?.__cityPicker) {
      window.history.back();
      return;
    }
    onClose();
  };

  const handlePick = async (selected: string | null) => {
    const ok = await onSelect(selected);
    if (ok) handleClose();
  };

  return (
    <div className="city-modal-backdrop" onClick={handleClose}>
      <div className="glass-box city-modal-box" onClick={(e) => e.stopPropagation()}>
        <div className="city-modal-head">
          <h3 className="city-modal-title">Выбор города</h3>
          <button
            type="button"
            className="city-modal-close"
            onClick={handleClose}
            aria-label="Закрыть"
          >
            ✕
          </button>
        </div>

        <div className="search-box">
          <textarea
            rows={1}
            name="town_filter_phrase"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="search"
            data-form-type="other"
            data-lpignore="true"
            className="input search-input"
            placeholder="Поиск города..."
            value={cityQuery}
            onKeyDown={(e) => {
              if (e.key === 'Enter') e.preventDefault();
            }}
            onChange={(e) => setCityQuery(e.target.value.replace(/\r?\n/g, ' '))}
            autoFocus
          />
          {cityQuery && (
            <button
              type="button"
              className="search-clear-btn"
              onClick={() => setCityQuery('')}
              aria-label="Очистить поиск"
            >
              ×
            </button>
          )}
        </div>

        <div className="city-list-scroll">
          {filteredCities.length === 0 ? (
            <p className="empty-text" style={{ margin: '14px 0', fontSize: 13 }}>
              Город не найден
            </p>
          ) : (
            filteredCities.map((item) => {
              const isSelected = currentCity === item;
              return (
                <button
                  key={item}
                  type="button"
                  className={`city-option-btn ${isSelected ? 'is-selected' : ''}`}
                  disabled={saving}
                  onClick={() => handlePick(item)}
                >
                  <span>{item}</span>
                  {isSelected && <span className="city-option-check">✓</span>}
                </button>
              );
            })
          )}
        </div>

        {currentCity && (
          <button
            type="button"
            className="btn-ghost city-clear-btn"
            disabled={saving}
            onClick={() => handlePick(null)}
          >
            {saving ? 'Сохраняем...' : 'Убрать город'}
          </button>
        )}
      </div>
    </div>
  );
}
