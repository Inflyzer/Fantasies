import React, { useEffect, useMemo, useState } from 'react';
import { supabase } from './Client';
import { useDirectChatController } from './Dmhook';
import { makeDirectRoomKey, hideDirectDialog } from './Dmlist';
import { SparkArt } from './Arts';
import ChatSearchBar from './Chatsearch';
import ChatList from './Msgs';
import ChatInputBar from './Input';

interface Props {
  currentAuthor: string;
  peerAuthor: string;
  themeClass?: string;
  onRead?: () => void;
  onClose: () => void;
  onGoHome: () => void;
}

export default function DirectChat({
  currentAuthor,
  peerAuthor,
  themeClass = 'ptheme-malachite',
  onRead,
  onClose,
}: Props) {
  const c = useDirectChatController(currentAuthor, peerAuthor, onRead);
  const [peerAvatar, setPeerAvatar] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);

  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [matchCursor, setMatchCursor] = useState(0);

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

  const matchedIds = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!searchOpen || !q) return [];
    return c.messages
      .filter((m) => (m.text || '').toLowerCase().includes(q))
      .map((m) => m.id);
  }, [c.messages, searchOpen, searchQuery]);

  const activeMatchIndex =
    matchedIds.length > 0 ? Math.min(matchCursor, matchedIds.length - 1) : 0;
  const activeMatchId = matchedIds[activeMatchIndex] || null;

  const handleOpenSearch = () => {
    setMenuOpen(false);
    setSearchOpen(true);
    setSearchQuery('');
    setMatchCursor(0);
  };

  const handleCloseSearch = () => {
    setSearchOpen(false);
    setSearchQuery('');
    setMatchCursor(0);
  };

  const handleQueryChange = (val: string) => {
    setSearchQuery(val);
    const q = val.trim().toLowerCase();
    if (!q) {
      setMatchCursor(0);
      return;
    }
    const count = c.messages.filter((m) => (m.text || '').toLowerCase().includes(q)).length;
    setMatchCursor(count > 0 ? count - 1 : 0);
  };

  const handlePrevMatch = () => {
    if (matchedIds.length === 0) return;
    setMatchCursor((prev) => (prev <= 0 ? matchedIds.length - 1 : prev - 1));
  };

  const handleNextMatch = () => {
    if (matchedIds.length === 0) return;
    setMatchCursor((prev) => (prev >= matchedIds.length - 1 ? 0 : prev + 1));
  };

  const handleHideDialog = async () => {
    setMenuOpen(false);
    if (!confirm(`Скрыть диалог с ${peerAuthor}?`)) return;
    await c.clearAllPending();
    const roomKey = makeDirectRoomKey(currentAuthor, peerAuthor);
    await hideDirectDialog(roomKey, currentAuthor);
    onRead?.();
    onClose();
  };

  const openPeerProfile = () => {
    window.dispatchEvent(new CustomEvent('app:open-profile', { detail: peerAuthor }));
  };

  return (
    <div className={`chat-overlay ${themeClass}`}>
      {menuOpen && (
        <div
          className="chat-menu-backdrop"
          onTouchStart={(e) => e.stopPropagation()}
          onMouseDown={(e) => e.stopPropagation()}
          onClick={() => setMenuOpen(false)}
        />
      )}

      <div className="chat-inner">
        {searchOpen ? (
          <ChatSearchBar
            query={searchQuery}
            totalMatches={matchedIds.length}
            activeMatchIndex={activeMatchIndex}
            onQueryChange={handleQueryChange}
            onPrev={handlePrevMatch}
            onNext={handleNextMatch}
            onClose={handleCloseSearch}
          />
        ) : (
          <div className="chat-top-bar">
            <button
              type="button"
              className="btn-ghost chat-back-btn"
              aria-label="Назад"
              onClick={async () => {
                setMenuOpen(false);
                await c.clearAllPending();
                await c.syncRead();
                onClose();
              }}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                <line x1="19" y1="12" x2="5" y2="12" />
                <polyline points="12 19 5 12 12 5" />
              </svg>
            </button>

            <button
              type="button"
              className="chat-top-title chat-top-title-btn is-dm-header"
              onClick={async () => {
                setMenuOpen(false);
                await c.clearAllPending();
                await c.syncRead();
                openPeerProfile();
              }}
            >
              <span className={`chat-header-avatar ${!peerAvatar ? 'is-placeholder' : ''}`}>
                {peerAvatar ? (
                  <img src={peerAvatar} alt={peerAuthor} />
                ) : (
                  <SparkArt />
                )}
              </span>
              <span className="chat-header-peer-name">{peerAuthor}</span>
            </button>

            <div className="chat-menu-anchor">
              <button
                type="button"
                className="btn-ghost chat-home-btn"
                aria-label="Меню диалога"
                onClick={() => setMenuOpen((v) => !v)}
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
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="11" cy="11" r="7" />
                      <line x1="21" y1="21" x2="16.65" y2="16.65" />
                    </svg>
                    <span>Поиск</span>
                  </button>

                  <button
                    type="button"
                    className="chat-dropdown-item is-danger"
                    onClick={handleHideDialog}
                  >
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                      <line x1="18" y1="6" x2="6" y2="18" />
                      <line x1="6" y1="6" x2="18" y2="18" />
                    </svg>
                    <span>Скрыть диалог</span>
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
          searchQuery={searchOpen ? searchQuery : ''}
          activeMatchId={searchOpen ? activeMatchId : null}
          onEdit={async (m) => {
            await c.clearAllPending();
            c.setEditingMsgId(m.id);
            c.setText(m.text);
          }}
          onDelete={c.handleDeleteMsg}
        />

        <ChatInputBar
          text={c.text}
          pendingFiles={c.pendingFiles}
          editingMsgId={c.editingMsgId}
          sending={c.sending}
          onTextChange={c.setText}
          onFilesSelect={c.handleFilesSelect}
          onRemoveFile={c.removePendingFile}
          onCancelEdit={() => {
            c.setEditingMsgId(null);
            c.setText('');
          }}
          onSubmit={c.handleSend}
        />
      </div>
    </div>
  );
}
