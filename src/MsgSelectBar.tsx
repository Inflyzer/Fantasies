import React from 'react';

interface Props {
  selectedCount: number;
  canDeleteAll: boolean;
  onCancel: () => void;
  onForward: () => void;
  onCopy: () => void;
  onDelete: () => void;
  onReply: () => void;
}

export default function MsgSelectBar({
  selectedCount,
  canDeleteAll,
  onCancel,
  onForward,
  onCopy,
  onDelete,
  onReply,
}: Props) {
  const hasAny = selectedCount > 0;

  return (
    <div className="msg-select-bar">
      <button type="button" className="msg-select-cancel" onClick={onCancel} title="Отменить выделение">
        ✕
      </button>
      <button type="button" className="msg-select-btn" disabled={!hasAny} onClick={onForward}>
        Переслать
      </button>
      <button type="button" className="msg-select-btn" disabled={!hasAny} onClick={onCopy}>
        Копировать
      </button>
      <button
        type="button"
        className="msg-select-btn is-danger"
        disabled={!hasAny || !canDeleteAll}
        onClick={onDelete}
      >
        Удалить
      </button>
      <button type="button" className="msg-select-btn" disabled={!hasAny} onClick={onReply}>
        Ответить
      </button>
    </div>
  );
}
