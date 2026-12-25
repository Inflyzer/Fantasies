import React, { useRef } from 'react';
import { SparkArt } from './Arts';
import { MsgFile } from './Attach';
import { type ChatMessage, getMsgAttachments } from './ChatTypes';

interface Props {
  msg: ChatMessage;
  isMine: boolean;
  avatarUrl?: string;
  selectMode: boolean;
  selected: boolean;
  highlighted: boolean;
  onShortClick: (m: ChatMessage, x: number, y: number) => void;
  onLongPress: (m: ChatMessage) => void;
  onJumpToQuote: (id: string) => void;
  onOpenAuthor?: (author: string) => void;
}

function formatTime(iso: string) {
  if (!iso) return '';
  const d = new Date(iso);
  return d.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
}

export default function MsgItem({
  msg,
  isMine,
  avatarUrl,
  selectMode,
  selected,
  highlighted,
  onShortClick,
  onLongPress,
  onJumpToQuote,
  onOpenAuthor,
}: Props) {
  const timerRef = useRef<number | null>(null);
  const longFiredRef = useRef(false);
  const posRef = useRef({ x: 0, y: 0 });

  const startHold = (x: number, y: number) => {
    longFiredRef.current = false;
    posRef.current = { x, y };
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      longFiredRef.current = true;
      try {
        navigator.vibrate?.(45);
      } catch {}
      onLongPress(msg);
    }, 360);
  };

  const cancelHold = () => {
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  const handleClick = (e: React.MouseEvent) => {
    if (longFiredRef.current) {
      longFiredRef.current = false;
      return;
    }
    const x = e.clientX || posRef.current.x || window.innerWidth / 2;
    const y = e.clientY || posRef.current.y || window.innerHeight / 2;
    onShortClick(msg, x, y);
  };

  const files = getMsgAttachments(msg);
  const quotes = Array.isArray(msg.quotes) ? msg.quotes : [];

  const bubble = (
    <div
      id={`msg-${msg.id}`}
      className={`chat-msg chat-msg-bubble ${isMine ? 'mine' : ''} ${highlighted ? 'chat-msg-highlight' : ''}`}
      onTouchStart={(e) => startHold(e.touches[0].clientX, e.touches[0].clientY)}
      onTouchEnd={cancelHold}
      onTouchMove={cancelHold}
      onMouseDown={(e) => e.button === 0 && startHold(e.clientX, e.clientY)}
      onMouseUp={cancelHold}
      onMouseLeave={cancelHold}
      onClick={handleClick}
    >
      {msg.forwarded_from && (
        <div className="chat-fwd-badge">↪ Переслано от {msg.forwarded_from}</div>
      )}

      {!isMine && (
        <div
          className="chat-msg-author clickable"
          onClick={(e) => {
            if (!selectMode && onOpenAuthor) {
              e.stopPropagation();
              onOpenAuthor(msg.author);
            }
          }}
        >
          {msg.author}
        </div>
      )}

      {quotes.length > 0 && (
        <div className="chat-quotes-box">
          {quotes.map((q, idx) => (
            <div
              key={`${q.id}-${idx}`}
              className="chat-quote-line"
              onClick={(e) => {
                if (!selectMode) {
                  e.stopPropagation();
                  onJumpToQuote(q.id);
                }
              }}
            >
              <span className="chat-quote-author">{q.author}:</span>
              <span className="chat-quote-text">{q.text}</span>
            </div>
          ))}
        </div>
      )}

      {files.map((f, i) => (
        <MsgFile key={i} file={f} onPreview={() => {}} />
      ))}

      {msg.text && <div className="chat-msg-text">{msg.text}</div>}

      <div className="chat-msg-footer">
        <span className="chat-msg-time">{formatTime(msg.created_at)}</span>
      </div>
    </div>
  );

  return (
    <div
      className={`chat-msg-row-wrap ${isMine ? 'is-mine' : ''} ${selected ? 'is-selected' : ''}`}
      onClick={() => selectMode && onShortClick(msg, 0, 0)}
    >
      {selectMode && (
        <span className={`chat-select-check ${selected ? 'checked' : ''}`}>
          {selected ? '✓' : ''}
        </span>
      )}

      {isMine ? (
        bubble
      ) : (
        <div className="chat-msg-row">
          <button
            type="button"
            className={`chat-msg-avatar ${!avatarUrl ? 'is-placeholder' : ''}`}
            onClick={(e) => {
              if (!selectMode && onOpenAuthor) {
                e.stopPropagation();
                onOpenAuthor(msg.author);
              }
            }}
          >
            {avatarUrl ? <img src={avatarUrl} alt={msg.author} /> : <SparkArt />}
          </button>
          {bubble}
        </div>
      )}
    </div>
  );
}
