import React from 'react';
import { createPortal } from 'react-dom';
import { type ChatMessage } from './Types';
import { IconCopy, IconEdit, IconTrash } from './Acticons';

interface Props {
  msg: ChatMessage;
  isMine: boolean;
  displayAuthor?: string;
  onClose: () => void;
  onCopy: (text: string) => void;
  onEdit: (msg: ChatMessage) => void;
  onDelete: (id: string) => void;
}

export default function MsgModal({
  msg,
  isMine,
  displayAuthor,
  onClose,
  onCopy,
  onEdit,
  onDelete,
}: Props) {
  const hasText = Boolean(msg.text && msg.text.trim());
  if (!hasText && !isMine) return null;

  const shownName = displayAuthor || msg.author;
  const themeTarget = document.querySelector('.chat-overlay') || document.querySelector('.page-app') || document.body;

  return createPortal(
    <div className="msg-modal-backdrop" onClick={onClose}>
      <div className="msg-modal-card" onClick={(e) => e.stopPropagation()}>
        {hasText && (
          <div
            className="msg-modal-preview"
            onClick={onClose}
            role="button"
            tabIndex={0}
            aria-label="Закрыть меню сообщения"
          >
            {!isMine && shownName && (
              <div className="msg-modal-author">{shownName}</div>
            )}
            <div className="msg-modal-text">{msg.text}</div>
          </div>
        )}

        <div className="msg-modal-actions">
          {hasText && (
            <button
              type="button"
              className="chat-dropdown-item"
              onClick={() => {
                const txt = msg.text;
                onClose();
                onCopy(txt);
              }}
            >
              <IconCopy />
              <span>Скопировать</span>
            </button>
          )}

          {isMine && hasText && (
            <button
              type="button"
              className="chat-dropdown-item"
              onClick={() => {
                onClose();
                onEdit(msg);
              }}
            >
              <IconEdit />
              <span>Изменить</span>
            </button>
          )}

          {isMine && (
            <>
              {hasText && <div className="chat-dropdown-divider" />}
              <button
                type="button"
                className="chat-dropdown-item is-danger"
                onClick={() => {
                  const id = msg.id;
                  onClose();
                  onDelete(id);
                }}
              >
                <IconTrash />
                <span>Удалить</span>
              </button>
            </>
          )}
        </div>
      </div>
    </div>,
    themeTarget
  );
}
