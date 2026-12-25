import React, { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from './Db';
import { hideDirectDialog } from './DmSend';
import { SparkArt } from './Arts';
import DirectChat from './DirectChat';

export interface DirectRoomItem {
  roomKey: string;
  peerAuthor: string;
  peerAvatar: string | null;
  lastText: string;
  lastTime: string;
  lastTs: string;
  unreadCount: number;
}

function formatRoomTime(iso?: string) {
  if (!iso) return '';
  const d = new Date(iso);
  const now = new Date();
  if (
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate()
  ) {
    return d.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
  }
  return d.toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit' });
}

async function fetchDirectRooms(currentAuthor: string): Promise<DirectRoomItem[]> {
  const { data: reads } = await supabase
    .from('direct_reads')
    .select('room_key, last_read_seq, hidden')
    .ilike('author', currentAuthor);

  const readMap = new Map<string, { seq: number; hidden: boolean }>();
  for (const r of reads || []) {
    readMap.set(String(r.room_key), {
      seq: Number(r.last_read_seq || 0),
      hidden: Boolean(r.hidden),
    });
  }

  const { data: recentRows } = await supabase
    .from('direct_messages')
    .select('room_key, seq_id, sender, recipient, text, file_type, created_at')
    .or(`sender.ilike.${currentAuthor},recipient.ilike.${currentAuthor}`)
    .order('seq_id', { ascending: false })
    .limit(400);

  if (!recentRows || recentRows.length === 0) return [];

  const latestByRoom = new Map<string, any>();
  for (const m of recentRows as any[]) {
    const rk = String(m.room_key);
    if (!latestByRoom.has(rk)) {
      latestByRoom.set(rk, m);
    }
  }

  const visibleRoomKeys = Array.from(latestByRoom.keys()).filter(
    (rk) => !readMap.get(rk)?.hidden
  );

  if (visibleRoomKeys.length === 0) return [];

  const minReadSeq = visibleRoomKeys.reduce(
    (min, rk) => Math.min(min, readMap.get(rk)?.seq || 0),
    Infinity
  );

  const { data: unreadRows } = await supabase
    .from('direct_messages')
    .select('room_key, seq_id')
    .in('room_key', visibleRoomKeys)
    .ilike('recipient', currentAuthor)
    .gt('seq_id', Number.isFinite(minReadSeq) ? minReadSeq : 0);

  const unreadCountMap = new Map<string, number>();
  for (const m of unreadRows || []) {
    const rk = String(m.room_key);
    const lastRead = readMap.get(rk)?.seq || 0;
    if (Number(m.seq_id || 0) > lastRead) {
      unreadCountMap.set(rk, (unreadCountMap.get(rk) || 0) + 1);
    }
  }

  const peerNames = new Set<string>();
  const rawRooms: {
    roomKey: string;
    peerAuthor: string;
    lastMsg: any;
    unreadCount: number;
  }[] = [];

  for (const rk of visibleRoomKeys) {
    const lastMsg = latestByRoom.get(rk);
    const isMeSender =
      String(lastMsg.sender || '').toLowerCase() === currentAuthor.toLowerCase();
    const peerAuthor = isMeSender ? String(lastMsg.recipient) : String(lastMsg.sender);
    peerNames.add(peerAuthor);

    rawRooms.push({
      roomKey: rk,
      peerAuthor,
      lastMsg,
      unreadCount: unreadCountMap.get(rk) || 0,
    });
  }

  const avatarsMap: Record<string, string> = {};
  if (peerNames.size > 0) {
    const { data: avatars } = await supabase
      .from('user_avatars')
      .select('author, url')
      .in('author', Array.from(peerNames));

    for (const row of avatars || []) {
      if (row.author && row.url) {
        avatarsMap[String(row.author).toLowerCase()] = row.url;
      }
    }
  }

  const items: DirectRoomItem[] = rawRooms.map((r) => {
    const lastMsg = r.lastMsg;
    let lastText = 'Нет сообщений';
    if (lastMsg) {
      const prefix =
        String(lastMsg.sender || '').toLowerCase() === currentAuthor.toLowerCase() ? 'Вы: ' : '';
      if (lastMsg.text && lastMsg.text.trim()) {
        lastText = prefix + lastMsg.text.trim();
      } else if (lastMsg.file_type) {
        if (lastMsg.file_type.startsWith('image/')) lastText = prefix + '📷 Фото';
        else if (lastMsg.file_type.startsWith('video/')) lastText = prefix + '🎬 Видео';
        else if (lastMsg.file_type.startsWith('audio/')) lastText = prefix + '🎵 Аудио';
        else lastText = prefix + '📎 Файл';
      }
    }

    return {
      roomKey: r.roomKey,
      peerAuthor: r.peerAuthor,
      peerAvatar: avatarsMap[r.peerAuthor.toLowerCase()] || null,
      lastText,
      lastTime: formatRoomTime(lastMsg?.created_at),
      lastTs: lastMsg?.created_at || '',
      unreadCount: r.unreadCount,
    };
  });

  items.sort((a, b) => b.lastTs.localeCompare(a.lastTs));
  return items;
}

interface Props {
  currentAuthor: string;
  initialPeer?: string | null;
  themeClass?: string;
  onUnreadChanged: () => void;
  onGoHome: () => void;
}

export default function DirectRooms({
  currentAuthor,
  initialPeer = null,
  themeClass = 'ptheme-malachite',
  onUnreadChanged,
  onGoHome,
}: Props) {
  const [rooms, setRooms] = useState<DirectRoomItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [openPeer, setOpenPeer] = useState<string | null>(initialPeer);
  const reloadTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (initialPeer) setOpenPeer(initialPeer);
  }, [initialPeer]);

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
              onClick={() => setOpenPeer(r.peerAuthor)}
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
                  onClick={() => setOpenPeer(r.peerAuthor)}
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
          onClose={() => {
            setOpenPeer(null);
            load();
            onUnreadChanged();
          }}
          onGoHome={() => {
            setOpenPeer(null);
            onUnreadChanged();
            onGoHome();
          }}
        />
      )}
    </div>
  );
}
