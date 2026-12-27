import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { type AttachmentItem, type ChatMessage } from './Types';
import { supabase } from './Client';
import { SparkArt } from './Arts';
import { MsgFile } from './Attach';
import { useHistoryGuard } from './History';
import MsgModal from './Msgmodal';

interface Props {
  messages: ChatMessage[];
  loading: boolean;
  currentAuthor: string;
  editingMsgId: string | null;
  isDirect?: boolean;
  peerAuthor?: string;
  peerAvatar?: string | null;
  firstUnreadSeq?: number | null;
  hasMore?: boolean;
  loadingMore?: boolean;
  onLoadMore?: () => void;
  searchOpen?: boolean;
  searchMode?: 'chat' | 'list';
  searchQuery?: string;
  activeMatchId?: string | null;
  onSelectSearchResult?: (msgId: string) => void;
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

async function copyTextToClipboard(text: string) {
  if (!text) return;
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
    } catch {}
    ta.remove();
  }
}

export default function ChatList({
  messages,
  loading,
  currentAuthor,
  editingMsgId,
  isDirect = false,
  firstUnreadSeq = null,
  hasMore = false,
  loadingMore = false,
  onLoadMore,
  searchOpen = false,
  searchMode = 'chat',
  searchQuery = '',
  activeMatchId = null,
  onSelectSearchResult,
  onSelectSearchMatch,
  onEdit,
  onDelete,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const unreadRef = useRef<HTMLDivElement>(null);
  const msgNodesRef = useRef<Map<string, HTMLDivElement>>(new Map());
  const [previewImg, setPreviewImg] = useState<string | null>(null);
  const [avatarsMap, setAvatarsMap] = useState<Record<string, string>>({});
  const [activeMsg, setActiveMsg] = useState<{ msg: ChatMessage; isMine: boolean } | null>(null);

  const initialPositionedRef = useRef(false);
  const prevLenRef = useRef(0);
  const prevFirstIdRef = useRef<string | null>(null);
  const prevLastIdRef = useRef<string | null>(null);
  const prevScrollHeightRef = useRef(0);
  const loadingMoreTriggerRef = useRef(false);

  const isListSearch = searchOpen && searchMode === 'list';

  useHistoryGuard(Boolean(activeMsg), '__msgActionModal', () => {
    setActiveMsg(null);
    return true;
  });

  const closeMsgMenu = () => {
    if (window.history.state?.__msgActionModal) {
      window.history.back();
      return;
    }
    setActiveMsg(null);
  };

  useEffect(() => {
    setActiveMsg(null);
  }, [searchOpen, isListSearch, editingMsgId]);

  useEffect(() => {
    if (!loadingMore) loadingMoreTriggerRef.current = false;
  }, [loadingMore]);

  const firstUnreadMsgId = useMemo(() => {
    if (firstUnreadSeq === null || firstUnreadSeq === undefined) return null;
    const found = messages.find(
      (m) => m.author !== currentAuthor && Number(m.seq_id || 0) >= firstUnreadSeq
    );
    return found ? found.id : null;
  }, [messages, firstUnreadSeq, currentAuthor]);

  useLayoutEffect(() => {
    const container = containerRef.current;
    if (!container || loading || isListSearch) return;

    const len = messages.length;
    const firstId = len > 0 ? messages[0].id : null;
    const lastId = len > 0 ? messages[len - 1].id : null;

    if (!initialPositionedRef.current) {
      if (len > 0) {
        if (firstUnreadMsgId && unreadRef.current) {
          const cRect = container.getBoundingClientRect();
          const uRect = unreadRef.current.getBoundingClientRect();
          const offsetTop = uRect.top - cRect.top + container.scrollTop;
          container.scrollTop = Math.max(0, offsetTop - 10);
          initialPositionedRef.current = true;
        } else if (firstUnreadSeq !== undefined) {
          container.scrollTop = container.scrollHeight;
          if (firstUnreadSeq === null || !firstUnreadMsgId) {
            initialPositionedRef.current = true;
          }
        }
      }
      prevLenRef.current = len;
      prevFirstIdRef.current = firstId;
      prevLastIdRef.current = lastId;
      prevScrollHeightRef.current = container.scrollHeight;
      return;
    }

    if (
      len > prevLenRef.current &&
      prevFirstIdRef.current &&
      firstId !== prevFirstIdRef.current &&
      prevScrollHeightRef.current > 0
    ) {
      const diff = container.scrollHeight - prevScrollHeightRef.current;
      if (diff > 0) container.scrollTop += diff;
    } else if (
      len > prevLenRef.current &&
      lastId !== prevLastIdRef.current &&
      !editingMsgId &&
      !searchOpen &&
      !activeMatchId
    ) {
      const lastMsg = messages[len - 1];
      const isMineNew = lastMsg?.author === currentAuthor;
      const distanceFromBottom =
        container.scrollHeight - container.scrollTop - container.clientHeight;
      if (isMineNew || distanceFromBottom < 180) {
        container.scrollTo({ top: container.scrollHeight, behavior: 'smooth' });
      }
    }

    prevLenRef.current = len;
    prevFirstIdRef.current = firstId;
    prevLastIdRef.current = lastId;
    prevScrollHeightRef.current = container.scrollHeight;
  }, [
    messages,
    loading,
    isListSearch,
    firstUnreadMsgId,
    firstUnreadSeq,
    editingMsgId,
    searchOpen,
    activeMatchId,
    currentAuthor,
  ]);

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
  }, [activeMatchId, isListSearch, messages.length]);

  const handleScroll = () => {
    const container = containerRef.current;
    if (!container || !hasMore || loadingMore || loadingMoreTriggerRef.current || !onLoadMore) {
      return;
    }
    if (container.scrollTop < 120) {
      loadingMoreTriggerRef.current = true;
      prevScrollHeightRef.current = container.scrollHeight;
      onLoadMore();
    }
  };

  const setMsgNode = (id: string, el: HTMLDivElement | null) => {
    if (el) msgNodesRef.current.set(id, el);
    else msgNodesRef.current.delete(id);
  };

  const authorsKey = useMemo(() => {
    const needSelf = isListSearch;
    if (isDirect && !needSelf) return '';
    const set = new Set<string>();
    for (const m of messages) {
      if (!m.author) continue;
      if (!needSelf && m.author === currentAuthor) continue;
      set.add(m.author);
    }
    return Array.from(set).sort().join('|');
  }, [messages, currentAuthor, isDirect, isListSearch]);

  useEffect(() => {
    if (!authorsKey) return;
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
  }, [authorsKey]);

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

  const handleBubbleTap = (
    e: React.MouseEvent<HTMLDivElement>,
    m: ChatMessage,
    isMine: boolean
  ) => {
    const target = e.target as HTMLElement;
    if (target.closest('img, video, audio, a, button, input, .custom-audio')) return;

    const sel = window.getSelection()?.toString();
    if (sel && sel.length > 0) return;

    const hasText = Boolean(m.text && m.text.trim());
    if (!isMine && !hasText) return;

    setActiveMsg({ msg: m, isMine });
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
            const avatarUrl = avatarsMap[m.author.toLowerCase()];
            const senderLabel = isMine ? 'Ты' : m.author;
            return (
              <div
                key={m.id}
                className="chat-search-item"
                onClick={() => (onSelectSearchResult || onSelectSearchMatch)?.(m.id)}
              >
                <div className={`chat-search-item-avatar ${!avatarUrl ? 'is-placeholder' : ''}`}>
                  {avatarUrl ? <img src={avatarUrl} alt={senderLabel} /> : <SparkArt />}
                </div>
                <div className="chat-search-item-body">
                  <div className="chat-search-item-head">
                    <span className={`chat-search-item-author ${isMine ? 'is-mine' : ''}`}>
                      {senderLabel}
                    </span>
                    <span className="chat-search-item-time">{formatMsgTime(m.created_at)}</span>
                  </div>
                  <div className="chat-search-item-text">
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
    <div
      ref={containerRef}
      className="chat-messages"
      onScroll={handleScroll}
    >
      {loadingMore && (
        <div className="chat-history-loader">Загрузка истории...</div>
      )}

      {loading && messages.length === 0 ? (
        <p className="chat-empty">Загрузка чата...</p>
      ) : messages.length === 0 ? (
        <p className="chat-empty">Сообщений пока нет. Напиши первым!</p>
      ) : (
        messages.map((m) => {
          const isMine = m.author === currentAuthor;
          const files = getFiles(m);
          const isActiveMatch = activeMatchId === m.id;
          const hasText = Boolean(m.text && m.text.trim());
          const canOpenMenu = isMine || hasText;
          const isMenuTarget = activeMsg?.msg.id === m.id;
          const showUnreadBar = firstUnreadMsgId === m.id;

          return (
            <React.Fragment key={m.id}>
              {showUnreadBar && (
                <div ref={unreadRef} className="chat-unread-divider">
                  <span>Новые сообщения</span>
                </div>
              )}

              {isMine ? (
                <div
                  ref={(el) => setMsgNode(m.id, el)}
                  onClick={(e) => handleBubbleTap(e, m, true)}
                  className={`chat-msg mine is-tappable ${isActiveMatch ? 'is-search-focus' : ''} ${
                    isMenuTarget ? 'is-menu-target' : ''
                  }`}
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
              ) : isDirect ? (
                <div
                  ref={(el) => setMsgNode(m.id, el)}
                  onClick={(e) => handleBubbleTap(e, m, false)}
                  className={`chat-msg is-peer-direct ${canOpenMenu ? 'is-tappable' : ''} ${
                    isActiveMatch ? 'is-search-focus' : ''
                  } ${isMenuTarget ? 'is-menu-target' : ''}`}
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
              ) : (
                <div className="chat-msg-row">
                  <button
                    type="button"
                    className={`chat-msg-avatar ${!avatarsMap[m.author.toLowerCase()] ? 'is-placeholder' : ''}`}
                    onClick={() => openAuthorProfile(m.author)}
                    aria-label={`Страница ${m.author}`}
                  >
                    {avatarsMap[m.author.toLowerCase()] ? (
                      <img src={avatarsMap[m.author.toLowerCase()]} alt={m.author} />
                    ) : (
                      <SparkArt />
                    )}
                  </button>

                  <div
                    ref={(el) => setMsgNode(m.id, el)}
                    onClick={(e) => handleBubbleTap(e, m, false)}
                    className={`chat-msg ${canOpenMenu ? 'is-tappable' : ''} ${
                      isActiveMatch ? 'is-search-focus' : ''
                    } ${isMenuTarget ? 'is-menu-target' : ''}`}
                  >
                    <div className="chat-msg-author">{m.author}</div>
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
              )}
            </React.Fragment>
          );
        })
      )}

      {activeMsg && (
        <MsgModal
          msg={activeMsg.msg}
          isMine={activeMsg.isMine}
          onClose={closeMsgMenu}
          onCopy={copyTextToClipboard}
          onEdit={onEdit}
          onDelete={onDelete}
        />
      )}

      {previewImg && (
        <div className="img-lightbox" onClick={() => setPreviewImg(null)}>
          <img src={previewImg} alt="Просмотр" />
        </div>
      )}
    </div>
  );
}
