import React, { useEffect, useMemo, useRef, useState } from 'react';
import { supabase } from './Db';
import { SparkArt } from './Arts';

export interface AttachmentItem {
  url: string;
  name: string;
  type: string;
}

export interface ChatMessage {
  id: string;
  author: string;
  text: string;
  created_at: string;
  file_url?: string | null;
  file_name?: string | null;
  file_type?: string | null;
  attachments?: AttachmentItem[] | null;
}

interface Props {
  messages: ChatMessage[];
  loading: boolean;
  currentAuthor: string;
  editingMsgId: string | null;
  onEdit: (m: ChatMessage) => void;
  onDelete: (id: string) => void;
}

function formatMsgTime(iso: string) {
  if (!iso) return '';
  const d = new Date(iso);
  const now = new Date();
  const time = d.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
  const isSameDay = (a: Date, b: Date) =>
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate();
  if (isSameDay(d, now)) return time;
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (isSameDay(d, yesterday)) return `Вчера, ${time}`;
  return `${d.toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit' })}, ${time}`;
}

function openAuthorProfile(author: string) {
  if (!author) return;
  const params = new URLSearchParams();
  params.set('u', author);
  window.location.hash = `#${params.toString()}`;
}

export default function ChatList({
  messages,
  loading,
  currentAuthor,
  editingMsgId,
  onEdit,
  onDelete,
}: Props) {
  const bottomRef = useRef<HTMLDivElement>(null);
  const [previewImg, setPreviewImg] = useState<string | null>(null);
  const [avatarsMap, setAvatarsMap] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!editingMsgId) bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, editingMsgId]);

  const authorsKey = useMemo(() => {
    const set = new Set<string>();
    for (const m of messages) {
      if (m.author && m.author !== currentAuthor) {
        set.add(m.author);
      }
    }
    return Array.from(set).sort().join('|');
  }, [messages, currentAuthor]);

  useEffect(() => {
    if (!authorsKey) return;
    const authors = authorsKey.split('|');
    let cancelled = false;

    supabase
      .from('user_avatars')
      .select('author, url')
      .in('author', authors)
      .then(({ data }) => {
        if (cancelled || !data) return;
        const next: Record<string, string> = {};
        for (const row of data) {
          if (row.author && row.url) {
            next[row.author.toLowerCase()] = row.url;
          }
        }
        setAvatarsMap(next);
      });

    return () => {
      cancelled = true;
    };
  }, [authorsKey]);

  const getFiles = (m: ChatMessage): AttachmentItem[] => {
    if (Array.isArray(m.attachments) && m.attachments.length > 0) return m.attachments;
    if (m.file_url) {
      return [{ url: m.file_url, name: m.file_name || 'Файл', type: m.file_type || '' }];
    }
    return [];
  };

  const renderSingleFile = (f: AttachmentItem, idx: number) => {
    const type = f.type || '';
    const name = f.name || 'Файл';
    if (type.startsWith('image/')) {
      return (
        <img
          key={idx}
          src={f.url}
          alt={name}
          className="chat-attachment-img"
          onClick={() => setPreviewImg(f.url)}
        />
      );
    }
    if (type.startsWith('video/')) {
      return (
        <video
          key={idx}
          src={f.url}
          controls
          playsInline
          preload="metadata"
          className="chat-attachment-video"
        />
      );
    }
    if (type.startsWith('audio/')) {
      return (
        <audio
          key={idx}
          src={f.url}
          controls
          preload="metadata"
          className="chat-attachment-audio"
        />
      );
    }
    return (
      <a
        key={idx}
        href={f.url}
        target="_blank"
        rel="noopener noreferrer"
        download={name}
        className="chat-attachment-file"
      >
        <span className="chat-file-icon">📄</span>
        <span className="chat-file-name">{name}</span>
      </a>
    );
  };

  return (
    <div className="chat-messages">
      {loading ? (
        <p className="chat-empty">Загрузка чата...</p>
      ) : messages.length === 0 ? (
        <p className="chat-empty">Сообщений пока нет. Напиши первым!</p>
      ) : (
        messages.map((m) => {
          const isMine = m.author === currentAuthor;
          const files = getFiles(m);
          const avatarUrl = !isMine ? avatarsMap[m.author.toLowerCase()] : undefined;

          if (isMine) {
            return (
              <div key={m.id} className="chat-msg mine">
                {files.map((f, i) => renderSingleFile(f, i))}
                {m.text && <div className="chat-msg-text">{m.text}</div>}
                <div className="chat-msg-footer">
                  <span className="chat-msg-time">{formatMsgTime(m.created_at)}</span>
                  {m.text && (
                    <button
                      type="button"
                      className="msg-edit-btn"
                      onClick={() => onEdit(m)}
                      title="Редактировать"
                    >
                      ✎
                    </button>
                  )}
                  <button
                    type="button"
                    className="msg-del-btn"
                    onClick={() => onDelete(m.id)}
                    title="Удалить сообщение"
                  >
                    ✕
                  </button>
                </div>
              </div>
            );
          }

          return (
            <div key={m.id} className="chat-msg-row">
              <button
                type="button"
                className={`chat-msg-avatar ${!avatarUrl ? 'is-placeholder' : ''}`}
                onClick={() => openAuthorProfile(m.author)}
                title={`Открыть страницу ${m.author}`}
                aria-label={`Открыть страницу ${m.author}`}
              >
                {avatarUrl ? <img src={avatarUrl} alt={m.author} /> : <SparkArt />}
              </button>

              <div className="chat-msg">
                <div
                  className="chat-msg-author clickable"
                  onClick={() => openAuthorProfile(m.author)}
                >
                  {m.author}
                </div>
                {files.map((f, i) => renderSingleFile(f, i))}
                {m.text && <div className="chat-msg-text">{m.text}</div>}
                <div className="chat-msg-footer">
                  <span className="chat-msg-time">{formatMsgTime(m.created_at)}</span>
                </div>
              </div>
            </div>
          );
        })
      )}
      <div ref={bottomRef} />

      {previewImg && (
        <div className="img-lightbox" onClick={() => setPreviewImg(null)}>
          <img src={previewImg} alt="Просмотр" />
        </div>
      )}
    </div>
  );
}                                                                                                                                                                                                                                                  {!isMine && <div className="chat-msg-author">{m.author}</div>}
                                                                                                                                                                                                                                                                                                        {files.map((f, i) => renderSingleFile(f, i))}
                                                                                                                                                                                                                                                                                                                      {m.text && <div className="chat-msg-text">{m.text}</div>}
                                                                                                                                                                                                                                                                                                                                    <div className="chat-msg-footer">
                                                                                                                                                                                                                                                                                                                                                    <span className="chat-msg-time">{formatMsgTime(m.created_at)}</span>
                                                                                                                                                                                                                                                                                                                                                                    {isMine && (
                                                                                                                                                                                                                                                                                                                                                                                      <>
                                                                                                                                                                                                                                                                                                                                                                                                          {m.text && (
                                                                                                                                                                                                                                                                                                                                                                                                                                <button type="button" className="msg-edit-btn" onClick={() => onEdit(m)} title="Редактировать">✎</button>
                                                                                                                                                                                                                                                                                                                                                                                                                                                    )}
                                                                                                                                                                                                                                                                                                                                                                                                                                                                        <button type="button" className="msg-del-btn" onClick={() => onDelete(m.id)} title="Удалить сообщение">✕</button>
                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          </>
                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          )}
                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        </div>
                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    </div>
                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              );
                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      })
                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            )}
                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  <div ref={bottomRef} />

                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        {previewImg && (
                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                <div className="img-lightbox" onClick={() => setPreviewImg(null)}>
                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          <img src={previewImg} alt="Просмотр" />
                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  </div>
                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        )}
                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            </div>
                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              );
                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              }
                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              
