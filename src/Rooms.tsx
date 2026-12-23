import { useState, useEffect, useCallback } from 'react';
import { supabase } from './Db';
import { type Fantasy } from './Edit';
import { isPathPossible } from './Tree';
import { resolveDisplayWords } from './Stats';
import { shareLink, buildChatShareUrl } from './Link';
import BranchChat from './Chat';

export interface ChatRoomItem {
  comboKey: string;
  path: string[];
  displayPath: string[];
  isGlobal: boolean;
  lastText: string;
  lastTime: string;
  unreadCount: number;
  likesCount: number;
  likedByMe: boolean;
  isValid: boolean;
}

export async function fetchMyRooms(author: string, fantasies: Fantasy[]): Promise<ChatRoomItem[]> {
  const { data: subs } = await supabase
    .from('chat_subs')
    .select('combo_key, last_read_seq')
    .eq('author', author);

  if (!subs || subs.length === 0) return [];

  const keys = subs.map((s) => s.combo_key);

  const [{ data: msgs }, { data: likes }] = await Promise.all([
    supabase
      .from('branch_messages')
      .select('seq_id, combo_key, text, file_type, created_at')
      .in('combo_key', keys)
      .order('seq_id', { ascending: false }),
    supabase.from('branch_likes').select('combo_key, author').in('combo_key', keys)
  ]);

  const likesMap = new Map<string, { count: number; liked: boolean }>();
  (likes || []).forEach((l: any) => {
    const cur = likesMap.get(l.combo_key) || { count: 0, liked: false };
    cur.count += 1;
    if (l.author === author) cur.liked = true;
    likesMap.set(l.combo_key, cur);
  });

  const msgsByKey = new Map<string, any[]>();
  (msgs || []).forEach((m: any) => {
    const arr = msgsByKey.get(m.combo_key) || [];
    arr.push(m);
    msgsByKey.set(m.combo_key, arr);
  });

  const items: ChatRoomItem[] = subs.map((s: any) => {
    const isGlobal = s.combo_key === '__GLOBAL__';
    const roomMsgs = msgsByKey.get(s.combo_key) || [];
    const lastMsg = roomMsgs[0];
    const lastReadSeq = Number(s.last_read_seq || 0);

    let unreadCount = 0;
    for (const m of roomMsgs) {
      if (Number(m.seq_id || 0) > lastReadSeq) unreadCount += 1;
      else break;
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
      lastTime: lastMsg?.created_at || '',
      unreadCount,
      likesCount: likeInfo.count,
      likedByMe: likeInfo.liked,
      isValid: isGlobal ? true : isPathPossible(fantasies, pathArr)
    };
  });

  items.sort((a, b) => {
    if (a.isGlobal !== b.isGlobal) return a.isGlobal ? -1 : 1;
    return (b.lastTime || '').localeCompare(a.lastTime || '');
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
    setRooms((prev) =>
      prev.map((r) =>
        r.comboKey === room.comboKey
          ? { ...r, likedByMe: !r.likedByMe, likesCount: r.likedByMe ? r.likesCount - 1 : r.likesCount + 1 }
          : r
      )
    );
    if (room.likedByMe) {
      await supabase.from('branch_likes').delete().eq('author', currentAuthor).eq('combo_key', room.comboKey);
    } else {
      await supabase.from('branch_likes').insert({ author: currentAuthor, combo_key: room.comboKey });
    }
  };

  const unsubscribe = async (room: ChatRoomItem) => {
    setRooms((prev) => prev.filter((r) => r.comboKey !== room.comboKey));
    await supabase.from('chat_subs').delete().eq('author', currentAuthor).eq('combo_key', room.comboKey);
    onUnreadChanged();
  };

  return (
    <div className="feed-container">
      <div className="feed-top-nav">
        <button className="btn-back" onClick={onGoHome}>← В меню</button>
      </div>
      <h2 className="manage-title">Мои чаты</h2>
      {loading ? (
        <div className="empty-state">Загрузка чатов...</div>
      ) : rooms.length === 0 ? (
        <div className="empty-state">Вы пока не подписаны ни на один чат.</div>
      ) : (
        <div className="rooms-list">
          {rooms.map((r) => (
            <div key={r.comboKey} className="room-card">
              <div className="room-card-top" onClick={() => setOpenPath(r.displayPath)}>
                <div className="room-title-row">
                  {r.isGlobal ? (
                    <span className="room-global-badge">🌐 Общий чат</span>
                  ) : (
                    <div className="room-pills">
                      {r.displayPath.map((w, idx) => (
                        <span key={idx} className="room-pill">{w}</span>
                      ))}
                    </div>
                  )}
                  {r.unreadCount > 0 && <span className="room-unread-badge">{r.unreadCount}</span>}
                </div>
                <div className="room-last-msg">{r.lastText}</div>
              </div>
              <div className="room-card-actions">
                <button className="room-action-btn" onClick={() => setOpenPath(r.displayPath)}>💬 Чат</button>
                <button
                  className={`room-action-btn ${r.likedByMe ? 'liked' : ''}`}
                  onClick={() => toggleLike(r)}
                >
                  {r.likedByMe ? '❤️' : '🤍'} {r.likesCount > 0 ? r.likesCount : ''}
                </button>
                {!r.isGlobal && (
                  <button
                    className="room-action-btn"
                    onClick={() => shareLink(buildChatShareUrl(r.path), r.displayPath.join(' → '))}
                  >
                    📤
                  </button>
                )}
                <button className="room-action-btn danger" onClick={() => unsubscribe(r)}>✕</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {openPath !== null && (
        <BranchChat
          path={openPath}
          currentAuthor={currentAuthor}
          onClose={() => {
            setOpenPath(null);
            load();
            onUnreadChanged();
          }}
          onUnreadChanged={onUnreadChanged}
        />
      )}
    </div>
  );
}
