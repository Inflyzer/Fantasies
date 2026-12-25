import React, { useState, useEffect, useCallback } from 'react';
import { supabase } from './Db';
import { fetchDirectRooms, hideDirectRoom, type DirectRoomItem } from './DmSend';
import { type ForwardTarget, type PendingForwardBatch } from './ChatTypes';
import { SparkArt } from './Arts';
import DirectChat from './DirectChat';

interface Props {
  currentAuthor: string;
  activePeer: string | null;
  initialForward?: PendingForwardBatch | null;
  onSelectPeer: (peer: string | null) => void;
  onUnreadChanged: () => void;
  onGoHome: () => void;
  onNavigateForward?: (target: ForwardTarget, batch: PendingForwardBatch) => void;
}

export default function DirectRooms({
  currentAuthor,
  activePeer,
  initialForward = null,
  onSelectPeer,
  onUnreadChanged,
  onGoHome,
  onNavigateForward,
}: Props) {
  const [rooms, setRooms] = useState<DirectRoomItem[]>([]);
  const [avatarsMap, setAvatarsMap] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const list = await fetchDirectRooms(currentAuthor);
    setRooms(list);
    setLoading(false);

    if (list.length > 0) {
      const peers = list.map((r) => r.peerAuthor);
      const { data } = await supabase.from('user_avatars').select('author, url').in('author', peers);
      if (data) {
        const next: Record<string, string> = {};
        for (const row of data) {
          if (row.author && row.url) next[row.author.toLowerCase()] = row.url;
        }
        setAvatarsMap(next);
      }
    }
  }, [currentAuthor]);

  useEffect(() => {
    load();
    const channel = supabase
      .channel(`dm_rooms_${currentAuthor}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'direct_messages' }, load)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'direct_reads' }, load)
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [currentAuthor, load]);

  const handleHide = async (e: React.MouseEvent, room: DirectRoomItem) => {
    e.stopPropagation();
    if (!confirm(`Удалить переписку с ${room.peerAuthor} из списка?`)) return;
    setRooms((prev) => prev.filter((r) => r.roomKey !== room.roomKey));
    await hideDirectRoom(room.roomKey, currentAuthor);
    onUnreadChanged();
  };

  if (activePeer) {
    return (
      <DirectChat
        currentAuthor={currentAuthor}
        peerAuthor={activePeer}
        initialForward={initialForward}
        onRead={onUnreadChanged}
        onClose={() => {
          onSelectPeer(null);
          load();
          onUnreadChanged();
        }}
        onGoHome={() => {
          onSelectPeer(null);
          onUnreadChanged();
          onGoHome();
        }}
        onNavigateForward={onNavigateForward}
      />
    );
  }

  return (
    <div className="feed-container">
      <div className="nav-actions">
        <button type="button" className="btn-ghost nav-btn" onClick={onGoHome}>
          ← В главное меню
        </button>
      </div>
      <div className="breadcrumbs">Личные сообщения</div>

      {loading ? (
        <p className="empty-text">Загрузка диалогов...</p>
      ) : rooms.length === 0 ? (
        <p className="empty-text">У тебя пока нет личных сообщений.</p>
      ) : (
        <div className="cards-list">
          {rooms.map((r) => {
            const avatarUrl = avatarsMap[r.peerAuthor.toLowerCase()];
            return (
              <div
                key={r.roomKey}
                className="fantasy-item chat-room-card ptheme-malachite"
                onClick={() => onSelectPeer(r.peerAuthor)}
              >
                <div className="chat-room-top" style={{ gap: 10 }}>
                  <div className={`avatar ${!avatarUrl ? 'is-placeholder' : ''}`} style={{ flexShrink: 0 }}>
                    {avatarUrl ? <img src={avatarUrl} alt={r.peerAuthor} className="avatar-img" /> : <SparkArt />}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                      <b style={{ color: '#fff', fontSize: 15 }}>{r.peerAuthor}</b>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        {r.unreadCount > 0 && <span className="unread-pill">+{r.unreadCount}</span>}
                        {r.lastTime && <span className="chat-room-time">{r.lastTime}</span>}
                      </div>
                    </div>
                    <div className="chat-room-preview" style={{ marginTop: 3 }}>
                      <span
                        className="chat-room-preview-text"
                        style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
                      >
                        {r.lastText}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="room-action-btn room-hide-btn"
                    style={{
                      width: 32,
                      height: 32,
                      flex: '0 0 32px',
                      borderRadius: 10,
                      border: '1px solid var(--t-danger-border)',
                      background: 'var(--t-danger-bg)',
                      color: 'var(--t-danger-text)',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      padding: 0,
                      cursor: 'pointer',
                    }}
                    onClick={(e) => handleHide(e, r)}
                    title="Удалить диалог"
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
                      <line x1="18" y1="6" x2="6" y2="18" />
                      <line x1="6" y1="6" x2="18" y2="18" />
                    </svg>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
