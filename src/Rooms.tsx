import { useState, useEffect, useCallback } from 'react';
import { supabase } from './Db';
import { type Fantasy } from './Edit';
import { resolveDisplayWords, fetchCardsLikes } from './Stats';
import {
  shareLink,
  buildChatShareUrl,
  CATEGORIES_META,
  CATEGORY_LIST,
  isValidCategory,
  type CategoryId,
} from './Link';
import BranchChat from './Chat';

export interface ChatRoomItem {
  category: CategoryId;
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
    .select('category, combo_key, last_read_seq')
    .eq('author', author);

  if (!subs || subs.length === 0) return [];

  const keys = Array.from(new Set(subs.map((s) => String(s.combo_key))));

  const { data: msgs } = await supabase
    .from('branch_messages')
    .select('seq_id, category, combo_key, author, text, file_type, created_at')
    .in('combo_key', keys)
    .order('seq_id', { ascending: false });

  const likesByCat = new Map<CategoryId, Map<string, { count: number; liked: boolean }>>();
  for (const catId of CATEGORY_LIST) {
    const catKeys = subs
      .filter((s: any) => (isValidCategory(s.category) ? s.category : 'fantasies') === catId)
      .map((s: any) => String(s.combo_key));
    if (catKeys.length > 0) {
      likesByCat.set(catId, await fetchCardsLikes(catId, catKeys, author));
    }
  }

  const msgsByUid = new Map<string, any[]>();
  for (const m of msgs || []) {
    const mCat: CategoryId = isValidCategory(m.category) ? m.category : 'fantasies';
    const uid = `${mCat}::${m.combo_key}`;
    const arr = msgsByUid.get(uid) || [];
    arr.push(m);
    msgsByUid.set(uid, arr);
  }

  const items: ChatRoomItem[] = subs.map((s: any) => {
    const cat: CategoryId = isValidCategory(s.category) ? s.category : 'fantasies';
    const isGlobal = s.combo_key === '__GLOBAL__';
    const uid = `${cat}::${s.combo_key}`;
    const roomMsgs = msgsByUid.get(uid) || [];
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

    const likeInfo = likesByCat.get(cat)?.get(s.combo_key) || { count: 0, liked: false };
    const pathArr = isGlobal ? [] : String(s.combo_key).split('|||').filter(Boolean);
    const catFantasies = fantasies.filter((f) => f.category === cat);

    return {
      category: cat,
      comboKey: s.combo_key,
      path: pathArr,
      displayPath: isGlobal ? [] : resolveDisplayWords(pathArr, catFantasies),
      isGlobal,
      lastText,
      lastTime: formatRoomTime(lastMsg?.created_at),
      lastTs: lastMsg?.created_at || '',
      unreadCount,
      likesCount: likeInfo.count,
      likedByMe: likeInfo.liked,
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
  const [filterCat, setFilterCat] = useState<'all' | CategoryId>('all');
  const [openChat, setOpenChat] = useState<{ category: CategoryId; path: string[] } | null>(null);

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
        r.category === room.category && r.comboKey === room.comboKey
          ? { ...r, likedByMe: nextLiked, likesCount: Math.max(0, r.likesCount + (nextLiked ? 1 : -1)) }
          : r
      )
    );
    if (nextLiked) {
      await supabase
        .from('branch_likes')
        .upsert([{ category: room.category, author: currentAuthor, combo_key: room.comboKey }]);
    } else {
      await supabase
        .from('branch_likes')
        .delete()
        .eq('category', room.category)
        .eq('author', currentAuthor)
        .eq('combo_key', room.comboKey);
    }
  };

  const unsubscribe = async (room: ChatRoomItem) => {
    setRooms((prev) =>
      prev.filter((r) => !(r.category === room.category && r.comboKey === room.comboKey))
    );
    await supabase
      .from('chat_subs')
      .delete()
      .eq('category', room.category)
      .eq('author', currentAuthor)
      .eq('combo_key', room.comboKey);
    onUnreadChanged();
  };

  const filteredRooms =
    filterCat === 'all' ? rooms : rooms.filter((r) => r.category === filterCat);

  return (
    <div className="feed-container">
      <div className="nav-actions">
        <button type="button" className="btn-ghost nav-btn" onClick={onGoHome}>← В главное меню</button>
      </div>
      <div className="breadcrumbs">Мои чаты</div>

      {!loading && rooms.length > 0 && (
        <div className="cat-filter-bar">
          <button
            type="button"
            className={`cat-filter-btn ${filterCat === 'all' ? 'active' : ''}`}
            onClick={() => setFilterCat('all')}
          >
            Все ({rooms.length})
          </button>
          {CATEGORY_LIST.map((catId) => {
            const cat = CATEGORIES_META[catId];
            const count = rooms.filter((r) => r.category === catId).length;
            return (
              <button
                key={catId}
                type="button"
                className={`cat-filter-btn ${cat.themeClass} ${filterCat === catId ? 'active' : ''}`}
                onClick={() => setFilterCat(catId)}
                title={cat.title}
              >
                <span>{cat.icon}</span>
                {count > 0 && <span className="cat-filter-count">{count}</span>}
              </button>
            );
          })}
        </div>
      )}

      {loading ? (
        <p className="empty-text">Загрузка чатов...</p>
      ) : filteredRooms.length === 0 ? (
        <p className="empty-text">
          {filterCat === 'all'
            ? 'Вы пока не подписаны ни на один чат.'
            : `В категории «${CATEGORIES_META[filterCat].shortTitle}» чатов нет.`}
        </p>
      ) : (
        <div className="cards-list">
          {filteredRooms.map((r) => {
            const cat = CATEGORIES_META[r.category];
            const uid = `${r.category}::${r.comboKey}`;
            return (
              <div key={uid} className={`fantasy-item chat-room-card ${cat.themeClass}`}>
                <div className="cat-badge-row">
                  <span className="cat-badge-pill">
                    {cat.icon} {cat.shortTitle}
                  </span>
                </div>

                <div
                  className="chat-room-top"
                  onClick={() => setOpenChat({ category: r.category, path: r.displayPath })}
                >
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

                <div
                  className="chat-room-preview"
                  onClick={() => setOpenChat({ category: r.category, path: r.displayPath })}
                >
                  <span className="chat-room-preview-text">{r.lastText}</span>
                  {r.lastTime && <span className="chat-room-time">{r.lastTime}</span>}
                </div>

                <div className="chat-room-footer">
                  <button
                    type="button"
                    className="room-stat-pill"
                    onClick={() => setOpenChat({ category: r.category, path: r.displayPath })}
                  >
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
                      onClick={() =>
                        shareLink(buildChatShareUrl(r.category, r.path), r.displayPath.join(' + '))
                      }
                    >
                      ↗
                    </button>
                  )}
                  <button type="button" className="room-action-btn room-hide-btn" onClick={() => unsubscribe(r)}>
                    ✕
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {openChat !== null && (
        <BranchChat
          category={openChat.category}
          path={openChat.path}
          currentAuthor={currentAuthor}
          onRead={onUnreadChanged}
          onClose={() => {
            setOpenChat(null);
            load();
            onUnreadChanged();
          }}
          onGoHome={() => {
            setOpenChat(null);
            onUnreadChanged();
            onGoHome();
          }}
        />
      )}
    </div>
  );
}
