import React, { useState } from 'react';
import { getComboKey } from './Tree';
import { CATEGORIES_META, type CategoryId } from './Link';
import { useChatController } from './Logic';
import { type ChatMessage, type ForwardTarget, type PendingForwardBatch, formatQuotePreview } from './ChatTypes';
import { dispatchForwardMessages } from './ForwardSend';
import ChatHeader from './ChatHeader';
import ChatList from './Msgs';
import ChatInputBar from './Input';
import MsgPopup, { type PopupState } from './MsgPopup';
import MsgSelectBar from './MsgSelectBar';
import ForwardModal from './ForwardModal';
import './ChatMenus.css';
import './Forward.css';

interface Props {
  category: CategoryId;
  path: string[];
  currentAuthor: string;
  initialForward?: PendingForwardBatch | null;
  onRead?: () => void;
  onClose: () => void;
  onGoHome: () => void;
  onNavigateForward?: (target: ForwardTarget, batch: PendingForwardBatch) => void;
}

export default function Chat({
  category,
  path,
  currentAuthor,
  initialForward = null,
  onRead,
  onClose,
  onGoHome,
  onNavigateForward,
}: Props) {
  const comboKey = getComboKey(path);
  const c = useChatController(category, path, comboKey, currentAuthor, onRead);
  const [popup, setPopup] = useState<PopupState | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [forwardBatch, setForwardBatch] = useState<PendingForwardBatch | null>(null);
  const [pendingForward, setPendingForward] = useState<PendingForwardBatch | null>(initialForward);

  const selectedMsgs = c.messages.filter((m) => selectedIds.has(m.id));
  const canDeleteAll = selectedMsgs.length > 0 && selectedMsgs.every((m) => m.author === currentAuthor);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleShortClick = (m: ChatMessage, x: number, y: number) => {
    if (selectedIds.size > 0) {
      toggleSelect(m.id);
      return;
    }
    setPopup({ msg: m, x, y });
  };

  const handleLongPress = (m: ChatMessage) => {
    setPopup(null);
    toggleSelect(m.id);
  };

  const copyMsgsText = (list: ChatMessage[]) => {
    const txt = list.map((m) => m.text).filter(Boolean).join('\n');
    if (txt) navigator.clipboard?.writeText(txt).catch(() => {});
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (pendingForward) {
      const fwd = pendingForward;
      setPendingForward(null);
      await dispatchForwardMessages(currentAuthor, fwd.messages, [
        { type: 'branch', title: path.join(' + '), category, path, comboKey },
      ]);
      if (c.text.trim() || c.pendingFiles.length > 0) {
        await c.handleSend();
      }
      return;
    }
    await c.handleSend(e);
  };

  return (
    <div className={`chat-overlay ${CATEGORIES_META[category].themeClass}`}>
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
          selectedIds={selectedIds}
          onShortClick={handleShortClick}
          onLongPress={handleLongPress}
        />

        {selectedIds.size > 0 ? (
          <MsgSelectBar
            selectedCount={selectedIds.size}
            canDeleteAll={canDeleteAll}
            onCancel={() => setSelectedIds(new Set())}
            onForward={() => {
              setForwardBatch({ messages: selectedMsgs });
              setSelectedIds(new Set());
            }}
            onCopy={() => {
              copyMsgsText(selectedMsgs);
              setSelectedIds(new Set());
            }}
            onDelete={async () => {
              if (!canDeleteAll) return;
              await c.deleteMessagesByIds(selectedMsgs.map((m) => m.id));
              setSelectedIds(new Set());
            }}
            onReply={() => {
              c.setReplyQuotes(
                selectedMsgs.map((m) => ({ id: m.id, author: m.author, text: formatQuotePreview(m) }))
              );
              setSelectedIds(new Set());
            }}
          />
        ) : (
          <ChatInputBar
            text={c.text}
            pendingFiles={c.pendingFiles}
            editingMsgId={c.editingMsgId}
            replyQuotes={c.replyQuotes}
            pendingForward={pendingForward}
            sending={c.sending}
            onTextChange={c.setText}
            onFilesSelect={c.handleFilesSelect}
            onRemoveFile={c.removePendingFile}
            onCancelEdit={() => {
              c.setEditingMsgId(null);
              c.setText('');
            }}
            onCancelQuotes={() => c.setReplyQuotes([])}
            onCancelForward={() => setPendingForward(null)}
            onSubmit={handleSubmit}
          />
        )}
      </div>

      <MsgPopup
        popup={popup}
        isMine={popup?.msg.author === currentAuthor}
        onClose={() => setPopup(null)}
        onEdit={(m) => {
          c.setEditingMsgId(m.id);
          c.setText(m.text);
        }}
        onReplyOrRemind={(m) =>
          c.setReplyQuotes([{ id: m.id, author: m.author, text: formatQuotePreview(m) }])
        }
        onCopy={(m) => copyMsgsText([m])}
        onForward={(m) => setForwardBatch({ messages: [m] })}
        onDelete={(m) => c.deleteMessagesByIds([m.id])}
      />

      <ForwardModal
        open={Boolean(forwardBatch)}
        currentAuthor={currentAuthor}
        messages={forwardBatch?.messages || []}
        onClose={() => setForwardBatch(null)}
        onSelectSingle={(target) => {
          const batch = forwardBatch!;
          setForwardBatch(null);
          if (target.type === 'branch' && target.category === category && target.comboKey === comboKey) {
            setPendingForward(batch);
          } else if (onNavigateForward) {
            onNavigateForward(target, batch);
          }
        }}
        onMultiSent={() => setForwardBatch(null)}
      />
    </div>
  );
}
