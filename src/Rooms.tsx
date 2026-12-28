import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { type CategoryId, type Fantasy } from './Types';
import { supabase } from './Client';
import { CATEGORIES_META, CATEGORY_LIST } from './Catalog';
import {
  fetchMyRooms,
  applyLocalDraftsToBranchRooms,
  type ChatRoomItem,
} from './Roomlist';
import { resolveDisplayWords } from './Stats';
import { DRAFT_CHANGED_EVENT } from './Drafts';
import { readCache, writeCache } from './Cache';
import BranchChat from './Chat';
import Roomcard from './Roomcard';

interface Props {
  currentAuthor: string;
  fantasies: Fantasy[];
  activeCategory: CategoryId;
  activeChatKey: string | null;
  onSelectChat: (category: CategoryId, comboKey: string | null) => void;
  onUnreadChanged: () => void;
  onGoHome: () => void;
}

export default function MyChats({
  currentAuthor,
  fantasies,
  activeCategory,
  activeChatKey,
  onSelectChat,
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

  const openChatPath = useMemo(() => {
    if (activeChatKey === null) return null;
    if (activeChatKey === '__GLOBAL__' || activeChatKey === '') return [];
    const catFantasies = fantasies.filter((f) => f.category === activeCategory);
    return resolveDisplayWords(activeChatKey.split('|||').filter(Boolean), catFantasies);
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

  const handleCloseChat = () => {
    setRooms((prev) => applyLocalDraftsToBranchRooms(prev, currentAuthor));
    if (window.location.hash.includes('c=')) {
      window.history.back();
      return;
    }
    onSelectChat(activeCategory, null);
    load();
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
            {filteredRooms.map((r) => (
              <Roomcard
                key={`${r.category}::${r.comboKey}`}
                room={r}
                onOpen={(room) => onSelectChat(room.category, room.comboKey)}
                onToggleLike={toggleLike}
                onUnsubscribe={unsubscribe}
              />
            ))}
          </div>
        </div>
      )}

      {openChatPath !== null && (
        <BranchChat
          category={activeCategory}
          path={openChatPath}
          currentAuthor={currentAuthor}
          onRead={onUnreadChanged}
          onClose={handleCloseChat}
          onGoHome={() => {
            onSelectChat(activeCategory, null);
            onUnreadChanged();
            onGoHome();
          }}
        />
      )}
    </div>
  );
}
