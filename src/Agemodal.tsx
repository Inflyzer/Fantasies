import React, { useEffect, useMemo, useState } from 'react';
import { useHistoryGuard } from './History';

const MONTHS_LIST: { val: number; label: string }[] = [
  { val: 1, label: 'Январь' },
  { val: 2, label: 'Февраль' },
  { val: 3, label: 'Март' },
  { val: 4, label: 'Апрель' },
  { val: 5, label: 'Май' },
  { val: 6, label: 'Июнь' },
  { val: 7, label: 'Июль' },
  { val: 8, label: 'Август' },
  { val: 9, label: 'Сентябрь' },
  { val: 10, label: 'Октябрь' },
  { val: 11, label: 'Ноябрь' },
  { val: 12, label: 'Декабрь' },
];

function getDaysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate();
}

interface Props {
  open: boolean;
  birthDate: string | null;
  saving: boolean;
  onClose: () => void;
  onSave: (isoDate: string | null) => Promise<boolean>;
}

export default function Agemodal({
  open,
  birthDate,
  saving,
  onClose,
  onSave,
}: Props) {
  const currentYear = new Date().getFullYear();
  const [draftDay, setDraftDay] = useState(15);
  const [draftMonth, setDraftMonth] = useState(6);
  const [draftYear, setDraftYear] = useState(currentYear - 25);

  useEffect(() => {
    if (!open) return;
    if (birthDate) {
      const [y, m, d] = birthDate.split('-').map(Number);
      if (y && m && d) {
        setDraftYear(y);
        setDraftMonth(m);
        setDraftDay(d);
        return;
      }
    }
    setDraftYear(currentYear - 25);
    setDraftMonth(6);
    setDraftDay(15);
  }, [open, birthDate, currentYear]);

  useHistoryGuard(open, '__ageModal', () => {
    onClose();
    return true;
  });

  const yearsList = useMemo(() => {
    const arr: number[] = [];
    for (let y = currentYear - 14; y >= currentYear - 100; y--) {
      arr.push(y);
    }
    return arr;
  }, [currentYear]);

  const maxDays = getDaysInMonth(draftYear, draftMonth);
  const clampedDay = Math.min(draftDay, maxDays);

  const daysList = useMemo(() => {
    const arr: number[] = [];
    for (let d = 1; d <= maxDays; d++) arr.push(d);
    return arr;
  }, [maxDays]);

  if (!open) return null;

  const handleClose = () => {
    if (window.history.state?.__ageModal) {
      window.history.back();
      return;
    }
    onClose();
  };

  const handleSave = async () => {
    const iso = `${draftYear}-${String(draftMonth).padStart(2, '0')}-${String(clampedDay).padStart(2, '0')}`;
    const ok = await onSave(iso);
    if (ok) handleClose();
  };

  const handleClear = async () => {
    const ok = await onSave(null);
    if (ok) handleClose();
  };

  return (
    <div className="city-modal-backdrop" onClick={handleClose}>
      <div className="glass-box city-modal-box" onClick={(e) => e.stopPropagation()}>
        <div className="city-modal-head">
          <h3 className="city-modal-title">Дата рождения</h3>
          <button
            type="button"
            className="city-modal-close"
            onClick={handleClose}
            aria-label="Закрыть"
          >
            ✕
          </button>
        </div>

        <div className="birth-select-row">
          <select
            className="birth-select"
            value={clampedDay}
            onChange={(e) => setDraftDay(Number(e.target.value))}
            aria-label="День"
          >
            {daysList.map((d) => (
              <option key={d} value={d}>
                {String(d).padStart(2, '0')}
              </option>
            ))}
          </select>

          <select
            className="birth-select birth-select-month"
            value={draftMonth}
            onChange={(e) => setDraftMonth(Number(e.target.value))}
            aria-label="Месяц"
          >
            {MONTHS_LIST.map((m) => (
              <option key={m.val} value={m.val}>
                {m.label}
              </option>
            ))}
          </select>

          <select
            className="birth-select"
            value={draftYear}
            onChange={(e) => setDraftYear(Number(e.target.value))}
            aria-label="Год"
          >
            {yearsList.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          className="btn-pink"
          style={{ padding: '12px', fontSize: 15 }}
          disabled={saving}
          onClick={handleSave}
        >
          {saving ? 'Сохраняем...' : 'Сохранить'}
        </button>

        {birthDate && (
          <button
            type="button"
            className="btn-ghost city-clear-btn"
            disabled={saving}
            onClick={handleClear}
          >
            {saving ? 'Сохраняем...' : 'Не указывать'}
          </button>
        )}
      </div>
    </div>
  );
}
