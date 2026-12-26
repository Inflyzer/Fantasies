import React, { useEffect, useState } from 'react';
import { supabase } from './Client';
import { useDirectChatController } from './Dmhook';
import { useHistoryGuard } from './History';
import { SparkArt } from './Arts';
import ChatList from './Msgs';
import ChatInputBar from './Input';
import ChatSearchBar from './Chatsearch';

interface Props {
  currentAuthor: string;
  peerAuthor: string;
  initialFocusMsgId?: string | null;
  themeClass?: string;
  onRead?: () => void;
  onClose: () => void;
  onGoHome: () => void;
}

export default function DirectChat({
  currentAuthor,
  peerAuthor,
  initialFocusMsgId = null,
  themeClass = 'ptheme-malachite',
  onRead,
  onClose,
}: Props) {
  const c = useDirectChatController(currentAuthor, peerAuthor, onRead);
  const [peerAvatar, setPeerAvatar] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchMode, setSearchMode] = useState<'chat' | 'list'>('chat');
  const [searchQuery, setSearchQuery] = useState('');
  const [matchIds, setMatchIds] = useState<string[]>([]);
  const [matchCursor, setMatchCursor] = useState(0);
  const [jumpMsgId, setJumpMsgId] = useState<string | null>(initialFocusMsgId);
  const [vvStyle, setVvStyle] = useState<React.CSSProperties | undefined>(undefined);

  useEffect(() => {
    setJumpMsgId(initialFocusMsgId ?? null);
  }, [initialFocusMsgId, peerAuthor]);

  useEffect(() => {
    if (!jumpMsgId) return;
    const timer = window.setTimeout(() => setJumpMsgId(null), 2600);
    return () => window.clearTimeout(timer);
  }, [jumpMsgId]);

  useEffect(() => {
    let baseH = window.innerHeight;
    const syncViewport = () => {
      const vv = window.visualViewport;
      if (!vv) {
        setVvStyle(undefined);
        return;
      }
      if (vv.height > baseH) baseH = vv.height;
      const kbOpen = baseH - vv.height > 110;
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

  useHistoryGuard(searchOpen, '__dmChatSearch', () => {
    setSearchOpen(false);
    setSearchMode('chat');
    setSearchQuery('');
    setMatchIds([]);
    setMatchCursor(0);
    return true;
  });

  useHistoryGuard(Boolean(c.editingMsgId), '__dmChatEdit', () => {
    c.setEditingMsgId(null);
    c.setText('');
    return true;
  });

  useEffect(() => {
    let active = true;
    supabase
      .from('user_avatars')
      .select('url')
      .ilike('author', peerAuthor)
      .maybeSingle()
      .then(({ data }) => {
        if (active) setPeerAvatar(data?.url || null);
      });
    return () => {
      active = false;
    };
  }, [peerAuthor]);

  useEffect(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!searchOpen || !q) {
      setMatchIds([]);
      setMatchCursor(0);
      return;
    }
    const found = c.messages
      .filter((m) => (m.text || '').toLowerCase().includes(q))
      .map((m) => m.id);
    setMatchIds(found);
    setMatchCursor(found.length > 0 ? found.length - 1 : 0);
  }, [searchOpen, searchQuery, c.messages]);

  const openPeerProfile = () => {
    window.dispatchEvent(new CustomEvent('app:open-profile', { detail: peerAuthor }));
  };

  const handleHideDialog = async () => {
    setMenuOpen(false);
    if (!confirm(`Убрать диалог с ${peerAuthor}?`)) return;
    await c.clearAllPending();
    await c.syncRead();
    const { makeDirectRoomKey, hideDirectDialog } = await import('./Dmlist');
    const rk = makeDirectRoomKey(currentAuthor, peerAuthor);
    await hideDirectDialog(rk, currentAuthor);
    onClose();
  };

  const handleOpenSearch = () => {
    setMenuOpen(false);
    setSearchOpen(true);
    setSearchMode('chat');
    setSearchQuery('');
  };

  const handleCloseSearch = () => {
    if (window.history.state?.__dmChatSearch) {
      window.history.back();
      return;
    }
    setSearchOpen(false);
    setSearchMode('chat');
    setSearchQuery('');
    setMatchIds([]);
    setMatchCursor(0);
  };

  const handleCancelEdit = () => {
    if (window.history.state?.__dmChatEdit) {
      window.history.back();
      return;
    }
    c.setEditingMsgId(null);
    c.setText('');
  };

  const handleSelectSearchMatch = (msgId: string) => {
    const idx = matchIds.indexOf(msgId);
    if (idx !== -1) setMatchCursor(idx);
    setSearchMode('chat');
  };

  const handlePrevMatch = () => {
    if (matchIds.length <= 1) return;
    setMatchCursor((prev) => (prev - 1 + matchIds.length) % matchIds.length);
  };

  const handleNextMatch = () => {
    if (matchIds.length <= 1) return;
    setMatchCursor((prev) => (prev + 1) % matchIds.length);
  };

  const currentMatchId = searchOpen
    ? matchIds.length > 0
      ? matchIds[matchCursor] || null
      : null
    : jumpMsgId;

  return (
    <div
      className={`chat-overlay ${themeClass} ${searchOpen ? 'is-searching' : ''} ${
        c.editingMsgId ? 'is-editing' : ''
      }`}
      style={vvStyle}
    >
      <div className="chat-inner">
        {menuOpen && (
          <div
            className="chat-menu-backdrop"
            onTouchStart={(e) => e.stopPropagation()}
            onMouseDown={(e) => e.stopPropagation()}
            onClick={() => setMenuOpen(false)}
          />
        )}

        {searchOpen ? (
          <ChatSearchBar
            query={searchQuery}
            totalMatches={matchIds.length}
            activeMatchIndex={matchCursor}
            viewMode={searchMode}
            onToggleViewMode={() => setSearchMode((m) => (m === 'chat' ? 'list' : 'chat'))}
            onQueryChange={setSearchQuery}
            onPrev={handlePrevMatch}
            onNext={handleNextMatch}
            onClose={handleCloseSearch}
          />
        ) : (
          <div className="chat-top-bar">
            <button
              type="button"
              className="chat-sq-btn"
              onClick={async () => {
                setMenuOpen(false);
                await c.clearAllPending();
                await c.syncRead();
                onClose();
              }}
              aria-label="Назад"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                <line x1="19" y1="12" x2="5" y2="12" />
                <polyline points="12 19 5 12 12 5" />
              </svg>
            </button>

            <div
              role="button"
              tabIndex={0}
              className="chat-top-title chat-top-title-btn chat-top-peer"
              onClick={async () => {
                setMenuOpen(false);
                await c.clearAllPending();
                await c.syncRead();
                openPeerProfile();
              }}
            >
              <div
                className={`chat-top-peer-avatar ${!peerAvatar ? 'is-placeholder' : ''}`}
                style={{
                  flex: '0 0 44px',
                  width: 44,
                  height: 44,
                  minWidth: 44,
                  maxWidth: 44,
                  minHeight: 44,
                  maxHeight: 44,
                }}
              >
                {peerAvatar ? (
                  <img
                    src={peerAvatar}
                    alt={peerAuthor}
                    style={{ width: 44, height: 44, objectFit: 'cover', display: 'block' }}
                  />
                ) : (
                  <div style={{ width: 44, height: 44, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <SparkArt />
                  </div>
                )}
              </div>
              <span className="chat-top-peer-name">{peerAuthor}</span>
            </div>

            <div className="chat-menu-anchor">
              <button
                type="button"
                className="chat-sq-btn"
                onClick={() => setMenuOpen((v) => !v)}
                aria-label="Меню диалога"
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
                    onClick={handleHideDialog}
                  >
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <line x1="18" y1="6" x2="6" y2="18" />
                      <line x1="6" y1="6" x2="18" y2="18" />
                    </svg>
                    <span>Убрать диалог</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        <ChatList
          messages={c.messages}
          loading={c.loading}
          currentAuthor={currentAuthor}
          editingMsgId={c.editingMsgId}
          isDirect
          searchOpen={searchOpen}
          searchMode={searchMode}
          searchQuery={searchOpen ? searchQuery : ''}
          activeMatchId={currentMatchId}
          onSelectSearchMatch={handleSelectSearchMatch}
          onEdit={async (m) => {
            await c.clearAllPending();
            c.setEditingMsgId(m.id);
            c.setText(m.text);
          }}
          onDelete={c.handleDeleteMsg}
        />

        {!searchOpen && (
          <ChatInputBar
            text={c.text}
            pendingFiles={c.pendingFiles}
            editingMsgId={c.editingMsgId}
            sending={c.sending}
            onTextChange={c.setText}
            onFilesSelect={c.handleFilesSelect}
            onRemoveFile={c.removePendingFile}
            onCancelEdit={handleCancelEdit}
            onSubmit={c.handleSend}
          />
        )}
      </div>
    </div>
  );
}
