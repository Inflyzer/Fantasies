import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { supabase } from './Db';
import { type Fantasy } from './Edit';
import { buildChatShareUrl, shareLink } from './Link';
import { resolveDisplayWords } from './Stats';
import { fetchMyRooms, type RoomPreview } from './Inbox';
import Chat from './Chat';

interface Props {
  currentAuthor: string;
  fantasies: Fantasy[];
  onUnreadChanged?: () => void;
  onGoHome: () => void;
}

function getRoomKeyFromHash(): string | null {
  const raw = window.location.hash.replace(/^#/, '');
  const p = new URLSearchParams(raw);
  return p.get('v') === 'chats' ? p.get('c') : null;
}

export default function MyChats({ currentAuthor, fantasies, onUnreadChanged, onGoHome }: Props) {
  const [rooms, setRooms] = useState<RoomPreview[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeKey, setActiveKey] = useState<string | null>(getRoomKeyFromHash);
  const [likingKey, setLikingKey] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const loadRooms = useCallback(async () => {
    const list = await fetchMyRooms(currentAuthor, fantasies);
    setRooms(list);
    setLoading(false);
  }, [currentAuthor, fantasies]);

  useEffect(() => {
    setLoading(true);
    loadRooms();
  }, [loadRooms]);

  // Следим за изменением адреса (возврат кнопкой Назад со страницы собеседника или закрытие чата)
  useEffect(() => {
    const syncFromHash = () => {
      const nextKey = getRoomKeyFromHash();
      setActiveKey(nextKey);
      if (nextKey === null) {
        loadRooms();
        onUnreadChanged?.();
      }
    };
    window.addEventListener('popstate', syncFromHash);
    return () => window.removeEventListener('popstate', syncFromHash);
  }, [loadRooms, onUnreadChanged]);

  const openRoom = (comboKey: string) => {
    const base = window.location.pathname + window.location.search;
    window.history.pushState(
      { __inApp: true },
      '',
      `${base}#v=chats&c=${encodeURIComponent(comboKey)}`
    );
    setActiveKey(comboKey);
  };

  const closeRoom = () => {
    if (getRoomKeyFromHash() !== null) {
      window.history.back();
      return;
    }
    setActiveKey(null);
    loadRooms();
    onUnreadChanged?.();
  };

  useEffect(() => {
    const channel = supabase
      .channel(`my_chats_${currentAuthor}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'branch_messages' }, () => loadRooms())
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [currentAuthor, loadRooms]);

  const activeWords = useMemo(() => {
    if (!activeKey || activeKey === '__GLOBAL__') return [];
    const found = rooms.find((r) => r.comboKey === activeKey);
    if (found) return found.words;
    return resolveDisplayWords(activeKey.split('|||').filter(Boolean), fantasies);
  }, [activeKey, rooms, fantasies]);

  const handleToggleLike = async (e: React.MouseEvent, room: RoomPreview) => {
    e.stopPropagation();
    if (room.comboKey === '__GLOBAL__' || likingKey === room.comboKey) return;
    setLikingKey(room.comboKey);

    const nextLiked = !room.isLiked;
    setRooms((prev) =>
      prev.map((r) =>
        r.comboKey === room.comboKey
          ? { ...r, isLiked: nextLiked, likesCount: Math.max(0, r.likesCount + (nextLiked ? 1 : -1)) }
          : r
      )
    );

    if (nextLiked) {
      await supabase.from('branch_likes').upsert([{ combo_key: room.comboKey, author: currentAuthor }]);
    } else {
      await supabase.from('branch_likes').delete().eq('combo_key', room.comboKey).eq('author', currentAuthor);
    }
    setLikingKey(null);
  };

  const handleShareRoom = (e: React.MouseEvent, room: RoomPreview) => {
    e.stopPropagation();
    const url = buildChatShareUrl(room.words);
    const title = room.comboKey === '__GLOBAL__' ? 'Общий чат' : `Чат: ${room.words.join(' + ')}`;
    shareLink(url, title, () => {
      setCopiedKey(room.comboKey);
      setTimeout(() => setCopiedKey((prev) => (prev === room.comboKey ? null : prev)), 2000);
    });
  };

  const handleUnsubscribe = async (e: React.MouseEvent, comboKey: string) => {
    e.stopPropagation();
    if (!confirm('Удалить этот чат из списка «Мои чаты»?')) return;

    const { error } = await supabase.from('chat_subs').delete().eq('combo_key', comboKey).eq('author', currentAuthor);
    if (error) alert('Ошибка: ' + error.message);
    else {
      setRooms((prev) => prev.filter((r) => r.comboKey !== comboKey));
      onUnreadChanged?.();
    }
  };

  if (activeKey !== null) {
    return (
      <Chat
        path={activeWords}
        currentAuthor={currentAuthor}
        onRead={onUnreadChanged}
        onClose={closeRoom}
        onGoHome={() => {
          setActiveKey(null);
          onUnreadChanged?.();
          onGoHome();
        }}
      />
    );
  }

  return (
    <div className="feed-container">
      <div className="breadcrumbs">Мои чаты</div>

      {loading ? (
        <p className="empty-text">Загружаем чаты...</p>
      ) : rooms.length === 0 ? (
        <p className="empty-text">Ты пока не подписан ни на один чат.</p>
      ) : (
        rooms.map((r) => (
          <div
            key={r.comboKey}
            className={`fantasy-item chat-room-card ${r.unreadCount > 0 ? 'has-unread' : ''}`}
            onClick={() => openRoom(r.comboKey)}
          >
            <div className="chat-room-top">
              {r.comboKey === '__GLOBAL__' ? (
                <span className="crumb-subpill final-subpill">Общий чат</span>
              ) : (
                <div className="crumb-pills-list" style={{ justifyContent: 'flex-start' }}>
                  {r.words.map((w, i) => (
                    <span key={i} className="crumb-subpill">{w}</span>
                  ))}
                </div>
              )}
            </div>

            {r.count === 0 ? (
              <div className="chat-room-empty-hint">Сообщений пока нет — напиши первым</div>
            ) : (
              <div className="chat-room-preview">
                <span className="chat-room-preview-text">
                  <b>{r.lastAuthor === currentAuthor ? 'Вы' : r.lastAuthor}:</b> {r.lastText}
                </span>
                <span className="chat-room-time">{r.lastTime}</span>
              </div>
            )}

            <div className="chat-room-footer">
              <div className="room-stat-pill">
                <span>💬 {r.count}</span>
                {r.unreadCount > 0 && <span className="unread-pill">+{r.unreadCount}</span>}
              </div>

              <button
                type="button"
                className="room-action-btn room-hide-btn"
                onClick={(e) => handleUnsubscribe(e, r.comboKey)}
                title="Удалить чат"
              >
                ✕
              </button>

              <button
                type="button"
                className="room-action-btn room-share-btn"
                onClick={(e) => handleShareRoom(e, r)}
                title="Поделиться чатом"
              >
                {copiedKey === r.comboKey ? '✓' : '↗'}
              </button>

              {r.comboKey !== '__GLOBAL__' && (
                <button
                  type="button"
                  className={`room-action-btn room-like-btn ${r.isLiked ? 'liked' : ''}`}
                  onClick={(e) => handleToggleLike(e, r)}
                  disabled={likingKey === r.comboKey}
                  title="Лайкнуть ветку"
                >
                  {r.isLiked ? '❤️' : '🤍'} {r.likesCount}
                </button>
              )}
            </div>
          </div>
        ))
      )}
    </div>
  );
}
