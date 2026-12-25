import React from 'react';
import { type ChatMessage } from './ChatTypes';

export interface PopupState {
  msg: ChatMessage;
  x: number;
  y: number;
}

interface Props {
  popup: PopupState | null;
  isMine: boolean;
  onClose: () => void;
  onEdit: (m: ChatMessage) => void;
  onReplyOrRemind: (m: ChatMessage) => void;
  onCopy: (m: ChatMessage) => void;
  onForward: (m: ChatMessage) => void;
  onDelete: (m: ChatMessage) => void;
}

export default function MsgPopup({
  popup,
  isMine,
  onClose,
  onEdit,
  onReplyOrRemind,
  onCopy,
  onForward,
  onDelete,
}: Props) {
  if (!popup) return null;

  const menuWidth = 196;
  const menuHeight = isMine ? 235 : 150;
  const left = Math.min(Math.max(12, popup.x - menuWidth / 2), window.innerWidth - menuWidth - 12);
  const top =
    popup.y + menuHeight + 16 > window.innerHeight
      ? Math.max(16, popup.y - menuHeight - 10)
      : Math.max(16, popup.y + 10);

  const run = (fn: () => void) => {
    onClose();
    fn();
  };

  return (
    <>
      <div className="msg-popup-backdrop" onClick={onClose} />
      <div className="msg-popup-menu" style={{ left, top }}>
        {isMine ? (
          <>
            {popup.msg.text?.trim() && (
              <button type="button" className="msg-popup-item" onClick={() => run(() => onEdit(popup.msg))}>
                <span>Изменить</span>
              </button>
            )}
            <button type="button" className="msg-popup-item" onClick={() => run(() => onReplyOrRemind(popup.msg))}>
              <span>Напомнить</span>
            </button>
            <button type="button" className="msg-popup-item" onClick={() => run(() => onCopy(popup.msg))}>
              <span>Копировать</span>
            </button>
            <button type="button" className="msg-popup-item" onClick={() => run(() => onForward(popup.msg))}>
              <span>Переслать</span>
            </button>
            <button
              type="button"
              className="msg-popup-item is-danger"
              onClick={() => run(() => onDelete(popup.msg))}
            >
              <span>Удалить</span>
            </button>
          </>
        ) : (
          <>
            <button type="button" className="msg-popup-item" onClick={() => run(() => onReplyOrRemind(popup.msg))}>
              <span>Ответить</span>
            </button>
            <button type="button" className="msg-popup-item" onClick={() => run(() => onCopy(popup.msg))}>
              <span>Копировать</span>
            </button>
            <button type="button" className="msg-popup-item" onClick={() => run(() => onForward(popup.msg))}>
              <span>Переслать</span>
            </button>
          </>
        )}
      </div>
    </>
  );
}
