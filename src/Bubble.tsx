import React from 'react';
import { type AttachmentItem, type ChatMessage } from './Types';
import { SparkArt } from './Arts';
import { MsgFile } from './Attach';

interface Props {
  msg: ChatMessage;
  isMine: boolean;
  isDirect: boolean;
  displayAuthor?: string;
  avatarUrl?: string;
  isActiveMatch: boolean;
  isMenuTarget: boolean;
  searchQuery: string;
  nodeRef: (el: HTMLDivElement | null) => void;
  formatMsgTime: (iso: string) => string;
  renderHighlighted: (text: string, query: string) => React.ReactNode;
  onPreviewImg: (url: string) => void;
  onOpenMenu: (msg: ChatMessage, isMine: boolean) => void;
}

function getOrderedFiles(m: ChatMessage): AttachmentItem[] {
  let raw: AttachmentItem[] = [];
  if (Array.isArray(m.attachments) && m.attachments.length > 0) {
    raw = m.attachments;
  } else if (m.file_url) {
    raw = [{ url: m.file_url, name: m.file_name || 'Файл', type: m.file_type || '' }];
  }
  if (raw.length <= 1) return raw;

  const media: AttachmentItem[] = [];
  const audio: AttachmentItem[] = [];
  for (const item of raw) {
    if ((item.type || '').startsWith('audio/')) audio.push(item);
    else media.push(item);
  }
  return [...media, ...audio];
}

function openAuthorProfile(author: string) {
  if (!author) return;
  window.dispatchEvent(new CustomEvent('app:open-profile', { detail: author }));
}

export default function Bubble({
  msg,
  isMine,
  isDirect,
  displayAuthor,
  avatarUrl,
  isActiveMatch,
  isMenuTarget,
  searchQuery,
  nodeRef,
  formatMsgTime,
  renderHighlighted,
  onPreviewImg,
  onOpenMenu,
}: Props) {
  const files = getOrderedFiles(msg);
  const hasText = Boolean(msg.text && msg.text.trim());
  const canOpenMenu = isMine || hasText;
  const shownName = displayAuthor || msg.author;

  const handleTap = (e: React.MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (target.closest('img, video, audio, a, button, input, .custom-audio')) return;

    const sel = window.getSelection()?.toString();
    if (sel && sel.length > 0) return;

    if (!canOpenMenu) return;
    onOpenMenu(msg, isMine);
  };

  if (isMine) {
    return (
      <div
        ref={nodeRef}
        onClick={handleTap}
        className={`chat-msg mine is-tappable ${isActiveMatch ? 'is-search-focus' : ''} ${
          isMenuTarget ? 'is-menu-target' : ''
        }`}
      >
        {files.map((f, i) => (
          <MsgFile key={i} file={f} onPreview={onPreviewImg} />
        ))}
        {msg.text && (
          <div className="chat-msg-text">{renderHighlighted(msg.text, searchQuery)}</div>
        )}
        <div className="chat-msg-footer">
          <span className="chat-msg-time">{formatMsgTime(msg.created_at)}</span>
        </div>
      </div>
    );
  }

  if (isDirect) {
    return (
      <div
        ref={nodeRef}
        onClick={handleTap}
        className={`chat-msg is-peer-direct ${canOpenMenu ? 'is-tappable' : ''} ${
          isActiveMatch ? 'is-search-focus' : ''
        } ${isMenuTarget ? 'is-menu-target' : ''}`}
      >
        {files.map((f, i) => (
          <MsgFile key={i} file={f} onPreview={onPreviewImg} />
        ))}
        {msg.text && (
          <div className="chat-msg-text">{renderHighlighted(msg.text, searchQuery)}</div>
        )}
        <div className="chat-msg-footer">
          <span className="chat-msg-time">{formatMsgTime(msg.created_at)}</span>
        </div>
      </div>
    );
  }

  return (
    <div className="chat-msg-row">
      <button
        type="button"
        className={`chat-msg-avatar ${!avatarUrl ? 'is-placeholder' : ''}`}
        onClick={() => openAuthorProfile(msg.author)}
        aria-label={`Страница ${shownName}`}
      >
        {avatarUrl ? <img src={avatarUrl} alt={shownName} /> : <SparkArt />}
      </button>

      <div
        ref={nodeRef}
        onClick={handleTap}
        className={`chat-msg ${canOpenMenu ? 'is-tappable' : ''} ${
          isActiveMatch ? 'is-search-focus' : ''
        } ${isMenuTarget ? 'is-menu-target' : ''}`}
      >
        <div className="chat-msg-author">{shownName}</div>
        {files.map((f, i) => (
          <MsgFile key={i} file={f} onPreview={onPreviewImg} />
        ))}
        {msg.text && (
          <div className="chat-msg-text">{renderHighlighted(msg.text, searchQuery)}</div>
        )}
        <div className="chat-msg-footer">
          <span className="chat-msg-time">{formatMsgTime(msg.created_at)}</span>
        </div>
      </div>
    </div>
  );
}
