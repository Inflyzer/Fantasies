import { useState, useEffect, useCallback } from 'react';
import { supabase } from './Db';
import { type Fantasy } from './Edit';
import { isPathPossible } from './Tree';
import { resolveDisplayWords, fetchCardsLikes } from './Stats';
import { shareLink, buildChatShareUrl } from './Link';
import BranchChat from './Chat';

export interface ChatRoomItem {
  comboKey: string;
  path: string[];
  displayPath: string[];
  isGlobal: boolean;
  lastText: string;
  lastTime: string;
  lastTs: string;
  unreadCount: number;
  likesCount: number;
  likedByMe: boolean;
  isValid: boolean;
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

export async function fetchMyRooms(author: string, fantasies: Fantasy[]): Promise<ChatRoomItem[]> {
  const { data: subs } = await supabase
    .from('chat_subs')
    .select('combo_key, last_read_seq')
    .eq('author', author);

  if (!subs || subs.length === 0) return [];

  const keys = subs.map((s) => s.combo_key);

  const [{ data: msgs }, likesMap] = await Promise.all([
    supabase
      .from('branch_messages')
      .select('seq_id, combo_key, author, text, file_type, created_at')
      .in('combo_key', keys)
      .order('seq_id', { ascending: false }),
    fetchCardsLikes(keys, author),
  ]);

  const msgsByKey = new Map<string, any[]>();
  for (const m of msgs || []) {
    const arr = msgsByKey.get(m.combo_key) || [];
    arr.push(m);
    msgsByKey.set(m.combo_key, arr);
  }

  const items: ChatRoomItem[] = subs.map((s: any) => {
    const isGlobal = s.combo_key === '__GLOBAL__';
    const roomMsgs = msgsByKey.get(s.combo_key) || [];
    const lastMsg = roomMsgs[0];
    const lastReadSeq = Number(s.last_read_seq || 0);

    let unreadCount = 0;
    for (const m of roomMsgs) {
      if (Number(m.seq_id || 0) <= lastReadSeq) break;
      if (m.author !== author) unreadCount += 1;
    }

    let lastText = 'Нет сообщений';
    if (lastMsg) {
      if (lastMsg.text && lastMsg.text.trim()) {
        lastText = lastMsg.text.trim();
      } else if (lastMsg.file_type) {
        if (lastMsg.file_type.startsWith('image/')) lastText = '📷 Фото';
        else if (lastMsg.file_type.startsWith('video/')) lastText = '🎬 Видео';
        else if (lastMsg.file_type.startsWith('audio/')) lastText = '🎵 Аудио';
        else lastText = '📎 Файл';
      }
    }

    const likeInfo = likesMap.get(s.combo_key) || { count: 0, liked: false };
    const pathArr = isGlobal ? [] : String(s.combo_key).split('|||').filter(Boolean);

    return {
      comboKey: s.combo_key,
      path: pathArr,
      displayPath: isGlobal ? [] : resolveDisplayWords(pathArr, fantasies),
      isGlobal,
      lastText,
      lastTime: formatRoomTime(lastMsg?.created_at),
      lastTs: lastMsg?.created_at || '',
      unreadCount,
      likesCount: likeInfo.count,
      likedByMe: likeInfo.liked,
      isValid: isGlobal ? true : isPathPossible(fantasies, pathArr),
    };
  });

  items.sort((a, b) => {
    if (a.isGlobal !== b.isGlobal) return a.isGlobal ? -1 : 1;
    return b.lastTs.localeCompare(a.lastTs);
  });

  return items;
}

interface Props {
  currentAuthor: string;
  fantasies: Fantasy[];
  onUnreadChanged: () => void;
  onGoHome: () => void;
}

export default function MyChats({ currentAuthor, fantasies, onUnreadChanged, onGoHome }: Props) {
  const [rooms, setRooms] = useState<ChatRoomItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [openPath, setOpenPath] = useState<string[] | null>(null);

  const load = useCallback(async () => {
    const data = await fetchMyRooms(currentAuthor, fantasies);
    setRooms(data);
    setLoading(false);
  }, [currentAuthor, fantasies]);

  useEffect(() => {
    load();
    const channel = supabase
      .channel(`my-chats-${currentAuthor}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'branch_messages' }, () => load())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'chat_subs', filter: `author=eq.${currentAuthor}` }, () => load())
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [currentAuthor, load]);

  const toggleLike = async (room: ChatRoomItem) => {
    const nextLiked = !room.likedByMe;
    setRooms((prev) =>
      prev.map((r) =>
        r.comboKey === room.comboKey
          ? { ...r, likedByMe: nextLiked, likesCount: Math.max(0, r.likesCount + (nextLiked ? 1 : -1)) }
          : r
      )
    );
    if (nextLiked) {
      await supabase.from('branch_likes').upsert([{ author: currentAuthor, combo_key: room.comboKey }]);
    } else {
      await supabase.from('branch_likes').delete().eq('author', currentAuthor).eq('combo_key', room.comboKey);
    }
  };

  const unsubscribe = async (room: ChatRoomItem) => {
    setRooms((prev) => prev.filter((r) => r.comboKey !== room.comboKey));
    await supabase.from('chat_subs').delete().eq('author', currentAuthor).eq('combo_key', room.comboKey);
    onUnreadChanged();
  };

  return (
    <div className="feed-container">
      <div className="nav-actions">
        <button type="button" className="btn-ghost nav-btn" onClick={onGoHome}>← В главное меню</button>
      </div>
      <div className="breadcrumbs">Мои чаты</div>
      {loading ? (
        <p className="empty-text">Загрузка чатов...</p>
      ) : rooms.length === 0 ? (
        <p className="empty-text">Вы пока не подписаны ни на один чат.</p>
      ) : (
        <div className="cards-list">
          {rooms.map((r) => (
            <div key={r.comboKey} className="fantasy-item chat-room-card">
              <div className="chat-room-top" onClick={() => setOpenPath(r.displayPath)}>
                <div className="crumb-pills-list" style={{ justifyContent: 'flex-start' }}>
                  {r.isGlobal ? (
                    <span className="crumb-subpill">🌐 Общий чат</span>
                  ) : (
                    r.displayPath.map((w, idx) => (
                      <span key={idx} className="crumb-subpill">{w}</span>
                    ))
                  )}
                </div>
                {r.unreadCount > 0 && <span className="unread-pill">+{r.unreadCount}</span>}
              </div>

              <div className="chat-room-preview" onClick={() => setOpenPath(r.displayPath)}>
                <span className="chat-room-preview-text">{r.lastText}</span>
                {r.lastTime && <span className="chat-room-time">{r.lastTime}</span>}
              </div>

              <div className="chat-room-footer">
                <button type="button" className="room-stat-pill" onClick={() => setOpenPath(r.displayPath)}>
                  💬 Открыть
                </button>
                <button
                  type="button"
                  className={`room-action-btn room-like-btn ${r.likedByMe ? 'liked' : ''}`}
                  onClick={() => toggleLike(r)}
                >
                  {r.likedByMe ? '❤️' : '🤍'} {r.likesCount > 0 ? r.likesCount : ''}
                </button>
                {!r.isGlobal && (
                  <button
                    type="button"
                    className="room-action-btn room-share-btn"
                    onClick={() => shareLink(buildChatShareUrl(r.path), r.displayPath.join(' + '))}
                  >
                    ↗
                  </button>
                )}
                <button type="button" className="room-action-btn room-hide-btn" onClick={() => unsubscribe(r)}>
                  ✕
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {openPath !== null && (
        <BranchChat
          path={openPath}
          currentAuthor={currentAuthor}
          onRead={onUnreadChanged}
          onClose={() => {
            setOpenPath(null);
            load();
            onUnreadChanged();
          }}
          onGoHome={() => {
            setOpenPath(null);
            onUnreadChanged();
            onGoHome();
          }}
        />
      )}
    </div>
  );
}
