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
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [hidingAll, setHidingAll] = useState(false);
  const [vvStyle, setVvStyle] = useState<React.CSSProperties | undefined>(undefined);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const reloadTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const syncViewport = () => {
      const vv = window.visualViewport;
      if (!vv) {
        setVvStyle(undefined);
        return;
      }
      const kbOpen = window.innerHeight - vv.height > 110;
      if (kbOpen) {
        setVvStyle({
          top: `${vv.offsetTop}px`,
          height: `${vv.height}px`,
          bottom: 'auto',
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
  }, []);

  useEffect(() => {
    setOpenPeer(initialPeer ?? null);
  }, [initialPeer]);

  useEffect(() => {
    if (searchOpen) {
      searchInputRef.current?.focus();
    }
  }, [searchOpen]);

  useHistoryGuard(searchOpen && openPeer === null, '__dmListSearch', () => {
    setSearchOpen(false);
    setSearchQuery('');
    return true;
  });

  const handleOpenRoom = (peer: string) => {
    setMenuOpen(false);
    if (window.history.state?.__dmListSearch) {
      setSearchOpen(false);
      setSearchQuery('');
    }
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

  const handleBack = () => {
    setMenuOpen(false);
    if (window.history.length > 1) {
      window.history.back();
    } else {
      onGoHome();
    }
  };

  const handleOpenSearch = () => {
    if (loading || rooms.length === 0) return;
    setMenuOpen(false);
    setSearchOpen(true);
    setSearchQuery('');
  };

  const handleCloseSearch = () => {
    if (window.history.state?.__dmListSearch) {
      window.history.back();
      return;
    }
    setSearchOpen(false);
    setSearchQuery('');
  };

  const handleHideAll = async () => {
    if (loading || rooms.length === 0 || hidingAll) return;
    setMenuOpen(false);
    if (!confirm('Убрать все диалоги из списка?')) return;

    setHidingAll(true);
    const currentRooms = [...rooms];
    setRooms([]);
    setSearchOpen(false);
    setSearchQuery('');

    await Promise.all(
      currentRooms.map((r) => hideDirectDialog(r.roomKey, currentAuthor))
    );

    setHidingAll(false);
    onUnreadChanged();
    await load();
  };

  const filteredRooms = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!searchOpen || !q) return rooms;
    return rooms.filter((r) => r.peerAuthor.toLowerCase().includes(q));
  }, [rooms, searchOpen, searchQuery]);

  const hasRooms = !loading && rooms.length > 0;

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
            className="btn-ghost chat-back-btn"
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
              placeholder="Поиск по нику..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            {searchQuery.trim() && (
              <span className="chat-search-counter">{filteredRooms.length}</span>
            )}
          </div>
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
                  disabled={!hasRooms || hidingAll}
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
                  disabled={!hasRooms || hidingAll}
                  onClick={handleHideAll}
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="18" y1="6" x2="6" y2="18" />
                    <line x1="6" y1="6" x2="18" y2="18" />
                  </svg>
                  <span>{hidingAll ? 'Убираем...' : 'Убрать все диалоги'}</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {loading ? (
        <p className="empty-text" style={{ margin: 'auto' }}>Загрузка...</p>
      ) : rooms.length === 0 ? (
        <p className="empty-text" style={{ margin: 'auto' }}>Пока пусто</p>
      ) : filteredRooms.length === 0 ? (
        <p className="empty-text" style={{ margin: 'auto' }}>Ничего не найдено</p>
      ) : (
        <div className="direct-rooms-list">
          {filteredRooms.map((r) => (
            <div
              key={r.roomKey}
              className="direct-room-card"
              onClick={() => handleOpenRoom(r.peerAuthor)}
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
