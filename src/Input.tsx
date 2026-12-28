import React, { useCallback, useEffect, useRef, useState } from 'react';
import { type PendingFileItem } from './Types';
import { useVoiceRecorder, formatVoiceDuration } from './Mic';
import { useHistoryGuard } from './History';
import PendingGallery from './Pending';
import EmojiBar from './Emoji';

interface Props {
  text: string;
  pendingFiles: PendingFileItem[];
  editingMsgId: string | null;
  sending: boolean;
  onTextChange: (val: string) => void;
  onFilesSelect: (files: File[]) => void;
  onRemoveFile: (id: string) => void;
  onCancelEdit: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

const MAX_FILE_SIZE = 50 * 1024 * 1024;

export default function ChatInputBar({
  text,
  pendingFiles,
  editingMsgId,
  sending,
  onTextChange,
  onFilesSelect,
  onRemoveFile,
  onCancelEdit,
  onSubmit,
}: Props) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [emojiOpen, setEmojiOpen] = useState(false);

  const emojiOpenRef = useRef(false);
  emojiOpenRef.current = emojiOpen;
  const closingHistoryRef = useRef(false);

  const voice = useVoiceRecorder((audioFile) => {
    onFilesSelect([audioFile]);
  });

  useHistoryGuard(emojiOpen, '__chatEmojiPanel', () => {
    closingHistoryRef.current = false;
    setEmojiOpen(false);
    return true;
  });

  const closeEmoji = useCallback(() => {
    if (!emojiOpenRef.current || closingHistoryRef.current) return;
    emojiOpenRef.current = false;
    setEmojiOpen(false);
    if (window.history.state?.__chatEmojiPanel) {
      closingHistoryRef.current = true;
      window.history.back();
    }
  }, []);

