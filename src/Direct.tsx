import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { supabase } from './Client';
import {
  fetchDirectRooms,
  applyLocalDraftsToDirectRooms,
  hideDirectDialog,
  type DirectRoomItem,
} from './Dmlist';
import { DRAFT_CHANGED_EVENT } from './Drafts';
import { useHistoryGuard } from './History';
import { readCache, writeCache } from './Cache';
import { SparkArt } from './Arts';
import Dmheader from './Dmheader';
import DirectChat from './Dmchat';
import Dmhits from './Dmhits';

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
  const cacheKey = `direct_rooms::${currentAuthor.trim().toLowerCase()}`;
  const [rooms, setRooms] = useState<DirectRoomItem[]>(() => {
    const cached = readCache<DirectRoomItem[]>(cacheKey);
    return cached ? applyLocalDraftsToDirectRooms(cached, currentAuthor) : [];
  });
  const [loading, setLoading] = useState(() => readCache<DirectRoomItem[]>(cacheKey) === null);
  const [openPeer, setOpenPeer] = useState<string | null>(initialPeer);
  const [openFocusMsgId, setOpenFocusMsgId] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchMode, setSearchMode] = useState<'peers' | 'messages'>('peers');
  const [searchQuery, setSearchQuery] = useState('');
  const reloadTimerRef = useRef<number | null>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setOpenPeer(initialPeer ?? null);
  }, [initialPeer]);

  useEffect(() => {
    if (searchOpen) searchInputRef.current?.focus();
  }, [searchOpen, searchMode]);

  useHistoryGuard(searchOpen && openPeer === null, '__directSearch', () => {
    setSearchOpen(false);
    setSearchMode('peers');
    setSearchQuery('');
    return true;
  });

  const handleOpenRoom = (peer: string, focusMsgId: string | null = null) => {
    setMenuOpen(false);
    setOpenFocusMsgId(focusMsgId);
    setOpenPeer(peer);
    onSelectPeer?.(peer);
  };

  const handleCloseRoom = () => {
    setOpenFocusMsgId(null);
    setRooms((prev) => applyLocalDraftsToDirectRooms(prev, currentAuthor));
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
    writeCache(cacheKey, data);
    setLoading(false);
  }, [currentAuthor, cacheKey]);

  const scheduleLoad = useCallback(() => {
    if (reloadTimerRef.current) window.clearTimeout(reloadTimerRef.current);
    reloadTimerRef.current = window.setTimeout(load, 300);
  }, [load]);

  useEffect(() => {
    const onDraftChanged = (e: Event) => {
      const scope = (e as CustomEvent)?.detail?.scope;
      if (scope && scope !== 'direct') return;
      setRooms((prev) => applyLocalDraftsToDirectRooms(prev, currentAuthor));
    };
    window.addEventListener(DRAFT_CHANGED_EVENT, onDraftChanged);
    return () => window.removeEventListener(DRAFT_CHANGED_EVENT, onDraftChanged);
  }, [currentAuthor]);

  useEffect(() => {
    const cached = readCache<DirectRoomItem[]>(cacheKey);
    if (cached) {
      setRooms(applyLocalDraftsToDirectRooms(cached, currentAuthor));
      setLoading(false);
    } else {
      setLoading(true);
    }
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
  }, [currentAuthor, cacheKey, load, scheduleLoad]);

  const filteredRooms = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!searchOpen || searchMode !== 'peers' || !q) return rooms;
    return rooms.filter((r) => (r.peerDisplayNick || r.peerAuthor).toLowerCase().includes(q));
  }, [rooms, searchOpen, searchMode, searchQuery]);

  const hasRooms = !loading && rooms.length > 0;
  const counterLabel =
    searchQuery.trim() && searchMode === 'peers' ? `${filteredRooms.length}/${rooms.length}` : '';

  const handleCloseSearch = () => {
    if (window.history.state?.__directSearch) {
      window.history.back();
      return;
    }
    setSearchOpen(false);
    setSearchMode('peers');
    setSearchQuery('');
  };

  const handleHideAll = async () => {
    if (!hasRooms) return;
    setMenuOpen(false);
    if (!confirm('Убрать все диалоги из списка?')) return;
    const targets = [...rooms];
    setRooms([]);
    writeCache(cacheKey, []);
    await Promise.all(targets.map((r) => hideDirectDialog(r.roomKey, currentAuthor)));
    onUnreadChanged();
  };

  return (
    <div className="direct-page-wrap">
      {searchOpen ? (
        <div className="chat-top-bar">
          <button type="button" className="chat-sq-btn" onClick={handleCloseSearch} aria-label="Закрыть поиск">✕</button>
          <div className="chat-search-field">
            <input
              ref={searchInputRef}
              type="text"
              inputMode="search"
              name="no_autofill_dm_search"
              autoComplete="one-time-code"
              autoCorrect="off"
              autoCapitalize="off"
              spellCheck={false}
              enterKeyHint="search"
              data-form-type="other"
              data-lpignore="true"
              data-1p-ignore="true"
              data-bwignore="true"
              className="chat-search-input"
              placeholder={searchMode === 'peers' ? 'Поиск по имени...' : 'Поиск по сообщениям...'}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            {counterLabel && <span className="chat-search-count">{counterLabel}</span>}
          </div>
          <button
            type="button"
            className="chat-sq-btn"
            onClick={() => setSearchMode((m) => (m === 'peers' ? 'messages' : 'peers'))}
            aria-label="Переключить режим поиска"
          >
            {searchMode === 'peers' ? '💬' : '👤'}
          </button>
        </div>
      ) : (
        <Dmheader
          menuOpen={menuOpen}
          hasRooms={hasRooms}
          onBack={() => (window.history.length > 1 ? window.history.back() : onGoHome())}
          onToggleMenu={() => setMenuOpen((v) => !v)}
          onCloseMenu={() => setMenuOpen(false)}
          onOpenSearch={() => {
            if (!hasRooms) return;
            setMenuOpen(false);
            setSearchOpen(true);
            setSearchMode('peers');
            setSearchQuery('');
          }}
          onHideAll={handleHideAll}
        />
      )}

      {loading ? (
        <div className="direct-rooms-frame is-empty"><p className="empty-text">Загрузка...</p></div>
      ) : searchOpen && searchMode === 'messages' ? (
        <Dmhits rooms={rooms} currentAuthor={currentAuthor} searchQuery={searchQuery} onSelectHit={(peer, msgId) => handleOpenRoom(peer, msgId)} />
      ) : rooms.length === 0 ? (
        <div className="direct-rooms-frame is-empty"><p className="empty-text">Пока пусто</p></div>
      ) : filteredRooms.length === 0 ? (
        <div className="direct-rooms-frame is-empty"><p className="empty-text">Ничего не найдено</p></div>
      ) : (
        <div className="direct-rooms-list">
          {filteredRooms.map((r) => {
            const shownName = r.peerDisplayNick || r.peerAuthor;
            return (
              <div key={r.roomKey} className="direct-room-card" onClick={() => handleOpenRoom(r.peerAuthor)}>
                <div className={`direct-room-avatar ${!r.peerAvatar ? 'is-placeholder' : ''}`}>
                  {r.peerAvatar ? <img src={r.peerAvatar} alt={shownName} /> : <SparkArt />}
                </div>
                <div className="direct-room-body">
                  <div className="direct-room-row">
                    <span className="direct-room-name">{shownName}</span>
                    {r.unreadCount > 0 && <span className="unread-pill">{r.unreadCount}</span>}
                  </div>
                  <div className="direct-room-row">
                    {r.draftText ? (
                      <span className="direct-room-last">
                        <span style={{ color: 'var(--t-danger-text)', fontWeight: 700 }}>Черновик: </span>
                        {r.draftText}
                      </span>
                    ) : (
                      <span className="direct-room-last">{r.lastText}</span>
                    )}
                    {r.lastTime && <span className="direct-room-time">{r.lastTime}</span>}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {openPeer !== null && (
        <DirectChat
          currentAuthor={currentAuthor}
          peerAuthor={openPeer}
          initialFocusId={openFocusMsgId}
          themeClass={themeClass}
          onRead={onUnreadChanged}
          onClose={handleCloseRoom}
          onGoHome={() => {
            setOpenPeer(null);
            setOpenFocusMsgId(null);
            onSelectPeer?.(null);
            onUnreadChanged();
            onGoHome();
          }}
        />
      )}
    </div>
  );
}
