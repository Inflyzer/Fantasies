import React, { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from './Client';
import { fetchDirectRooms, type DirectRoomItem } from './Dmlist';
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

  return (
    <div className="direct-page-wrap">
      {loading ? (
        <p className="empty-text" style={{ margin: 'auto' }}>Загрузка...</p>
      ) : rooms.length === 0 ? (
        <p className="empty-text" style={{ margin: 'auto' }}>Пока пусто</p>
      ) : (
        <div className="direct-rooms-list">
          {rooms.map((r) => (
            <div
              key={r.roomKey}
              className="fantasy-item chat-room-card direct-room-card"
              onClick={() => handleOpenRoom(r.peerAuthor)}
            >
              <div className="chat-room-top" style={{ justifyContent: 'space-between', gap: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                  <div
                    className={`avatar ${!r.peerAvatar ? 'is-placeholder' : ''}`}
                    style={{ width: 38, height: 38, flexShrink: 0, borderRadius: 12 }}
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

                {r.unreadCount > 0 && <span className="unread-pill">{r.unreadCount}</span>}
              </div>

              <div className="chat-room-preview">
                <span className="chat-room-preview-text">{r.lastText}</span>
                {r.lastTime && <span className="chat-room-time">{r.lastTime}</span>}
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
