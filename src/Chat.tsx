import React from 'react';
import { getComboKey } from './Tree';
import { useChatController } from './Logic';
import ChatHeader from './ChatHeader';
import ChatList from './Msgs';
import ChatInputBar from './Input';

interface Props {
  path: string[];
  currentAuthor: string;
  onRead?: () => void;
  onClose: () => void;
  onGoHome: () => void;
}

export default function Chat({
  path,
  currentAuthor,
  onRead,
  onClose,
  onGoHome,
}: Props) {
  const comboKey = getComboKey(path);
  const c = useChatController(path, comboKey, currentAuthor, onRead);

  return (
    <div className="chat-overlay">
      <div className="chat-inner">
        <ChatHeader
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
