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
import { useOutsideDismiss } from './Dismiss';
import { readCache, writeCache } from './Cache';
import { SparkArt } from './Arts';
import { parseAvatarUrlAndCrop } from './Albumhook';
import CropImg from './Cropimg';
import DirectChat from './Dmchat';

interface Props {
  currentAuthor: string;
  initialPeer?: string | null;
  themeClass?: string;
  onSelectPeer?: (peer: string | null) => void;
  onUnreadChanged: () => void;
  onGoHome: () => void;
}

interface GlobalDmHit {
  id: string;
  roomKey: string;
  peerAuthor: string;
  peerAvatar: string | null;
  sender: string;
  text: string;
  time: string;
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
  return `${d.toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit' })}, ${time}`;
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function renderHighlighted(text: string, query: string) {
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
  const cacheKey = `direct_rooms::${currentAuthor.trim().toLowerCase()}`;
  const [rooms, setRooms] = useState<DirectRoomItem[]>(() => {
    const cached = readCache<DirectRoomItem[]>(cacheKey);
    return cached ? applyLocalDraftsToDirectRooms(cached, currentAuthor) : [];
  });
  const [loading, setLoading] = useState(() => readCache<DirectRoomItem[]>(cacheKey) === null);
  const [openPeer, setOpenPeer] = useState<string | null>(initialPeer);
  const [openFocusMsgId, setOpenFocusMsgId] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useOutsideDismiss(menuOpen, () => setMenuOpen(false));
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchMode, setSearchMode] = useState<'peers' | 'messages'>('peers');
  const [searchQuery, setSearchQuery] = useState('');
  const [msgHits, setMsgHits] = useState<GlobalDmHit[]>([]);
  const [searchingMsgs, setSearchingMsgs] = useState(false);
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
    setMsgHits([]);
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
    reloadTimerRef.current = window.setTimeout(() => {
      load();
    }, 300);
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

