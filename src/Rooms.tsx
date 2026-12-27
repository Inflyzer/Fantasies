import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { type CategoryId, type Fantasy } from './Types';
import { supabase } from './Client';
import { CATEGORIES_META, CATEGORY_LIST } from './Catalog';
import { buildChatShareUrl } from './Routes';
import { shareLink } from './Share';
import {
  fetchMyRooms,
  applyLocalDraftsToBranchRooms,
  type ChatRoomItem,
} from './Roomlist';
import { DRAFT_CHANGED_EVENT } from './Drafts';
import { readCache, writeCache } from './Cache';
import { resolveDisplayWords } from './Stats';
import BranchChat from './Chat';

interface Props {
  currentAuthor: string;
  fantasies: Fantasy[];
  activeCategory: CategoryId;
  activeChatKey: string | null;
  onOpenRoomChat: (category: CategoryId, comboKey: string) => void;
  onCloseRoomChat: () => void;
  onUnreadChanged: () => void;
  onGoHome: () => void;
}

export default function MyChats({
  currentAuthor,
  fantasies,
  activeCategory,
  activeChatKey,
  onOpenRoomChat,
  onCloseRoomChat,
  onUnreadChanged,
  onGoHome,
}: Props) {
  const cacheKey = `branch_rooms::${currentAuthor.trim().toLowerCase()}`;
  const [rooms, setRooms] = useState<ChatRoomItem[]>(() => {
    const cached = readCache<ChatRoomItem[]>(cacheKey);
    return cached ? applyLocalDraftsToBranchRooms(cached, currentAuthor) : [];
  });
  const [loading, setLoading] = useState(() => readCache<ChatRoomItem[]>(cacheKey) === null);
  const [filterCat, setFilterCat] = useState<'all' | CategoryId>('all');
  const reloadTimerRef = useRef<number | null>(null);

  const openChat = useMemo(() => {
    if (activeChatKey === null) return null;
    if (activeChatKey === '__GLOBAL__' || activeChatKey === '') {
      return { category: activeCategory, path: [] as string[] };
    }
    const rawWords = activeChatKey.split('|||').filter(Boolean);
    const catFantasies = fantasies.filter((f) => f.category === activeCategory);
    return {
      category: activeCategory,
      path: resolveDisplayWords(rawWords, catFantasies),
    };
  }, [activeChatKey, activeCategory, fantasies]);

  const load = useCallback(async () => {
    const data = await fetchMyRooms(currentAuthor, fantasies);
    setRooms(data);
    writeCache(cacheKey, data);
    setLoading(false);
  }, [currentAuthor, fantasies, cacheKey]);

  const scheduleLoad = useCallback(() => {
    if (reloadTimerRef.current) window.clearTimeout(reloadTimerRef.current);
    reloadTimerRef.current = window.setTimeout(() => {
      load();
    }, 300);
  }, [load]);

  useEffect(() => {
    const onDraftChanged = (e: Event) => {
      const scope = (e as CustomEvent)?.detail?.scope;
      if (scope && scope !== 'branch') return;
      setRooms((prev) => applyLocalDraftsToBranchRooms(prev, currentAuthor));
    };

    window.addEventListener(DRAFT_CHANGED_EVENT, onDraftChanged);
    return () => window.removeEventListener(DRAFT_CHANGED_EVENT, onDraftChanged);
  }, [currentAuthor]);

  useEffect(() => {
    const cached = readCache<ChatRoomItem[]>(cacheKey);
    if (cached) {
      setRooms(applyLocalDraftsToBranchRooms(cached, currentAuthor));
      setLoading(false);
    } else {
      setLoading(true);
    }
    load();
    const channel = supabase
      .channel(`my-chats-${currentAuthor}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'branch_messages' }, scheduleLoad)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'chat_subs', filter: `author=eq.${currentAuthor}` },
        scheduleLoad
      )
      .subscribe();
    return () => {
      if (reloadTimerRef.current) window.clearTimeout(reloadTimerRef.current);
      supabase.removeChannel(channel);
    };
  }, [currentAuthor, cacheKey, load, scheduleLoad]);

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
    setRooms((prev) => {
      const next = prev.filter((r) => !(r.category === room.category && r.comboKey === room.comboKey));
      writeCache(cacheKey, next);
      return next;
    });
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
          {CATEGORY_LIST.map((cat) => {
            const count = rooms.filter((r) => r.category === cat.id).length;
            return (
              <button
                key={cat.id}
                type="button"
                className={`cat-filter-btn ${cat.themeClass} ${filterCat === cat.id ? 'active' : ''}`}
                onClick={() => setFilterCat(cat.id)}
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
        <div className="rooms-list-frame is-empty">
          <p className="empty-text">Загрузка чатов...</p>
        </div>
      ) : filteredRooms.length === 0 ? (
        <div className="rooms-list-frame is-empty">
          <p className="empty-text">
            {filterCat === 'all'
              ? 'Вы пока не подписаны ни на один чат.'
              : `В категории «${CATEGORIES_META[filterCat].title}» чатов нет.`}
          </p>
        </div>
      ) : (
        <div className="rooms-list-frame">
          <div className="cards-list">
            {filteredRooms.map((r) => {
              const cat = CATEGORIES_META[r.category];
              const uid = `${r.category}::${r.comboKey}`;
              return (
                <div key={uid} className={`fantasy-item chat-room-card ${cat.themeClass}`}>
                  <div className="cat-badge-row">
                    <span className="cat-badge-pill">
                      {cat.icon} {cat.title}
                    </span>
                  </div>

                  <div
                    className="chat-room-top"
                    onClick={() => onOpenRoomChat(r.category, r.comboKey)}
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
                    {r.unreadCount > 0 && <span className="unread-pill">{r.unreadCount}</span>}
                  </div>

                  <div
                    className="chat-room-preview"
                    onClick={() => onOpenRoomChat(r.category, r.comboKey)}
                  >
                    {r.draftText ? (
                      <span className="chat-room-preview-text">
                        <span style={{ color: 'var(--t-danger-text)', fontWeight: 700 }}>
                          Черновик:{' '}
                        </span>
                        {r.draftText}
                      </span>
                    ) : (
                      <span className="chat-room-preview-text">{r.lastText}</span>
                    )}
                    {r.lastTime && <span className="chat-room-time">{r.lastTime}</span>}
                  </div>

                  <div className="chat-room-footer">
                    <button
                      type="button"
                      className="room-stat-pill"
                      onClick={() => onOpenRoomChat(r.category, r.comboKey)}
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
        </div>
      )}

      {openChat !== null && (
        <BranchChat
          category={openChat.category}
          path={openChat.path}
          currentAuthor={currentAuthor}
          onRead={onUnreadChanged}
          onClose={() => {
            onCloseRoomChat();
            setRooms((prev) => applyLocalDraftsToBranchRooms(prev, currentAuthor));
            load();
            onUnreadChanged();
          }}
          onGoHome={() => {
            onUnreadChanged();
            onGoHome();
          }}
        />
      )}
    </div>
  );
}
