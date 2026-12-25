import React, { useEffect, useRef, useState } from 'react';
import { type PendingFileItem } from './Logic';
import { useVoiceRecorder, formatVoiceDuration } from './Voice';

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

const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50 МБ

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
  const formRef = useRef<HTMLFormElement>(null);
  const [inspectItem, setInspectItem] = useState<PendingFileItem | null>(null);
  const [autoSendVoice, setAutoSendVoice] = useState(false);

  const voice = useVoiceRecorder((audioFile) => {
    setAutoSendVoice(true);
    onFilesSelect([audioFile]);
  });

  const isAnyUploading = pendingFiles.some((f) => f.uploading);
  const hasContent = Boolean(text.trim()) || pendingFiles.length > 0;
  const canSend = !sending && !isAnyUploading && hasContent;
  const showMicButton = !editingMsgId && !hasContent && !sending;

  useEffect(() => {
    if (!autoSendVoice) return;
    if (pendingFiles.length === 0) {
      setAutoSendVoice(false);
      return;
    }
    if (!isAnyUploading && !sending) {
      setAutoSendVoice(false);
      formRef.current?.requestSubmit();
    }
  }, [autoSendVoice, pendingFiles, isAnyUploading, sending]);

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

  return (
    <>
      {editingMsgId && (
        <div className="chat-edit-banner">
          <span>Редактирование сообщения</span>
          <button type="button" className="msg-del-btn" onClick={onCancelEdit}>
            Отмена
          </button>
        </div>
      )}

      {pendingFiles.length > 0 && (
        <div className="pending-gallery">
          {pendingFiles.map((item) => {
            const isImg = item.type.startsWith('image/');
            const isVid = item.type.startsWith('video/');
            const isAud = item.type.startsWith('audio/');
            return (
              <div key={item.id} className="pending-thumb" onClick={() => setInspectItem(item)}>
                {isImg ? (
                  <img src={item.previewUrl} alt={item.name} />
                ) : isVid ? (
                  <video src={item.previewUrl} muted playsInline />
                ) : (
                  <div className="pending-doc">
                    <span>{isAud ? '🎤' : '📄'}</span>
                    <small>{isAud ? 'Голосовое' : item.name}</small>
                  </div>
                )}

                {isVid && <span className="pending-vid-badge">▶</span>}

                {item.uploading && (
                  <div className="pending-overlay">
                    <span>{item.progress}%</span>
                    <div className="pending-bar">
                      <div className="pending-bar-fill" style={{ width: `${item.progress}%` }} />
                    </div>
                  </div>
                )}

                <button
                  type="button"
                  className="pending-remove-btn"
                  onClick={(e) => {
                    e.stopPropagation();
                    setAutoSendVoice(false);
                    onRemoveFile(item.id);
                  }}
                  title="Удалить файл"
                >
                  ✕
                </button>
              </div>
            );
          })}
        </div>
      )}

      {inspectItem && (
        <div className="img-lightbox" onClick={() => setInspectItem(null)}>
          {inspectItem.type.startsWith('video/') ? (
            <video
              src={inspectItem.previewUrl}
              controls
              autoPlay
              playsInline
              onClick={(e) => e.stopPropagation()}
              style={{ maxWidth: '100%', maxHeight: '100%', borderRadius: 12 }}
            />
          ) : inspectItem.type.startsWith('image/') ? (
            <img src={inspectItem.previewUrl} alt={inspectItem.name} />
          ) : inspectItem.type.startsWith('audio/') ? (
            <audio
              src={inspectItem.previewUrl}
              controls
              autoPlay
              onClick={(e) => e.stopPropagation()}
            />
          ) : (
            <div className="glass-box" style={{ textAlign: 'center' }}>
              {inspectItem.name}
            </div>
          )}
        </div>
      )}

      {voice.recording ? (
        <div className="chat-form">
          <button
            type="button"
            className="chat-voice-cancel-btn"
            onClick={voice.cancel}
            title="Отменить запись"
          >
            ✕
          </button>

          <div className="chat-voice-bar">
            <span className="chat-voice-dot" />
            <span className="chat-voice-timer">{formatVoiceDuration(voice.seconds)}</span>
            <span className="chat-voice-label">Запись голоса...</span>
          </div>

          <button
            type="button"
            className="chat-send-btn"
            onClick={voice.stopAndSend}
            title="Отправить голосовое"
          >
            ↑
          </button>
        </div>
      ) : (
        <form ref={formRef} className="chat-form" onSubmit={onSubmit}>
          <input
            ref={fileInputRef}
            type="file"
            multiple
            style={{ display: 'none' }}
            onChange={handleFilePick}
          />
          {!editingMsgId && (
            <button
              type="button"
              className="chat-attach-btn"
              onClick={() => fileInputRef.current?.click()}
              disabled={sending}
              title="Прикрепить файлы"
            >
              📎
            </button>
          )}
          <input
            className="chat-input"
            placeholder={
              editingMsgId
                ? 'Новый текст сообщения...'
                : pendingFiles.length > 0
                ? 'Добавить подпись...'
                : 'Написать сообщение...'
            }
            value={text}
            onChange={(e) => onTextChange(e.target.value)}
            disabled={sending}
            maxLength={500}
          />
          {showMicButton ? (
            <button
              type="button"
              className="chat-mic-btn"
              onClick={voice.start}
              title="Записать голосовое сообщение"
              aria-label="Записать голосовое сообщение"
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <rect x="9" y="2" width="6" height="12" rx="3" />
                <path d="M5 10a7 7 0 0 0 14 0" />
                <line x1="12" y1="17" x2="12" y2="21" />
                <line x1="8" y1="21" x2="16" y2="21" />
              </svg>
            </button>
          ) : (
            <button type="submit" className="chat-send-btn" disabled={!canSend}>
              {sending ? '⏳' : editingMsgId ? '✓' : '↑'}
            </button>
          )}
        </form>
      )}
    </>
  );
}
