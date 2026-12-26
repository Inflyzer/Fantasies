import React, { useEffect, useState } from 'react';
import { supabase } from './Client';
import { useDirectChatController } from './Dmhook';
import { SparkArt } from './Arts';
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
  onGoHome,
}: Props) {
  const c = useDirectChatController(currentAuthor, peerAuthor, onRead);
  const [peerAvatar, setPeerAvatar] = useState<string | null>(null);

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

  const openPeerProfile = () => {
    window.dispatchEvent(new CustomEvent('app:open-profile', { detail: peerAuthor }));
  };

  return (
    <div className={`chat-overlay ${themeClass}`}>
      <div className="chat-inner">
        <div className="chat-top-bar">
          <button
            type="button"
            className="btn-ghost chat-back-btn"
            aria-label="Назад"
            onClick={async () => {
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
            className="chat-top-title chat-top-title-btn"
            onClick={async () => {
              await c.clearAllPending();
              await c.syncRead();
              openPeerProfile();
            }}
          >
            <span
              className={`avatar ${!peerAvatar ? 'is-placeholder' : ''}`}
              style={{ width: 26, height: 26, borderRadius: 8, flexShrink: 0 }}
            >
              {peerAvatar ? (
                <img src={peerAvatar} alt={peerAuthor} className="avatar-img" />
              ) : (
                <SparkArt />
              )}
            </span>
            <span
              style={{
                fontWeight: 700,
                fontSize: 15,
                color: '#fff',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              {peerAuthor}
            </span>
          </button>

          <button
            type="button"
            className="btn-ghost chat-home-btn"
            aria-label="В главное меню"
            onClick={async () => {
              await c.clearAllPending();
              await c.syncRead();
              onGoHome();
            }}
            title="В главное меню"
          >
            ⌂
          </button>
        </div>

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
