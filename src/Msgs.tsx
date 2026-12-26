import React, { useEffect, useMemo, useRef, useState } from 'react';
import { type AttachmentItem, type ChatMessage } from './Types';
import { supabase } from './Client';
import { SparkArt } from './Arts';
import { MsgFile } from './Attach';

interface Props {
  messages: ChatMessage[];
  loading: boolean;
  currentAuthor: string;
  editingMsgId: string | null;
  isDirect?: boolean;
  dialogTitle?: string;
  dialogAvatar?: string | null;
  searchOpen?: boolean;
  searchMode?: 'chat' | 'list';
  searchQuery?: string;
  activeMatchId?: string | null;
  onSelectSearchMatch?: (msgId: string) => void;
  onEdit: (m: ChatMessage) => void;
  onDelete: (id: string) => void;
}

function formatMsgTime(iso: string) {
  if (!iso) return '';
  const d = new Date(iso);
  const now = new Date();
  const time = d.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
  const sameDay =
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate();
  if (sameDay) return time;
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (
    d.getFullYear() === yesterday.getFullYear() &&
    d.getMonth() === yesterday.getMonth() &&
    d.getDate() === yesterday.getDate()
  ) {
    return `Вчера, ${time}`;
  }
  return `${d.toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit' })}, ${time}`;
}

