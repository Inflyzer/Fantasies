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
  initialFocusId?: string | null;
  themeClass?: string;
  onRead?: () => void;
  onClose: () => void;
  onGoHome: () => void;
}

export default function DirectChat({
  currentAuthor,
  peerAuthor,
  initialFocusId = null,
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
  const [focusedMsgId, setFocusedMsgId] = useState<string | null>(initialFocusId);

  useEffect(() => {
    setFocusedMsgId(initialFocusId || null);
  }, [initialFocusId]);

  useEffect(() => {
    return () => {
      c.flushDraftToCloud();
    };
  }, [c.flushDraftToCloud]);

  useHistoryGuard(searchOpen, '__dmSearch', () => {
    setSearchOpen(false);
    setSearchMode('chat');
    setSearchQuery('');
    setMatchIds([]);
    setMatchCursor(0);
    return true;
  });

  useHistoryGuard(Boolean(c.editingMsgId), '__dmEdit', () => {
    c.cancelEditingMsg();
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

  const openPeerProfile = async () => {
    await c.flushDraftToCloud();
    window.dispatchEvent(new CustomEvent('app:open-profile', { detail: peerAuthor }));
  };

  const handleHideDialog = async () => {
    setMenuOpen(false);
    if (!confirm(`Убрать диалог с ${peerAuthor}?`)) return;
    await c.flushDraftToCloud();
    await c.clearAllPending();
    await c.syncRead();
    const { makeDirectRoomKey, hideDirectDialog } = await import('./Dmlist');
    const rk = makeDirectRoomKey(currentAuthor, peerAuthor);
    await hideDirectDialog(rk, currentAuthor);
    onClose();
  };

  const handleOpenSearch = () => {
    setMenuOpen(false);
    setFocusedMsgId(null);
    setSearchOpen(true);
    setSearchMode('chat');
    setSearchQuery('');
  };

  const handleCloseSearch = () => {
    if (window.history.state?.__dmSearch) {
      window.history.back();
      return;
    }
    setSearchOpen(false);
    setSearchMode('chat');
    setSearchQuery('');
    setMatchIds([]);
    setMatchCursor(0);
  };

  const handleSelectFromList = (msgId: string) => {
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
    : focusedMsgId;

  return (
    <div className={`chat-overlay ${searchOpen ? 'is-searching' : ''} ${themeClass}`}>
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
            mode={searchMode}
            totalMatches={matchIds.length}
            activeMatchIndex={matchCursor}
            onQueryChange={setSearchQuery}
            onToggleMode={() => setSearchMode((m) => (m === 'chat' ? 'list' : 'chat'))}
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
                await c.flushDraftToCloud();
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
                await openPeerProfile();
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
          peerAuthor={peerAuthor}
          peerAvatar={peerAvatar}
          searchOpen={searchOpen}
          searchMode={searchMode}
          searchQuery={searchOpen ? searchQuery : ''}
          activeMatchId={currentMatchId}
          onSelectSearchResult={handleSelectFromList}
          onEdit={async (m) => {
            await c.clearAllPending();
            c.startEditingMsg(m);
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
            onCancelEdit={() => {
              if (window.history.state?.__dmEdit) {
                window.history.back();
                return;
              }
              c.cancelEditingMsg();
            }}
            onSubmit={c.handleSend}
          />
        )}
      </div>
    </div>
  );
}
