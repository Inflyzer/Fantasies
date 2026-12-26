import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { supabase } from './Client';
import { fetchDirectRooms, hideDirectDialog, type DirectRoomItem } from './Dmlist';
import { useHistoryGuard } from './History';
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

interface DirectMessageHit {
  id: string;
  roomKey: string;
  peerAuthor: string;
  peerAvatar: string | null;
  sender: string;
  text: string;
  createdAt: string;
}

function formatHitTime(iso?: string) {
  if (!iso) return '';
  const d = new Date(iso);
  const now = new Date();
  const time = d.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
  const sameDay =
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate();
  if (sameDay) return time;
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (
    d.getFullYear() === yesterday.getFullYear() &&
    d.getMonth() === yesterday.getMonth() &&
    d.getDate() === yesterday.getDate()
  ) {
    return `Вчера, ${time}`;
  }
  return `${d.toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit' })}, ${time}`;
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function renderHighlightedText(text: string, query: string) {
  const q = query.trim();
  if (!q) return text;
  const parts = text.split(new RegExp(`(${escapeRegExp(q)})`, 'gi'));
  return parts.map((part, i) =>
    part.toLowerCase() === q.toLowerCase() ? (
      <mark key={i} className="chat-search-mark">
        {part}
      </mark>
    ) : (
      part
    )
  );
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
  const [focusMsgId, setFocusMsgId] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchMode, setSearchMode] = useState<'dialogs' | 'messages'>('dialogs');
  const [searchQuery, setSearchQuery] = useState('');
  const [msgHits, setMsgHits] = useState<DirectMessageHit[]>([]);
  const [msgSearching, setMsgSearching] = useState(false);
  const [vvStyle, setVvStyle] = useState<React.CSSProperties | undefined>(undefined);
  const reloadTimerRef = useRef<number | null>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setOpenPeer(initialPeer ?? null);
  }, [initialPeer]);

  useEffect(() => {
    if (!searchOpen) {
      setVvStyle(undefined);
      return;
    }

    const syncViewport = () => {
      const vv = window.visualViewport;
      if (!vv) {
        setVvStyle(undefined);
        return;
      }
      const kbOpen = window.innerHeight - vv.height > 110;
      if (kbOpen) {
        setVvStyle({
          position: 'fixed',
          top: `${vv.offsetTop}px`,
          left: 0,
          right: 0,
          height: `${vv.height}px`,
          margin: 0,
          width: '100%',
          zIndex: 260,
          background: 'var(--t-bg)',
        });
      } else {
        setVvStyle(undefined);
      }
    };

    syncViewport();
    const vv = window.visualViewport;
    vv?.addEventListener('resize', syncViewport);
    vv?.addEventListener('scroll', syncViewport);
    window.addEventListener('resize', syncViewport);

    return () => {
      vv?.removeEventListener('resize', syncViewport);
      vv?.removeEventListener('scroll', syncViewport);
      window.removeEventListener('resize', syncViewport);
    };
  }, [searchOpen]);

  useHistoryGuard(searchOpen && openPeer === null, '__directListSearch', () => {
    setSearchOpen(false);
    setSearchMode('dialogs');
    setSearchQuery('');
    setMsgHits([]);
    return true;
  });

  useEffect(() => {
    if (searchOpen) {
      searchInputRef.current?.focus();
    }
  }, [searchOpen, searchMode]);

  const handleOpenRoom = (peer: string, targetMsgId: string | null = null) => {
    setMenuOpen(false);
    setFocusMsgId(targetMsgId);
    setOpenPeer(peer);
    onSelectPeer?.(peer);
  };

  const handleCloseRoom = () => {
    setFocusMsgId(null);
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

  const roomByKey = useMemo(() => {
    const map = new Map<string, DirectRoomItem>();
    for (const r of rooms) map.set(r.roomKey, r);
    return map;
  }, [rooms]);

  useEffect(() => {
    if (!searchOpen || searchMode !== 'messages') {
      setMsgHits([]);
      setMsgSearching(false);
      return;
    }

    const q = searchQuery.trim();
    if (!q) {
      setMsgHits([]);
      setMsgSearching(false);
      return;
    }

    let cancelled = false;
    setMsgSearching(true);

    const timer = window.setTimeout(async () => {
      const visibleKeys = rooms.map((r) => r.roomKey);
      if (visibleKeys.length === 0) {
        if (!cancelled) {
          setMsgHits([]);
          setMsgSearching(false);
        }
        return;
      }

      const escaped = q.replace(/[%_]/g, '\\$&');
      const { data } = await supabase
        .from('direct_messages')
        .select('id, room_key, sender, recipient, text, created_at')
        .in('room_key', visibleKeys)
        .ilike('text', `%${escaped}%`)
        .order('created_at', { ascending: false })
        .limit(100);

      if (cancelled) return;

      const hits: DirectMessageHit[] = [];
      for (const row of data || []) {
        const rk = String(row.room_key);
        const room = roomByKey.get(rk);
        if (!room) continue;
        hits.push({
          id: String(row.id),
          roomKey: rk,
          peerAuthor: room.peerAuthor,
          peerAvatar: room.peerAvatar,
          sender: String(row.sender || ''),
          text: String(row.text || ''),
          createdAt: String(row.created_at || ''),
        });
      }

      setMsgHits(hits);
      setMsgSearching(false);
    }, 220);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [searchOpen, searchMode, searchQuery, rooms, roomByKey]);

  const filteredRooms = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!searchOpen || searchMode !== 'dialogs' || !q) return rooms;
    return rooms.filter((r) => r.peerAuthor.toLowerCase().includes(q));
  }, [rooms, searchOpen, searchMode, searchQuery]);

  const handleBack = () => {
    setMenuOpen(false);
    if (window.history.length > 1) {
      window.history.back();
    } else {
      onGoHome();
    }
  };

  const handleOpenSearch = () => {
    setMenuOpen(false);
    setSearchOpen(true);
    setSearchMode('dialogs');
    setSearchQuery('');
  };

  const handleCloseSearch = () => {
    if (window.history.state?.__directListSearch) {
      window.history.back();
      return;
    }
    setSearchOpen(false);
    setSearchMode('dialogs');
    setSearchQuery('');
    setMsgHits([]);
  };

  const handleHideAllDialogs = async () => {
    setMenuOpen(false);
    if (rooms.length === 0) return;
    if (!confirm(`Убрать все диалоги (${rooms.length})?`)) return;

    const toHide = [...rooms];
    setRooms([]);
    setSearchOpen(false);
    setSearchMode('dialogs');
    setSearchQuery('');

    await Promise.all(toHide.map((r) => hideDirectDialog(r.roomKey, currentAuthor)));
    onUnreadChanged();
  };

  const hasDialogs = !loading && rooms.length > 0;
  const hasQuery = searchQuery.trim().length > 0;
  const counterLabel =
    !searchOpen || !hasQuery
      ? ''
      : searchMode === 'messages'
      ? msgSearching
        ? '...'
        : `${msgHits.length}`
      : `${filteredRooms.length}/${rooms.length}`;

  return (
    <div className="direct-page-wrap" style={vvStyle}>
      {menuOpen && (
        <div
          className="chat-menu-backdrop"
          onTouchStart={(e) => e.stopPropagation()}
          onMouseDown={(e) => e.stopPropagation()}
          onClick={() => setMenuOpen(false)}
        />
      )}

      {searchOpen ? (
        <div className="chat-top-bar">
          <button
            type="button"
            className="chat-sq-btn"
            onClick={handleCloseSearch}
            aria-label="Закрыть поиск"
          >
            ✕
          </button>

          <div className="chat-search-field">
            <input
              ref={searchInputRef}
              type="text"
              className="chat-search-input"
              placeholder={
                searchMode === 'dialogs' ? 'Поиск по имени...' : 'Поиск по сообщениям...'
              }
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            {counterLabel && <span className="chat-search-counter">{counterLabel}</span>}
          </div>

          <button
            type="button"
            className="chat-sq-btn"
            onClick={() =>
              setSearchMode((m) => (m === 'dialogs' ? 'messages' : 'dialogs'))
            }
            aria-label={
              searchMode === 'dialogs' ? 'Искать по сообщениям' : 'Искать по диалогам'
            }
            title={searchMode === 'dialogs' ? 'По сообщениям' : 'По диалогам'}
          >
            {searchMode === 'dialogs' ? (
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
              </svg>
            ) : (
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="9" cy="8" r="3.5" />
                <path d="M3 19a6 6 0 0 1 12 0" />
                <circle cx="17" cy="9" r="2.5" />
                <path d="M16.5 19h4.5a4.5 4.5 0 0 0-4.5-4.5" />
              </svg>
            )}
          </button>
        </div>
      ) : (
        <div className="chat-top-bar">
          <button
            type="button"
            className="chat-sq-btn"
            onClick={handleBack}
            aria-label="Назад"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <line x1="19" y1="12" x2="5" y2="12" />
              <polyline points="12 19 5 12 12 5" />
            </svg>
          </button>

          <div className="chat-top-title">Личка</div>

          <div className="chat-menu-anchor">
            <button
              type="button"
              className="chat-sq-btn"
              onClick={() => setMenuOpen((v) => !v)}
              aria-label="Меню лички"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="8" y1="6" x2="21" y2="6" />
                <line x1="8" y1="12" x2="21" y2="12" />
                <line x1="8" y1="18" x2="21" y2="18" />
                <circle cx="4" cy="6" r="1" fill="currentColor" stroke="none" />
                <circle cx="4" cy="12" r="1" fill="currentColor" stroke="none" />
                <circle cx="4" cy="18" r="1" fill="currentColor" stroke="none" />
              </svg>
            </button>

            {menuOpen && (
              <div className="chat-dropdown-menu">
                <button
                  type="button"
                  className="chat-dropdown-item"
                  disabled={!hasDialogs}
                  onClick={handleOpenSearch}
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="11" cy="11" r="8" />
                    <line x1="21" y1="21" x2="16.65" y2="16.65" />
                  </svg>
                  <span>Поиск</span>
                </button>

                <div className="chat-dropdown-divider" />

                <button
                  type="button"
                  className="chat-dropdown-item is-danger"
                  disabled={!hasDialogs}
                  onClick={handleHideAllDialogs}
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="18" y1="6" x2="6" y2="18" />
                    <line x1="6" y1="6" x2="18" y2="18" />
                  </svg>
                  <span>Убрать все диалоги</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {loading ? (
        <p className="empty-text" style={{ margin: 'auto' }}>Загрузка...</p>
      ) : searchOpen && searchMode === 'messages' ? (
        !hasQuery ? (
          <p className="empty-text" style={{ margin: 'auto' }}>Введите текст для поиска</p>
        ) : msgSearching ? (
          <p className="empty-text" style={{ margin: 'auto' }}>Поиск...</p>
        ) : msgHits.length === 0 ? (
          <p className="empty-text" style={{ margin: 'auto' }}>Ничего не найдено</p>
        ) : (
          <div className="direct-rooms-list" style={{ flex: 1, overflowY: 'auto' }}>
            {msgHits.map((hit) => {
              const isMine = hit.sender.toLowerCase() === currentAuthor.toLowerCase();
              const senderPrefix = isMine ? 'Ты: ' : `${hit.sender}: `;
              return (
                <div
                  key={hit.id}
                  className="chat-search-item"
                  onClick={() => handleOpenRoom(hit.peerAuthor, hit.id)}
                >
                  <div className={`chat-search-item-avatar ${!hit.peerAvatar ? 'is-placeholder' : ''}`}>
                    {hit.peerAvatar ? (
                      <img src={hit.peerAvatar} alt={hit.peerAuthor} />
                    ) : (
                      <SparkArt />
                    )}
                  </div>

                  <div className="chat-search-item-body">
                    <div className="chat-search-item-head">
                      <span className="chat-search-item-author">{hit.peerAuthor}</span>
                      {hit.createdAt && (
                        <span className="chat-search-item-time">{formatHitTime(hit.createdAt)}</span>
                      )}
                    </div>

                    <div className="chat-search-item-text">
                      <span className={`chat-search-sender ${isMine ? 'is-mine' : ''}`}>
                        {senderPrefix}
                      </span>
                      {renderHighlightedText(hit.text, searchQuery)}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )
      ) : rooms.length === 0 ? (
        <p className="empty-text" style={{ margin: 'auto' }}>Пока пусто</p>
      ) : filteredRooms.length === 0 ? (
        <p className="empty-text" style={{ margin: 'auto' }}>Ничего не найдено</p>
      ) : (
        <div className="direct-rooms-list" style={searchOpen ? { flex: 1, overflowY: 'auto' } : undefined}>
          {filteredRooms.map((r) => (
            <div
              key={r.roomKey}
              className="direct-room-card"
              onClick={() => handleOpenRoom(r.peerAuthor, null)}
            >
              <div className={`direct-room-avatar ${!r.peerAvatar ? 'is-placeholder' : ''}`}>
                {r.peerAvatar ? (
                  <img src={r.peerAvatar} alt={r.peerAuthor} />
                ) : (
                  <SparkArt />
                )}
              </div>

              <div className="direct-room-body">
                <div className="direct-room-row">
                  <span className="direct-room-name">{r.peerAuthor}</span>
                  {r.unreadCount > 0 && <span className="unread-pill">{r.unreadCount}</span>}
                </div>

                <div className="direct-room-row">
                  <span className="direct-room-last">{r.lastText}</span>
                  {r.lastTime && <span className="direct-room-time">{r.lastTime}</span>}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {openPeer !== null && (
        <DirectChat
          currentAuthor={currentAuthor}
          peerAuthor={openPeer}
          initialFocusMsgId={focusMsgId}
          themeClass={themeClass}
          onRead={onUnreadChanged}
          onClose={handleCloseRoom}
          onGoHome={() => {
            setOpenPeer(null);
            setFocusMsgId(null);
            onSelectPeer?.(null);
            onUnreadChanged();
            onGoHome();
          }}
        />
      )}
    </div>
  );
}