  useEffect(() => {
    if (voice.recording && emojiOpen) {
      closeEmoji();
    }
  }, [voice.recording, emojiOpen, closeEmoji]);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    const nextH = Math.min(el.scrollHeight, 120);
    el.style.height = `${Math.max(44, nextH)}px`;
  }, [text, editingMsgId]);

  const isAnyUploading = pendingFiles.some((f) => f.uploading);
  const hasContent = Boolean(text.trim()) || pendingFiles.length > 0;
  const canSend = !sending && !isAnyUploading && hasContent;

  const handleOpenEmoji = () => {
    closingHistoryRef.current = false;
    textareaRef.current?.blur();
    setEmojiOpen(true);
  };

  const handlePickEmoji = (em: string) => {
    const el = textareaRef.current;
    if (!el) {
      if (text.length + em.length <= 500) onTextChange(text + em);
      return;
    }
    const start = typeof el.selectionStart === 'number' ? el.selectionStart : text.length;
    const end = typeof el.selectionEnd === 'number' ? el.selectionEnd : text.length;
    const next = text.slice(0, start) + em + text.slice(end);
    if (next.length > 500) return;
    onTextChange(next);
    requestAnimationFrame(() => {
      if (!textareaRef.current) return;
      const pos = start + em.length;
      textareaRef.current.selectionStart = pos;
      textareaRef.current.selectionEnd = pos;
    });
  };

  const handleFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = Array.from(e.target.files || []);
    e.target.value = '';
    if (raw.length === 0) return;

    const valid: File[] = [];
    for (const f of raw) {
      if (f.size > MAX_FILE_SIZE) alert(`Файл «${f.name}» больше 50 МБ и пропущен.`);
      else valid.push(f);
    }
    if (valid.length > 0) onFilesSelect(valid);
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSend) return;
    closeEmoji();
    onSubmit(e);
  };

  return (
    <div className="chat-composer">
      {editingMsgId && (
        <div className="chat-edit-banner">
          <span>Редактирование сообщения</span>
          <button type="button" className="msg-del-btn" onClick={onCancelEdit}>
            Отмена
          </button>
        </div>
      )}

      <PendingGallery items={pendingFiles} onRemove={onRemoveFile} />

      <form className="chat-form-col" autoComplete="off" onSubmit={handleFormSubmit}>
        <input
          ref={fileInputRef}
          type="file"
          multiple
          style={{ display: 'none' }}
          onChange={handleFilePick}
        />

        <div className="chat-input-wrap" onClick={closeEmoji}>
          <textarea
            ref={textareaRef}
            rows={1}
            name="no_autofill_msg"
            autoComplete="one-time-code"
            autoCorrect="off"
            autoCapitalize="sentences"
            spellCheck={false}
            enterKeyHint="enter"
            data-form-type="other"
            data-lpignore="true"
            data-1p-ignore="true"
            data-bwignore="true"
            className="chat-input"
            placeholder={
              editingMsgId
                ? 'Новый текст сообщения...'
                : pendingFiles.length > 0
                ? 'Добавить подпись...'
                : 'Написать сообщение...'
            }
            value={text}
            onFocus={closeEmoji}
            onChange={(e) => onTextChange(e.target.value)}
            disabled={sending}
            maxLength={500}
          />
        </div>

        {voice.recording ? (
          <div className="chat-bottom-row">
            <button
              type="button"
              className="chat-voice-cancel-btn"
              onClick={voice.cancel}
              title="Удалить запись"
            >
              ✕
            </button>

            <div className="chat-voice-bar">
              <span className={`chat-voice-dot ${voice.paused ? 'is-paused' : ''}`} />
              <span className="chat-voice-timer">{formatVoiceDuration(voice.seconds)}</span>
              <span className="chat-voice-label">
                {voice.paused ? 'Пауза' : 'Запись...'}
              </span>
            </div>

            <button
              type="button"
              className="chat-mic-btn"
              onClick={voice.togglePause}
              title={voice.paused ? 'Продолжить запись' : 'Поставить на паузу'}
              aria-label={voice.paused ? 'Продолжить запись' : 'Поставить на паузу'}
            >
              {voice.paused ? (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                  <polygon points="6,4 20,12 6,20" />
                </svg>
              ) : (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                  <rect x="6" y="5" width="4" height="14" rx="1.2" />
                  <rect x="14" y="5" width="4" height="14" rx="1.2" />
                </svg>
              )}
            </button>

            <button
              type="button"
              className="chat-send-btn"
              onClick={voice.finishForPreview}
              title="Завершить запись"
              aria-label="Завершить запись"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                <rect x="6" y="6" width="12" height="12" rx="2" />
              </svg>
            </button>
          </div>
        ) : emojiOpen ? (
          <EmojiBar onPick={handlePickEmoji} />
        ) : (
          <div className="chat-bottom-row chat-actions-4">
            <button
              type="button"
              className="chat-attach-btn"
              onClick={() => fileInputRef.current?.click()}
              disabled={sending || Boolean(editingMsgId)}
              title="Прикрепить файлы"
              aria-label="Прикрепить файлы"
            >
              📎
            </button>

            <button
              type="button"
              className="chat-emoji-trigger-btn"
              onClick={handleOpenEmoji}
              disabled={sending}
              title="Смайлы"
              aria-label="Смайлы"
            >
              😊
            </button>

            <button
              type="button"
              className="chat-mic-btn"
              onClick={voice.start}
              disabled={sending || Boolean(editingMsgId)}
              title="Записать голосовое сообщение"
              aria-label="Записать голосовое сообщение"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="9" y="2" width="6" height="12" rx="3" />
                <path d="M5 10a7 7 0 0 0 14 0" />
                <line x1="12" y1="17" x2="12" y2="21" />
                <line x1="8" y1="21" x2="16" y2="21" />
              </svg>
            </button>

            <button
              type="submit"
              className="chat-send-btn"
              disabled={!canSend}
              title={editingMsgId ? 'Сохранить' : 'Отправить'}
              aria-label={editingMsgId ? 'Сохранить' : 'Отправить'}
            >
              {sending ? '⏳' : editingMsgId ? '✓' : '↑'}
            </button>
          </div>
        )}
      </form>
    </div>
  );
}
