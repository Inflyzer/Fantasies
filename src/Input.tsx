import React, { useRef, useState } from 'react';
import { type PendingFileItem } from './Logic';
import { type QuoteItem, type PendingForwardBatch } from './ChatTypes';
import { useVoiceRecorder } from './Voice';
import AudioPlayer from './AudioPlayer';

interface Props {
  text: string;
  pendingFiles: PendingFileItem[];
  editingMsgId: string | null;
  replyQuotes?: QuoteItem[];
  pendingForward?: PendingForwardBatch | null;
  sending: boolean;
  onTextChange: (val: string) => void;
  onFilesSelect: (files: File[]) => void;
  onRemoveFile: (id: string) => void;
  onCancelEdit: () => void;
  onCancelQuotes?: () => void;
  onCancelForward?: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

const fmtSec = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

const MicSvg = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
    <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
    <line x1="12" y1="19" x2="12" y2="22" />
  </svg>
);

const PauseSvg = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
    <rect x="6" y="4" width="4" height="16" rx="1" />
    <rect x="14" y="4" width="4" height="16" rx="1" />
  </svg>
);

const StopSvg = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor">
    <rect x="5" y="5" width="14" height="14" rx="2" />
  </svg>
);

const CloseSvg = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
    <line x1="18" y1="6" x2="6" y2="18" />
    <line x1="6" y1="6" x2="18" y2="18" />
  </svg>
);

export default function ChatInputBar({
  text,
  pendingFiles,
  editingMsgId,
  replyQuotes = [],
  pendingForward = null,
  sending,
  onTextChange,
  onFilesSelect,
  onRemoveFile,
  onCancelEdit,
  onCancelQuotes,
  onCancelForward,
  onSubmit,
}: Props) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [inspectItem, setInspectItem] = useState<PendingFileItem | null>(null);
  const voice = useVoiceRecorder((audioFile) => onFilesSelect([audioFile]));

  const handleFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const valid = Array.from(e.target.files || []).filter((f) => f.size <= 50 * 1024 * 1024);
    e.target.value = '';
    if (valid.length > 0) onFilesSelect(valid);
  };

  const voiceItem =
    pendingFiles.length === 1 && pendingFiles[0].type.startsWith('audio/') ? pendingFiles[0] : null;
  const isAnyUploading = pendingFiles.some((f) => f.uploading);
  const hasContent = Boolean(text.trim()) || pendingFiles.length > 0 || Boolean(pendingForward);
  const canSend = !sending && !isAnyUploading && hasContent;

  if (voice.isRecording) {
    return (
      <div className="voice-rec-bar">
        <button type="button" className="voice-cancel-btn" onClick={voice.cancel} aria-label="Отменить">
          <CloseSvg />
        </button>
        <div className="voice-rec-info">
          <span className={`voice-rec-dot ${voice.isPaused ? 'is-paused' : ''}`} />
          <span className="voice-rec-timer">{fmtSec(voice.seconds)}</span>
        </div>
        <button
          type="button"
          className="voice-ctrl-btn"
          onClick={voice.isPaused ? voice.resume : voice.pause}
          aria-label={voice.isPaused ? 'Продолжить' : 'Пауза'}
        >
          {voice.isPaused ? <MicSvg /> : <PauseSvg />}
        </button>
        <button type="button" className="voice-ctrl-btn" onClick={voice.stop} aria-label="Остановить">
          <StopSvg />
        </button>
      </div>
    );
  }

  if (voiceItem) {
    return (
      <div className="voice-rec-bar">
        <button type="button" className="voice-cancel-btn" onClick={() => onRemoveFile(voiceItem.id)} aria-label="Удалить">
          <CloseSvg />
        </button>
        {voiceItem.uploading ? (
          <div className="voice-upload-box">
            <div className="voice-upload-label">Загрузка... {voiceItem.progress}%</div>
            <div className="pending-bar">
              <div className="pending-bar-fill" style={{ width: `${voiceItem.progress}%` }} />
            </div>
          </div>
        ) : (
          <>
            <AudioPlayer src={voiceItem.previewUrl} compact />
            <button type="button" className="chat-send-btn" disabled={!canSend} onClick={onSubmit as any}>
              {sending ? '⏳' : '↑'}
            </button>
          </>
        )}
      </div>
    );
  }

  return (
    <>
      {editingMsgId && (
        <div className="chat-edit-banner">
          <span>Редактирование сообщения</span>
          <button type="button" className="msg-del-btn" onClick={onCancelEdit}>✕</button>
        </div>
      )}

      {!editingMsgId && replyQuotes.length > 0 && (
        <div className="chat-edit-banner">
          <span>
            {replyQuotes.length === 1
              ? `Цитата: ${replyQuotes[0].author} — ${replyQuotes[0].text}`
              : `Выбрано цитат: ${replyQuotes.length}`}
          </span>
          <button type="button" className="msg-del-btn" onClick={onCancelQuotes}>✕</button>
        </div>
      )}

      {!editingMsgId && pendingForward && (
        <div className="chat-edit-banner">
          <span>Переслать сообщений: {pendingForward.messages.length}</span>
          <button type="button" className="msg-del-btn" onClick={onCancelForward}>✕</button>
        </div>
      )}

      {pendingFiles.length > 0 && (
        <div className="pending-gallery">
          {pendingFiles.map((item) => (
            <div key={item.id} className="pending-thumb" onClick={() => setInspectItem(item)}>
              {item.type.startsWith('image/') ? (
                <img src={item.previewUrl} alt={item.name} />
              ) : item.type.startsWith('video/') ? (
                <video src={item.previewUrl} muted playsInline />
              ) : (
                <div className="pending-doc"><span>📎</span><small>{item.name}</small></div>
              )}
              {item.uploading && <div className="pending-overlay"><span>{item.progress}%</span></div>}
              <button
                type="button"
                className="pending-remove-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  onRemoveFile(item.id);
                }}
              >
                ✕
              </button>
            </div>
          ))}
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
          ) : (
            <div className="glass-box" style={{ textAlign: 'center' }}>{inspectItem.name}</div>
          )}
        </div>
      )}

      <form className="chat-form" onSubmit={onSubmit}>
        <input ref={fileInputRef} type="file" multiple style={{ display: 'none' }} onChange={handleFilePick} />
        {!editingMsgId && (
          <button type="button" className="chat-attach-btn" onClick={() => fileInputRef.current?.click()} disabled={sending}>
            📎
          </button>
        )}
        <input
          className="chat-input"
          placeholder={editingMsgId ? 'Новый текст...' : 'Написать сообщение...'}
          value={text}
          onChange={(e) => onTextChange(e.target.value)}
          disabled={sending}
          maxLength={500}
        />
        {!editingMsgId && !hasContent ? (
          <button type="button" className="chat-mic-btn" onClick={voice.start} disabled={sending} aria-label="Голосовое сообщение">
            <MicSvg />
          </button>
        ) : (
          <button type="submit" className="chat-send-btn" disabled={!canSend}>{sending ? '⏳' : '↑'}</button>
        )}
      </form>
    </>
  );
}
