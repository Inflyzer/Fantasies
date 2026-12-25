import React, { useEffect, useState } from 'react';
import { supabase } from './Db';
import { useDirectController } from './DmLogic';
import { type ChatMessage, type ForwardTarget, type PendingForwardBatch, formatQuotePreview } from './ChatTypes';
import { dispatchForwardMessages } from './ForwardSend';
import { SparkArt } from './Arts';
import ChatList from './Msgs';
import ChatInputBar from './Input';
import MsgPopup, { type PopupState } from './MsgPopup';
import MsgSelectBar from './MsgSelectBar';
import ForwardModal from './ForwardModal';
import './ChatMenus.css';
import './Forward.css';

interface Props {
  currentAuthor: string;
  peerAuthor: string;
  initialForward?: PendingForwardBatch | null;
  onRead?: () => void;
  onClose: () => void;
  onGoHome: () => void;
  onNavigateForward?: (target: ForwardTarget, batch: PendingForwardBatch) => void;
}

export default function DirectChat({
  currentAuthor,
  peerAuthor,
  initialForward = null,
  onRead,
  onClose,
  onGoHome,
  onNavigateForward,
}: Props) {
  const c = useDirectController(currentAuthor, peerAuthor, onRead);
  const [peerAvatar, setPeerAvatar] = useState<string | null>(null);
  const [popup, setPopup] = useState<PopupState | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [forwardBatch, setForwardBatch] = useState<PendingForwardBatch | null>(null);
  const [pendingForward, setPendingForward] = useState<PendingForwardBatch | null>(initialForward);

  useEffect(() => {
    supabase
      .from('user_avatars')
      .select('url')
      .ilike('author', peerAuthor)
      .maybeSingle()
      .then(({ data }) => setPeerAvatar(data?.url || null));
  }, [peerAuthor]);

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
        { type: 'direct', title: peerAuthor, peerAuthor },
      ]);
      if (c.text.trim() || c.pendingFiles.length > 0) {
        await c.handleSend();
      }
      return;
    }
    await c.handleSend(e);
  };

  return (
    <div className="chat-overlay ptheme-malachite">
      <div className="chat-inner">
        <div className="chat-top-bar">
          <button
            type="button"
            className="btn-ghost chat-back-btn"
            onClick={async () => {
              await c.clearAllPending();
              await c.syncRead();
              onClose();
            }}
          >
            ← Назад
          </button>
          <div
            className="breadcrumbs"
            style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, cursor: 'pointer' }}
            onClick={() => window.dispatchEvent(new CustomEvent('app:open-profile', { detail: peerAuthor }))}
          >
            <span className={`avatar ${!peerAvatar ? 'is-placeholder' : ''}`} style={{ width: 24, height: 24 }}>
              {peerAvatar ? <img src={peerAvatar} alt={peerAuthor} className="avatar-img" /> : <SparkArt />}
            </span>
            <span>{peerAuthor}</span>
          </div>
          <button
            type="button"
            className="btn-ghost chat-home-btn"
            onClick={async () => {
              await c.clearAllPending();
              await c.syncRead();
              onGoHome();
            }}
          >
            ⌂
          </button>
        </div>

        <ChatList
          messages={c.messages}
          loading={c.loading}
          currentAuthor={currentAuthor}
          editingMsgId={c.editingMsgId}
          selectedIds={selectedIds}
          onShortClick={(m, x, y) => {
            if (selectedIds.size > 0) toggleSelect(m.id);
            else setPopup({ msg: m, x, y });
          }}
          onLongPress={(m) => {
            setPopup(null);
            toggleSelect(m.id);
          }}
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
          if (target.type === 'direct' && target.peerAuthor?.toLowerCase() === peerAuthor.toLowerCase()) {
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
