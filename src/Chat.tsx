import React, { useEffect, useMemo, useState } from 'react';
import { type CategoryId } from './Types';
import { CATEGORIES_META } from './Catalog';
import { supabase } from './Client';
import { getComboKey } from './Tree';
import { useChatController } from './Chathook';
import { useHistoryGuard } from './History';
import ChatHeader from './Chathead';
import ChatSearchBar from './Chatsearch';
import ChatList from './Msgs';
import ChatInputBar from './Input';

interface Props {
  category: CategoryId;
  path: string[];
  currentAuthor: string;
  onRead?: () => void;
  onClose: () => void;
  onGoHome: () => void;
}

export default function Chat({
  category,
  path,
  currentAuthor,
  onRead,
  onClose,
}: Props) {
  const comboKey = getComboKey(path);
  const c = useChatController(category, path, comboKey, currentAuthor, onRead);
  const themeClass = CATEGORIES_META[category].themeClass;

  const [searchOpen, setSearchOpen] = useState(false);
  const [searchMode, setSearchMode] = useState<'chat' | 'list'>('chat');
  const [searchQuery, setSearchQuery] = useState('');
  const [matchCursor, setMatchCursor] = useState(0);
  const [vvStyle, setVvStyle] = useState<React.CSSProperties | undefined>(undefined);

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

  useHistoryGuard(searchOpen, '__branchChatSearch', () => {
    setSearchOpen(false);
    setSearchMode('chat');
    setSearchQuery('');
    setMatchCursor(0);
    return true;
  });

  useHistoryGuard(Boolean(c.editingMsgId), '__branchChatEdit', () => {
    c.setEditingMsgId(null);
    c.setText('');
    return true;
  });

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
    setSearchOpen(true);
    setSearchMode('chat');
    setSearchQuery('');
    setMatchCursor(0);
  };

  const handleCloseSearch = () => {
    if (window.history.state?.__branchChatSearch) {
      window.history.back();
      return;
    }
    setSearchOpen(false);
    setSearchMode('chat');
    setSearchQuery('');
    setMatchCursor(0);
  };

  const handleCancelEdit = () => {
    if (window.history.state?.__branchChatEdit) {
      window.history.back();
      return;
    }
    c.setEditingMsgId(null);
    c.setText('');
  };

  const handleSelectSearchMatch = (msgId: string) => {
    const idx = matchedIds.indexOf(msgId);
    if (idx !== -1) setMatchCursor(idx);
    setSearchMode('chat');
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

  const handleDeleteChat = async () => {
    if (path.length === 0) return;
    if (!confirm('Удалить этот чат из списка моих чатов?')) return;
    await c.clearAllPending();
    await supabase
      .from('chat_subs')
      .delete()
      .eq('category', category)
      .eq('combo_key', comboKey)
      .eq('author', currentAuthor);
    onRead?.();
    onClose();
  };

  return (
    <div
      className={`chat-overlay ${themeClass} ${searchOpen ? 'is-searching' : ''} ${
        c.editingMsgId ? 'is-editing' : ''
      }`}
      style={vvStyle}
    >
      <div className="chat-inner">
        {searchOpen ? (
          <ChatSearchBar
            query={searchQuery}
            totalMatches={matchedIds.length}
            activeMatchIndex={activeMatchIndex}
            viewMode={searchMode}
            onToggleViewMode={() => setSearchMode((m) => (m === 'chat' ? 'list' : 'chat'))}
            onQueryChange={handleQueryChange}
            onPrev={handlePrevMatch}
            onNext={handleNextMatch}
            onClose={handleCloseSearch}
          />
        ) : (
          <ChatHeader
            category={category}
            path={path}
            isSubscribed={c.isSubscribed}
            subLoading={c.subLoading}
            likesCount={c.localLikes}
            isLiked={c.localLiked}
            likeDisabled={c.localLiking}
            onBack={async () => {
              await c.clearAllPending();
              await c.syncRead();
              onClose();
            }}
            onToggleSub={c.handleToggleSub}
            onToggleLike={c.handleLocalLike}
            onOpenSearch={handleOpenSearch}
            onDeleteChat={handleDeleteChat}
          />
        )}

        <ChatList
          messages={c.messages}
          loading={c.loading}
          currentAuthor={currentAuthor}
          editingMsgId={c.editingMsgId}
          searchOpen={searchOpen}
          searchMode={searchMode}
          searchQuery={searchOpen ? searchQuery : ''}
          activeMatchId={searchOpen ? activeMatchId : null}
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
