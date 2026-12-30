import React, { useMemo } from 'react';
import { type CategoryId } from './Types';
import { CATEGORIES_META } from './Catalog';
import { supabase } from './Client';
import { getComboKey } from './Tree';
import { useChatController } from './Chathook';
import { useBranchLikes } from './Likehook';
import { useHistoryGuard } from './History';
import { useChatSearch } from './Searchhook';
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
  const comboKey = getComboKey(path, category);
  const c = useChatController(category, path, comboKey, currentAuthor, onRead);
  const likeKeys = useMemo(() => (comboKey ? [comboKey] : []), [comboKey]);
  const { likesMap, togglingKey, toggleLike } = useBranchLikes(
    category,
    likeKeys,
    currentAuthor
  );
  const currentLike = likesMap[comboKey] || { count: 0, liked: false };

  const themeClass = CATEGORIES_META[category].themeClass;
  const s = useChatSearch(c.messages, '__branchSearch');

  useHistoryGuard(Boolean(c.editingMsgId), '__branchEdit', () => {
    c.cancelEditingMsg();
    return true;
  });

  const handleDeleteChat = async () => {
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
    <div className={`chat-overlay ${s.searchOpen ? 'is-searching' : ''} ${themeClass}`}>
      <div className="chat-inner">
        {s.searchOpen ? (
          <ChatSearchBar
            query={s.searchQuery}
            viewMode={s.searchMode}
            totalMatches={s.matchedIds.length}
            activeMatchIndex={s.activeMatchIndex}
            onQueryChange={s.updateQuery}
            onToggleViewMode={s.toggleSearchMode}
            onPrev={s.prevMatch}
            onNext={s.nextMatch}
            onClose={s.closeSearch}
          />
        ) : (
          <ChatHeader
            category={category}
            path={path}
            isSubscribed={c.isSubscribed}
            subLoading={c.subLoading}
            likeCount={currentLike.count}
            isLiked={currentLike.liked}
            likeLoading={togglingKey === comboKey}
            onBack={async () => {
              await c.clearAllPending();
              await c.syncRead();
              onClose();
            }}
            onToggleSub={c.handleToggleSub}
            onToggleLike={() => toggleLike(comboKey)}
            onOpenSearch={s.openSearch}
            onDeleteChat={handleDeleteChat}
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
          category={category}
          editingMsgId={c.editingMsgId}
          searchOpen={s.searchOpen}
          searchMode={s.searchMode}
          searchQuery={s.searchOpen ? s.searchQuery : ''}
          activeMatchId={s.searchOpen ? s.activeMatchId : null}
          onSelectSearchResult={s.selectFromList}
          onEdit={async (m) => {
            await c.clearAllPending();
            c.startEditingMsg(m);
          }}
          onDelete={c.handleDeleteMsg}
        />

        {!s.searchOpen && (
          <ChatInputBar
            text={c.text}
            pendingFiles={c.pendingFiles}
            editingMsgId={c.editingMsgId}
            sending={c.sending}
            onTextChange={c.setText}
            onFilesSelect={c.handleFilesSelect}
            onRemoveFile={c.removePendingFile}
            onCancelEdit={() => {
              if (window.history.state?.__branchEdit) {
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