function openAuthorProfile(author: string) {
  if (!author) return;
  window.dispatchEvent(new CustomEvent('app:open-profile', { detail: author }));
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function renderHighlightedText(text: string, query: string) {
  const q = query.trim();
  if (!q) return text;
  const parts = text.split(new RegExp(`(${escapeRegExp(q)})`, 'gi'));
  return parts.map((part, i) =>
    part.toLowerCase() === q.toLowerCase() ? (
      <mark key={i} className="chat-search-mark">
        {part}
      </mark>
    ) : (
      part
    )
  );
}

export default function ChatList({
  messages,
  loading,
  currentAuthor,
  editingMsgId,
  isDirect = false,
  dialogTitle,
  dialogAvatar,
  searchOpen = false,
  searchMode = 'chat',
  searchQuery = '',
  activeMatchId = null,
  onSelectSearchMatch,
  onEdit,
  onDelete,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const msgNodesRef = useRef<Map<string, HTMLDivElement>>(new Map());
  const [previewImg, setPreviewImg] = useState<string | null>(null);
  const [avatarsMap, setAvatarsMap] = useState<Record<string, string>>({});

  const isListSearch = searchOpen && searchMode === 'list';

  useEffect(() => {
    if (!editingMsgId && !searchOpen && !isListSearch) {
      const container = containerRef.current;
      if (container) {
        container.scrollTo({ top: container.scrollHeight, behavior: 'smooth' });
      }
    }
  }, [messages.length, editingMsgId, searchOpen, isListSearch]);

  useEffect(() => {
    if (!activeMatchId || isListSearch) return;
    const container = containerRef.current;
    const node = msgNodesRef.current.get(activeMatchId);
    if (container && node) {
      const cRect = container.getBoundingClientRect();
      const nRect = node.getBoundingClientRect();
      const offsetTop = nRect.top - cRect.top + container.scrollTop;
      const targetScroll = offsetTop - container.clientHeight / 2 + nRect.height / 2;
      container.scrollTo({ top: Math.max(0, targetScroll), behavior: 'smooth' });
    }
  }, [activeMatchId, isListSearch]);

  const setMsgNode = (id: string, el: HTMLDivElement | null) => {
    if (el) msgNodesRef.current.set(id, el);
    else msgNodesRef.current.delete(id);
  };

  const authorsKey = useMemo(() => {
    if (isDirect) return '';
    const needSelf = isListSearch;
    const set = new Set<string>();
    for (const m of messages) {
      if (!m.author) continue;
      if (!needSelf && m.author === currentAuthor) continue;
      set.add(m.author);
    }
    return Array.from(set).sort().join('|');
  }, [messages, currentAuthor, isDirect, isListSearch]);

  useEffect(() => {
    if (!authorsKey || isDirect) return;
    let cancelled = false;

    supabase
      .from('user_avatars')
      .select('author, url')
      .in('author', authorsKey.split('|'))
      .then(({ data }) => {
        if (cancelled || !data) return;
        const next: Record<string, string> = {};
        for (const row of data) {
          if (row.author && row.url) next[row.author.toLowerCase()] = row.url;
        }
        setAvatarsMap((prev) => ({ ...prev, ...next }));
      });

    return () => {
      cancelled = true;
    };
  }, [authorsKey, isDirect]);

  const listMatches = useMemo(() => {
    if (!isListSearch) return [];
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return messages
      .filter((m) => (m.text || '').toLowerCase().includes(q))
      .slice()
      .reverse();
  }, [isListSearch, searchQuery, messages]);

  const getFiles = (m: ChatMessage): AttachmentItem[] => {
    if (Array.isArray(m.attachments) && m.attachments.length > 0) return m.attachments;
    if (m.file_url) {
      return [{ url: m.file_url, name: m.file_name || 'Файл', type: m.file_type || '' }];
    }
    return [];
  };

  if (isListSearch) {
    const q = searchQuery.trim();
    return (
      <div className="chat-search-results">
        {!q ? (
          <p className="chat-empty">Введите текст для поиска</p>
        ) : listMatches.length === 0 ? (
          <p className="chat-empty">Ничего не найдено</p>
        ) : (
          listMatches.map((m) => {
            const isMine = m.author === currentAuthor;
            const senderPrefix = isMine ? 'Ты: ' : `${m.author}: `;
            const roomTitle = dialogTitle || (isDirect ? m.author : 'Чат');
            const avatarUrl = isDirect
              ? dialogAvatar ?? null
              : avatarsMap[m.author.toLowerCase()];

            return (
              <div
                key={m.id}
                className="chat-search-item"
                onClick={() => onSelectSearchMatch?.(m.id)}
              >
                <div className={`chat-search-item-avatar ${!avatarUrl ? 'is-placeholder' : ''}`}>
                  {avatarUrl ? <img src={avatarUrl} alt={roomTitle} /> : <SparkArt />}
                </div>
                <div className="chat-search-item-body">
                  <div className="chat-search-item-head">
                    <span className="chat-search-item-author">{roomTitle}</span>
                    <span className="chat-search-item-time">{formatMsgTime(m.created_at)}</span>
                  </div>
                  <div className="chat-search-item-text">
                    <span className={`chat-search-sender ${isMine ? 'is-mine' : ''}`}>
                      {senderPrefix}
                    </span>
                    {renderHighlightedText(m.text, searchQuery)}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    );
  }

  return (
    <div ref={containerRef} className="chat-messages">
      {loading ? (
        <p className="chat-empty">Загрузка чата...</p>
      ) : messages.length === 0 ? (
        <p className="chat-empty">Сообщений пока нет. Напиши первым!</p>
      ) : (
        messages.map((m) => {
          const isMine = m.author === currentAuthor;
          const files = getFiles(m);
          const isActiveMatch = activeMatchId === m.id;

          if (isMine) {
            return (
              <div
                key={m.id}
                ref={(el) => setMsgNode(m.id, el)}
                className={`chat-msg mine ${isActiveMatch ? 'is-search-focus' : ''}`}
              >
                {files.map((f, i) => (
                  <MsgFile key={i} file={f} onPreview={setPreviewImg} />
                ))}
                {m.text && (
                  <div className="chat-msg-text">
                    {renderHighlightedText(m.text, searchQuery)}
                  </div>
                )}
                <div className="chat-msg-footer">
                  <span className="chat-msg-time">{formatMsgTime(m.created_at)}</span>
                  {m.text && (
                    <button type="button" className="msg-edit-btn" onClick={() => onEdit(m)} title="Редактировать">
                      ✎
                    </button>
                  )}
                  <button type="button" className="msg-del-btn" onClick={() => onDelete(m.id)} title="Удалить">
                    ✕
                  </button>
                </div>
              </div>
            );
          }

          if (isDirect) {
            return (
              <div
                key={m.id}
                ref={(el) => setMsgNode(m.id, el)}
                className={`chat-msg is-peer-direct ${isActiveMatch ? 'is-search-focus' : ''}`}
              >
                {files.map((f, i) => (
                  <MsgFile key={i} file={f} onPreview={setPreviewImg} />
                ))}
                {m.text && (
                  <div className="chat-msg-text">
                    {renderHighlightedText(m.text, searchQuery)}
                  </div>
                )}
                <div className="chat-msg-footer">
                  <span className="chat-msg-time">{formatMsgTime(m.created_at)}</span>
                </div>
              </div>
            );
          }

          const avatarUrl = avatarsMap[m.author.toLowerCase()];

          return (
            <div key={m.id} className="chat-msg-row">
              <button
                type="button"
                className={`chat-msg-avatar ${!avatarUrl ? 'is-placeholder' : ''}`}
                onClick={() => openAuthorProfile(m.author)}
                aria-label={`Страница ${m.author}`}
              >
                {avatarUrl ? <img src={avatarUrl} alt={m.author} /> : <SparkArt />}
              </button>

              <div
                ref={(el) => setMsgNode(m.id, el)}
                className={`chat-msg ${isActiveMatch ? 'is-search-focus' : ''}`}
              >
                <div className="chat-msg-author clickable" onClick={() => openAuthorProfile(m.author)}>
                  {m.author}
                </div>
                {files.map((f, i) => (
                  <MsgFile key={i} file={f} onPreview={setPreviewImg} />
                ))}
                {m.text && (
                  <div className="chat-msg-text">
                    {renderHighlightedText(m.text, searchQuery)}
                  </div>
                )}
                <div className="chat-msg-footer">
                  <span className="chat-msg-time">{formatMsgTime(m.created_at)}</span>
                </div>
              </div>
            </div>
          );
        })
      )}

      {previewImg && (
        <div className="img-lightbox" onClick={() => setPreviewImg(null)}>
          <img src={previewImg} alt="Просмотр" />
        </div>
      )}
    </div>
  );
}
