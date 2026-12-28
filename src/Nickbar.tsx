import React, { useEffect, useRef } from 'react';
import { type ProfileThemeId } from './Types';
import { DEFAULT_THEME_NICKS } from './Nicks';
import { IconCheck, IconClose } from './Navicons';

interface Props {
  draftNick: string;
  profileTheme: ProfileThemeId;
  saving: boolean;
  onChange: (val: string) => void;
  onCancel: () => void;
  onConfirm: () => void;
}

export default function Nickbar({
  draftNick,
  profileTheme,
  saving,
  onChange,
  onCancel,
  onConfirm,
}: Props) {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.focus();
    const len = el.value.length;
    el.setSelectionRange(len, len);
  }, []);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      onConfirm();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      onCancel();
    }
  };

  return (
    <>
      <button
        type="button"
        className="btn-ghost profile-sq-btn"
        disabled={saving}
        onClick={onCancel}
        aria-label="Отменить изменение ника"
      >
        <IconClose />
      </button>

      <div className="breadcrumbs profile-top-title is-editing">
        <input
          ref={inputRef}
          type="text"
          name="no_autofill_nick"
          autoComplete="one-time-code"
          autoCorrect="off"
          spellCheck={false}
          data-form-type="other"
          data-lpignore="true"
          data-1p-ignore="true"
          data-bwignore="true"
          className="profile-nick-input"
          value={draftNick}
          maxLength={32}
          disabled={saving}
          placeholder={DEFAULT_THEME_NICKS[profileTheme]}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          aria-label="Ник для текущей темы"
        />
      </div>

      <button
        type="button"
        className="btn-ghost profile-sq-btn is-confirm"
        disabled={saving}
        onClick={onConfirm}
        aria-label="Сохранить ник"
      >
        {saving ? '...' : <IconCheck />}
      </button>
    </>
  );
}
