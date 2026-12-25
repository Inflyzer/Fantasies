import React from 'react';
import { type CategoryId } from './Types';
import { CATEGORIES_META } from './Catalog';
import { getComboKey } from './Tree';
import { useChatController } from './Chathook';
import ChatHeader from './Chathead';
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
  onGoHome,
}: Props) {
  const comboKey = getComboKey(path);
  const c = useChatController(category, path, comboKey, currentAuthor, onRead);
  const themeClass = CATEGORIES_META[category].themeClass;

  return (
    <div className={`chat-overlay ${themeClass}`}>
      <div className="chat-inner">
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
          onGoHome={async () => {
            await c.clearAllPending();
            await c.syncRead();
            onGoHome();
          }}
          onToggleSub={c.handleToggleSub}
          onToggleLike={c.handleLocalLike}
        />

        <ChatList
          messages={c.messages}
          loading={c.loading}
          currentAuthor={currentAuthor}
          editingMsgId={c.editingMsgId}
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