  useEffect(() => {
    const q = searchQuery.trim();
    if (!searchOpen || searchMode !== 'messages' || !q) {
      setMsgHits([]);
      setSearchingMsgs(false);
      return;
    }

    let cancelled = false;
    setSearchingMsgs(true);

    const timer = window.setTimeout(async () => {
      const visibleMap = new Map(rooms.map((r) => [r.roomKey, r]));
      const visibleKeys = Array.from(visibleMap.keys());
      if (visibleKeys.length === 0) {
        if (!cancelled) {
          setMsgHits([]);
          setSearchingMsgs(false);
        }
        return;
      }

      const { data } = await supabase
        .from('direct_messages')
        .select('id, room_key, sender, text, created_at')
        .in('room_key', visibleKeys)
        .ilike('text', `%${q}%`)
        .order('created_at', { ascending: false })
        .limit(80);

      if (cancelled) return;

      const hits: GlobalDmHit[] = (data || []).map((row: any) => {
        const room = visibleMap.get(String(row.room_key));
        return {
          id: String(row.id),
          roomKey: String(row.room_key),
          peerAuthor: room?.peerAuthor || '',
          peerAvatar: room?.peerAvatar || null,
          sender: String(row.sender || ''),
          text: String(row.text || ''),
          time: formatHitTime(row.created_at),
        };
      });

      setMsgHits(hits);
      setSearchingMsgs(false);
    }, 220);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [searchOpen, searchMode, searchQuery, rooms]);

  const filteredRooms = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!searchOpen || searchMode !== 'peers' || !q) return rooms;
    return rooms.filter((r) => r.peerAuthor.toLowerCase().includes(q));
  }, [rooms, searchOpen, searchMode, searchQuery]);

  const hasRooms = !loading && rooms.length > 0;
  const hasQuery = searchQuery.trim().length > 0;

  const counterLabel = useMemo(() => {
    if (!hasQuery) return '';
    if (searchMode === 'peers') return `${filteredRooms.length}/${rooms.length}`;
    if (searchingMsgs) return '...';
    return `${msgHits.length}`;
  }, [hasQuery, searchMode, filteredRooms.length, rooms.length, searchingMsgs, msgHits.length]);

  const handleBack = () => {
    if (window.history.length > 1) {
      window.history.back();
    } else {
      onGoHome();
    }
  };

  const handleOpenSearch = () => {
    if (!hasRooms) return;
    setMenuOpen(false);
    setSearchOpen(true);
    setSearchMode('peers');
    setSearchQuery('');
    setMsgHits([]);
  };

  const handleCloseSearch = () => {
    if (window.history.state?.__directSearch) {
      window.history.back();
      return;
    }
    setSearchOpen(false);
    setSearchMode('peers');
    setSearchQuery('');
    setMsgHits([]);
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
              type="search"
              name="direct_search_q"
              autoComplete="one-time-code"
              autoCorrect="off"
              autoCapitalize="off"
              spellCheck={false}
              data-form-type="other"
              data-lpignore="true"
              className="chat-search-input"
              placeholder={
                searchMode === 'peers'
                  ? 'Поиск по имени...'
                  : 'Поиск по сообщениям...'
              }
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            {counterLabel && <span className="chat-search-count">{counterLabel}</span>}
          </div>

          <button
            type="button"
            className="chat-sq-btn"
            onClick={() =>
              setSearchMode((m) => (m === 'peers' ? 'messages' : 'peers'))
            }
            aria-label={
              searchMode === 'peers'
                ? 'Искать по сообщениям'
                : 'Искать по собеседникам'
            }
            title={
              searchMode === 'peers'
                ? 'Искать по сообщениям'
                : 'Искать по собеседникам'
            }
          >
            {searchMode === 'peers' ? (
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
              </svg>
            ) : (
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="9" cy="8" r="3.5" />
                <path d="M3 19a6 6 0 0 1 12 0" />
                <circle cx="17" cy="9" r="2.5" />
                <path d="M16 19a4.5 4.5 0 0 1 5-4.3" />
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

          <div ref={menuRef} className="chat-menu-anchor">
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
                  disabled={!hasRooms}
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
                  disabled={!hasRooms}
                  onClick={handleHideAll}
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
        <div className="direct-rooms-frame is-empty">
          <p className="empty-text">Загрузка...</p>
        </div>
      ) : searchOpen && searchMode === 'messages' ? (
        !hasQuery ? (
          <div className="direct-rooms-frame is-empty">
            <p className="empty-text">Введи слово для поиска</p>
          </div>
        ) : searchingMsgs ? (
          <div className="direct-rooms-frame is-empty">
            <p className="empty-text">Ищем...</p>
          </div>
        ) : msgHits.length === 0 ? (
          <div className="direct-rooms-frame is-empty">
            <p className="empty-text">Ничего не найдено</p>
          </div>
        ) : (
          <div className="direct-rooms-list">
            {msgHits.map((hit) => {
              const senderPrefix =
                hit.sender.toLowerCase() === currentAuthor.toLowerCase()
                  ? 'Ты: '
                  : `${hit.sender}: `;
              const parsed = parseAvatarUrlAndCrop(hit.peerAvatar);
              return (
                <div
                  key={hit.id}
                  className="direct-room-card"
                  onClick={() => handleOpenRoom(hit.peerAuthor, hit.id)}
                >
                  <div className={`direct-room-avatar ${!parsed.url ? 'is-placeholder' : ''}`}>
                    {parsed.url ? (
                      <CropImg src={parsed.url} alt={hit.peerAuthor} crop={parsed.crop} />
                    ) : (
                      <SparkArt />
                    )}
                  </div>

                  <div className="direct-room-body">
                    <div className="direct-room-row">
                      <span className="direct-room-name">{hit.peerAuthor}</span>
                      {hit.time && <span className="direct-room-time">{hit.time}</span>}
                    </div>

                    <div className="direct-room-row">
                      <span className="direct-room-last">
                        <span className="direct-hit-sender">{senderPrefix}</span>
                        {renderHighlighted(hit.text, searchQuery)}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )
      ) : rooms.length === 0 ? (
        <div className="direct-rooms-frame is-empty">
          <p className="empty-text">Пока пусто</p>
        </div>
      ) : filteredRooms.length === 0 ? (
        <div className="direct-rooms-frame is-empty">
          <p className="empty-text">Ничего не найдено</p>
        </div>
      ) : (
        <div className="direct-rooms-list">
          {filteredRooms.map((r) => {
            const parsed = parseAvatarUrlAndCrop(r.peerAvatar);
            return (
              <div
                key={r.roomKey}
                className="direct-room-card"
                onClick={() => handleOpenRoom(r.peerAuthor)}
              >
                <div className={`direct-room-avatar ${!parsed.url ? 'is-placeholder' : ''}`}>
                  {parsed.url ? (
                    <CropImg src={parsed.url} alt={r.peerAuthor} crop={parsed.crop} />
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
                    {r.draftText ? (
                      <span className="direct-room-last">
                        <span style={{ color: 'var(--t-danger-text)', fontWeight: 700 }}>
                          Черновик:{' '}
                        </span>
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
