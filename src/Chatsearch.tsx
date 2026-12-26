import React, { useEffect, useRef } from 'react';

interface Props {
  query: string;
  totalMatches: number;
  activeMatchIndex: number;
  onQueryChange: (val: string) => void;
  onPrev: () => void;
  onNext: () => void;
  onClose: () => void;
}

export default function ChatSearchBar({
  query,
  totalMatches,
  activeMatchIndex,
  onQueryChange,
  onPrev,
  onNext,
  onClose,
}: Props) {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const hasQuery = query.trim().length > 0;
  const counterLabel = !hasQuery
    ? ''
    : totalMatches === 0
    ? '0'
    : `${activeMatchIndex + 1}/${totalMatches}`;

  return (
    <div className="chat-top-bar">
      <button
        type="button"
        className="btn-ghost chat-back-btn"
        onClick={onClose}
        aria-label="Закрыть поиск"
      >
        ✕
      </button>

      <div className="chat-search-field">
        <input
          ref={inputRef}
          type="text"
          className="chat-search-input"
          placeholder="Поиск по сообщениям..."
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
        />
        {counterLabel && <span className="chat-search-counter">{counterLabel}</span>}
      </div>

      <button
        type="button"
        className="btn-ghost chat-sq-btn"
        onClick={onPrev}
        disabled={totalMatches === 0}
        aria-label="Предыдущее совпадение"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="18 15 12 9 6 15" />
        </svg>
      </button>

      <button
        type="button"
        className="btn-ghost chat-sq-btn"
        onClick={onNext}
        disabled={totalMatches === 0}
        aria-label="Следующее совпадение"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>
    </div>
  );
}
