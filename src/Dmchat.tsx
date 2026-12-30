import React, { useEffect, useState } from 'react';
import { useDirectChatController } from './Dmhook';
import { useHistoryGuard } from './History';
import { fetchUserIdentities, formatAuthorNick } from './Identity';
import ChatList from './Msgs';
import ChatInputBar from './Input';
import ChatSearchBar from './Chatsearch';
import Dmchathead from './Dmchathead';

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
  const [peerDisplayNick, setPeerDisplayNick] = useState<string>(peerAuthor);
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
    fetchUserIdentities([peerAuthor]).then((map) => {
      if (!active) return;
      const rec = map.get(peerAuthor.toLowerCase());
      setPeerAvatar(rec?.avatarUrl || null);
      setPeerDisplayNick(formatAuthorNick(peerAuthor, rec, 'direct'));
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

  const handleHideDialog = async () => {
    setMenuOpen(false);
    if (!confirm(`Убрать диалог с ${peerDisplayNick}?`)) return;
    await c.clearAllPending();
    await c.syncRead();
    const { makeDirectRoomKey, hideDirectDialog } = await import('./Dmlist');
    const rk = makeDirectRoomKey(currentAuthor, peerAuthor);
    await hideDirectDialog(rk, currentAuthor);
    onClose();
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

  const currentMatchId = searchOpen
    ? matchIds.length > 0
      ? matchIds[matchCursor] || null
      : null
    : focusedMsgId;

  return (
    <div className={`chat-overlay ${searchOpen ? 'is-searching' : ''} ${themeClass}`}>
      <div className="chat-inner">
        {searchOpen ? (
          <ChatSearchBar
            query={searchQuery}
            viewMode={searchMode}
            totalMatches={matchIds.length}
            activeMatchIndex={matchCursor}
            onQueryChange={setSearchQuery}
            onToggleViewMode={() => setSearchMode((m) => (m === 'chat' ? 'list' : 'chat'))}
            onPrev={() =>
              matchIds.length > 1 && setMatchCursor((prev) => (prev - 1 + matchIds.length) % matchIds.length)
            }
            onNext={() =>
              matchIds.length > 1 && setMatchCursor((prev) => (prev + 1) % matchIds.length)
            }
            onClose={handleCloseSearch}
          />
        ) : (
          <Dmchathead
            peerDisplayNick={peerDisplayNick}
            peerAvatar={peerAvatar}
            menuOpen={menuOpen}
            onBack={async () => {
              await c.clearAllPending();
              await c.syncRead();
              onClose();
            }}
            onOpenProfile={async () => {
              await c.clearAllPending();
              await c.syncRead();
              window.dispatchEvent(new CustomEvent('app:open-profile', { detail: peerAuthor }));
            }}
            onToggleMenu={() => setMenuOpen((v) => !v)}
            onCloseMenu={() => setMenuOpen(false)}
            onOpenSearch={() => {
              setMenuOpen(false);
              setFocusedMsgId(null);
              setMatchIds([]);
              setMatchCursor(0);
              setSearchOpen(true);
              setSearchMode('chat');
              setSearchQuery('');
            }}
            onHideDialog={handleHideDialog}
          />
        )}

        <ChatList
          messages={c.messages}
          loading={c.loading}
          loadingOlder={c.loadingOlder}
          hasMoreOlder={c.hasMoreOlder}
          firstUnreadId={c.firstUnreadId}
          onLoadOlder={c.loadOlderMessages}
          currentAuthor={currentAuthor}
          editingMsgId={c.editingMsgId}
          isDirect
          searchOpen={searchOpen}
          searchMode={searchMode}
          searchQuery={searchOpen ? searchQuery : ''}
          activeMatchId={currentMatchId}
          onSelectSearchResult={(msgId) => {
            const idx = matchIds.indexOf(msgId);
            if (idx !== -1) setMatchCursor(idx);
            setSearchMode('chat');
          }}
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
