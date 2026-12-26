import React, { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from './Client';
import { fetchDirectRooms, hideDirectDialog, type DirectRoomItem } from './Dmlist';
import { SparkArt } from './Arts';
import DirectChat from './Dmchat';

interface Props {
  currentAuthor: string;
  initialPeer?: string | null;
  themeClass?: string;
  onSelectPeer?: (peer: string | null) => void;
  onUnreadChanged: () => void;
  onGoHome: () => void;
}

export default function DirectRooms({
  currentAuthor,
  initialPeer = null,
  themeClass = 'ptheme-malachite',
  onSelectPeer,
  onUnreadChanged,
  onGoHome,
}: Props) {
  const [rooms, setRooms] = useState<DirectRoomItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [openPeer, setOpenPeer] = useState<string | null>(initialPeer);
  const reloadTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setOpenPeer(initialPeer ?? null);
  }, [initialPeer]);

  const handleOpenRoom = (peer: string) => {
    setOpenPeer(peer);
    onSelectPeer?.(peer);
  };

  const handleCloseRoom = () => {
    if (window.location.hash.includes('dm=')) {
      window.history.back();
      return;
    }
    setOpenPeer(null);
    onSelectPeer?.(null);
    load();
    onUnreadChanged();
  };

  const load = useCallback(async () => {
    const data = await fetchDirectRooms(currentAuthor);
    setRooms(data);
    setLoading(false);
  }, [currentAuthor]);

  const scheduleLoad = useCallback(() => {
    if (reloadTimerRef.current) window.clearTimeout(reloadTimerRef.current);
    reloadTimerRef.current = window.setTimeout(() => {
      load();
    }, 300);
  }, [load]);

  useEffect(() => {
    load();
    const channel = supabase
      .channel(`dm-rooms-${currentAuthor}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'direct_messages' }, scheduleLoad)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'direct_reads' }, scheduleLoad)
      .subscribe();

    return () => {
      if (reloadTimerRef.current) window.clearTimeout(reloadTimerRef.current);
      supabase.removeChannel(channel);
    };
  }, [currentAuthor, load, scheduleLoad]);

  const handleHide = async (e: React.MouseEvent, room: DirectRoomItem) => {
    e.stopPropagation();
    if (!confirm(`Скрыть диалог с ${room.peerAuthor}?`)) return;
    setRooms((prev) => prev.filter((r) => r.roomKey !== room.roomKey));
    await hideDirectDialog(room.roomKey, currentAuthor);
    onUnreadChanged();
  };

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
        <p className="empty-text">
          У тебя пока нет личных переписок. Напиши кому-нибудь со страницы профиля!
        </p>
      ) : (
        <div className="cards-list">
          {rooms.map((r) => (
            <div
              key={r.roomKey}
              className="fantasy-item chat-room-card"
              onClick={() => handleOpenRoom(r.peerAuthor)}
            >
              <div className="chat-room-top" style={{ justifyContent: 'space-between', gap: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                  <div
                    className={`avatar ${!r.peerAvatar ? 'is-placeholder' : ''}`}
                    style={{ width: 38, height: 38, flexShrink: 0 }}
                  >
                    {r.peerAvatar ? (
                      <img src={r.peerAvatar} alt={r.peerAuthor} className="avatar-img" />
                    ) : (
                      <SparkArt />
                    )}
                  </div>
                  <b
                    style={{
                      fontSize: 15,
                      color: '#fff',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {r.peerAuthor}
                  </b>
                </div>

                {r.unreadCount > 0 && <span className="unread-pill">+{r.unreadCount}</span>}
              </div>

              <div className="chat-room-preview">
                <span className="chat-room-preview-text">{r.lastText}</span>
                {r.lastTime && <span className="chat-room-time">{r.lastTime}</span>}
              </div>

              <div className="chat-room-footer">
                <button
                  type="button"
                  className="room-stat-pill"
                  onClick={() => handleOpenRoom(r.peerAuthor)}
                >
                  💬 Открыть диалог
                </button>
                <button
                  type="button"
                  className="room-action-btn room-hide-btn"
                  onClick={(e) => handleHide(e, r)}
                  title="Скрыть диалог"
                >
                  ✕
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {openPeer !== null && (
        <DirectChat
          currentAuthor={currentAuthor}
          peerAuthor={openPeer}
          themeClass={themeClass}
          onRead={onUnreadChanged}
          onClose={handleCloseRoom}
          onGoHome={() => {
            setOpenPeer(null);
            onSelectPeer?.(null);
            onUnreadChanged();
            onGoHome();
          }}
        />
      )}
    </div>
  );
}
