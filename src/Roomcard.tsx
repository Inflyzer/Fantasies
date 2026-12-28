import React from 'react';
import { CATEGORIES_META } from './Catalog';
import { buildChatShareUrl } from './Routes';
import { shareLink } from './Share';
import { type ChatRoomItem } from './Roomlist';

interface Props {
  room: ChatRoomItem;
  onOpen: (room: ChatRoomItem) => void;
  onToggleLike: (room: ChatRoomItem) => void;
  onUnsubscribe: (room: ChatRoomItem) => void;
}

export default function Roomcard({ room, onOpen, onToggleLike, onUnsubscribe }: Props) {
  const cat = CATEGORIES_META[room.category];

  return (
    <div className={`fantasy-item chat-room-card ${cat.themeClass}`}>
      <div className="cat-badge-row">
        <span className="cat-badge-pill">
          {cat.icon} {cat.title}
        </span>
      </div>

      <div className="chat-room-top" onClick={() => onOpen(room)}>
        <div className="crumb-pills-list" style={{ justifyContent: 'flex-start' }}>
          {room.isGlobal ? (
            <span className="crumb-subpill">🌐 Общий чат</span>
          ) : (
            room.displayPath.map((w, idx) => (
              <span key={idx} className="crumb-subpill">{w}</span>
            ))
          )}
        </div>
        {room.unreadCount > 0 && <span className="unread-pill">{room.unreadCount}</span>}
      </div>

      <div className="chat-room-preview" onClick={() => onOpen(room)}>
        {room.draftText ? (
          <span className="chat-room-preview-text">
            <span style={{ color: 'var(--t-danger-text)', fontWeight: 700 }}>
              Черновик:{' '}
            </span>
            {room.draftText}
          </span>
        ) : (
          <span className="chat-room-preview-text">{room.lastText}</span>
        )}
        {room.lastTime && <span className="chat-room-time">{room.lastTime}</span>}
      </div>

      <div className="chat-room-footer">
        <button
          type="button"
          className="room-stat-pill"
          onClick={() => onOpen(room)}
        >
          💬 Открыть
        </button>
        {!room.isGlobal && (
          <div className="room-stat-pill" style={{ flex: '0 0 auto' }} title="Уникальные посетители">
            <span>👁️ {room.viewsCount}</span>
          </div>
        )}
        <button
          type="button"
          className={`room-action-btn room-like-btn ${room.likedByMe ? 'liked' : ''}`}
          onClick={() => onToggleLike(room)}
        >
          {room.likedByMe ? '❤️' : '🤍'} {room.likesCount > 0 ? room.likesCount : ''}
        </button>
        {!room.isGlobal && (
          <button
            type="button"
            className="room-action-btn room-share-btn"
            onClick={() =>
              shareLink(buildChatShareUrl(room.category, room.path), room.displayPath.join(' + '))
            }
          >
            ↗
          </button>
        )}
        <button
          type="button"
          className="room-action-btn room-hide-btn"
          onClick={() => onUnsubscribe(room)}
        >
          ✕
        </button>
      </div>
    </div>
  );
}
