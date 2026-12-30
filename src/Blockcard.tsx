import React, { useRef, useState } from 'react';
import { countWords } from './Order';
import { IconTrash } from './Acticons';
import { IconCheck } from './Navicons';

interface Props {
  text: string;
  floorIdx: number;
  blockIdx: number;
  limit: number;
  canDelete: boolean;
  onSelectFloor: () => void;
  onChange: (rawValue: string) => void;
  onDelete: () => void;
}

export default function Blockcard({
  text,
  floorIdx,
  blockIdx,
  limit,
  canDelete,
  onSelectFloor,
  onChange,
  onDelete,
}: Props) {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const [focused, setFocused] = useState(false);

  const handleDismissKeyboard = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (textareaRef.current) {
      textareaRef.current.blur();
    } else if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    setFocused(false);
  };

  return (
    <div
      className={`block-card ${text.length > 25 ? 'long-text' : ''}`}
      onClick={() => textareaRef.current?.focus()}
    >
      <textarea
        ref={textareaRef}
        className="block-card-textarea"
        name={`step_item_body_${floorIdx}_${blockIdx}`}
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        data-form-type="other"
        data-lpignore="true"
        rows={Math.max(
          1,
          text.split(String.fromCharCode(10)).length,
          Math.ceil(text.length / 26)
        )}
        placeholder={`Новый блок (до ${limit} слов)`}
        value={text}
        onFocus={() => {
          setFocused(true);
          onSelectFloor();
        }}
        onBlur={() => setFocused(false)}
        onChange={(e) => onChange(e.target.value)}
      />

      <div
        className="block-card-footer"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          className="block-footer-cell block-footer-del"
          disabled={!canDelete}
          onClick={() => {
            if (canDelete) onDelete();
          }}
          aria-label="Удалить блок"
          title="Удалить блок"
        >
          <IconTrash />
        </button>

        <div className="block-footer-cell block-footer-count">
          {countWords(text)} / {limit}
        </div>

        <button
          type="button"
          className="block-footer-cell block-footer-done"
          disabled={!focused}
          onMouseDown={(e) => e.preventDefault()}
          onClick={handleDismissKeyboard}
          aria-label="Готово"
          title="Скрыть клавиатуру"
        >
          <IconCheck />
        </button>
      </div>
    </div>
  );
}
