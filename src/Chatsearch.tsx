import React, { useEffect, useRef } from 'react';

interface Props {
  query: string;
  totalMatches: number;
  activeMatchIndex: number;
  viewMode: 'chat' | 'list';
  onToggleViewMode: () => void;
  onQueryChange: (val: string) => void;
  onPrev: () => void;
  onNext: () => void;
  onClose: () => void;
}

export default function ChatSearchBar({
  query,
  totalMatches,
  activeMatchIndex,
  viewMode,
  onToggleViewMode,
  onQueryChange,
  onPrev,
  onNext,
  onClose,
}: Props) {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, [viewMode]);

  const hasQuery = query.trim().length > 0;
  const counterLabel = !hasQuery
    ? ''
    : totalMatches === 0
    ? '0'
    : viewMode === 'list'
    ? `${totalMatches}`
    : `${activeMatchIndex + 1}/${totalMatches}`;

  return (
    <div className="chat-top-bar">
      <button
        type="button"
        className="btn-ghost chat-sq-btn"
        onClick={onClose}
        aria-label="Закрыть поиск"
      >
        ✕
      </button>

      <button
        type="button"
        className="btn-ghost chat-sq-btn"
        onClick={onToggleViewMode}
        aria-label={viewMode === 'chat' ? 'Показать списком' : 'Показать в чате'}
        title={viewMode === 'chat' ? 'Списком' : 'В чате'}
      >
        {viewMode === 'chat' ? (
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="8" y1="6" x2="21" y2="6" />
            <line x1="8" y1="12" x2="21" y2="12" />
            <line x1="8" y1="18" x2="21" y2="18" />
            <circle cx="4" cy="6" r="1" fill="currentColor" stroke="none" />
            <circle cx="4" cy="12" r="1" fill="currentColor" stroke="none" />
            <circle cx="4" cy="18" r="1" fill="currentColor" stroke="none" />
          </svg>
        ) : (
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
          </svg>
        )}
      </button>

      <div className="chat-search-field">
        <input
          ref={inputRef}
          type="text"
          inputMode="search"
          name="no_autofill_chat_search"
          autoComplete="one-time-code"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck={false}
          enterKeyHint="search"
          data-form-type="other"
          data-lpignore="true"
          data-1p-ignore="true"
          data-bwignore="true"
          className="chat-search-input"
          placeholder="Поиск по сообщениям..."
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
        />
        {counterLabel && <span className="chat-search-counter">{counterLabel}</span>}
      </div>

      {viewMode === 'chat' && (
        <>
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
        </>
      )}
    </div>
  );
}
