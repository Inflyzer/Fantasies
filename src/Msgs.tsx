import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { type AttachmentItem, type ChatMessage } from './Types';
import { supabase } from './Client';
import { SparkArt } from './Arts';
import { MsgFile } from './Attach';
import { IconCopy, IconEdit, IconTrash } from './Acticons';
import { useOutsideDismiss } from './Dismiss';

interface Props {
  messages: ChatMessage[];
  loading: boolean;
  loadingOlder?: boolean;
  hasMoreOlder?: boolean;
  firstUnreadId?: string | null;
  onLoadOlder?: () => void;
  currentAuthor: string;
  editingMsgId: string | null;
  isDirect?: boolean;
  peerAuthor?: string;
  peerAvatar?: string | null;
  searchOpen?: boolean;
  searchMode?: 'chat' | 'list';
  searchQuery?: string;
  activeMatchId?: string | null;
  onSelectSearchResult?: (msgId: string) => void;
  onSelectSearchMatch?: (msgId: string) => void;
  onEdit: (m: ChatMessage) => void;
  onDelete: (id: string) => void;
}

interface MsgMenuState {
  msg: ChatMessage;
  isMine: boolean;
  top: number;
  left?: number;
  right?: number;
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
  loadingOlder = false,
  hasMoreOlder = false,
  firstUnreadId = null,
  onLoadOlder,
  currentAuthor,
  editingMsgId,
  isDirect = false,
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
  const msgNodesRef = useRef<Map<string, HTMLDivElement>>(new Map());
  const unreadBannerRef = useRef<HTMLDivElement>(null);
  const [previewImg, setPreviewImg] = useState<string | null>(null);
  const [avatarsMap, setAvatarsMap] = useState<Record<string, string>>({});
  const [activeMenu, setActiveMenu] = useState<MsgMenuState | null>(null);
  const msgMenuRef = useOutsideDismiss(Boolean(activeMenu), () => setActiveMenu(null));

  const initialAnchorDoneRef = useRef(false);
  const prevFirstIdRef = useRef<string | null>(null);
  const prevLastIdRef = useRef<string | null>(null);
  const prevLenRef = useRef<number>(0);
  const prevScrollHeightRef = useRef<number>(0);
  const prevScrollTopRef = useRef<number>(0);

  const isListSearch = searchOpen && searchMode === 'list';

  useEffect(() => {
    setActiveMenu(null);
  }, [searchOpen, isListSearch, editingMsgId]);

  useLayoutEffect(() => {
    const container = containerRef.current;
    if (!container || isListSearch) return;

    const firstId = messages.length > 0 ? messages[0].id : null;
    const lastId = messages.length > 0 ? messages[messages.length - 1].id : null;
    const len = messages.length;

    if (len === 0) {
      prevFirstIdRef.current = null;
      prevLastIdRef.current = null;
      prevLenRef.current = 0;
      prevScrollHeightRef.current = 0;
      return;
    }

    if (!initialAnchorDoneRef.current) {
      if (firstUnreadId && unreadBannerRef.current) {
        const cRect = container.getBoundingClientRect();
        const bRect = unreadBannerRef.current.getBoundingClientRect();
        const targetTop = bRect.top - cRect.top + container.scrollTop - 8;
        container.scrollTop = Math.max(0, targetTop);
      } else {
        container.scrollTop = container.scrollHeight;
      }

      if (!loading) {
        initialAnchorDoneRef.current = true;
      }

      prevFirstIdRef.current = firstId;
      prevLastIdRef.current = lastId;
      prevLenRef.current = len;
      prevScrollHeightRef.current = container.scrollHeight;
      prevScrollTopRef.current = container.scrollTop;
      return;
    }

    if (
      prevFirstIdRef.current &&
      firstId !== prevFirstIdRef.current &&
      len > prevLenRef.current &&
      prevScrollHeightRef.current > 0
    ) {
      const addedHeight = container.scrollHeight - prevScrollHeightRef.current;
      if (addedHeight > 0) {
        container.scrollTop = prevScrollTopRef.current + addedHeight;
      }
      prevFirstIdRef.current = firstId;
      prevLastIdRef.current = lastId;
      prevLenRef.current = len;
      prevScrollHeightRef.current = container.scrollHeight;
      prevScrollTopRef.current = container.scrollTop;
      return;
    }

    if (
      lastId &&
      lastId !== prevLastIdRef.current &&
      !editingMsgId &&
      !searchOpen &&
      !activeMatchId
    ) {
      const lastMsg = messages[messages.length - 1];
      const isMineLast = lastMsg?.author === currentAuthor;
      const distFromBottom =
        prevScrollHeightRef.current - (prevScrollTopRef.current + container.clientHeight);
      if (isMineLast || distFromBottom < 180) {
        container.scrollTo({ top: container.scrollHeight, behavior: 'smooth' });
      }
    }

    prevFirstIdRef.current = firstId;
    prevLastIdRef.current = lastId;
    prevLenRef.current = len;
    prevScrollHeightRef.current = container.scrollHeight;
    prevScrollTopRef.current = container.scrollTop;
  }, [
    messages,
    loading,
    firstUnreadId,
    isListSearch,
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

    if (activeMenu?.msg.id === m.id) {
      setActiveMenu(null);
      return;
    }

    const rect = e.currentTarget.getBoundingClientRect();
    const itemCount = (hasText ? 1 : 0) + (isMine && hasText ? 1 : 0) + (isMine ? 1 : 0);
    const estHeight = itemCount * 45 + 6;
    const spaceBelow = window.innerHeight - rect.bottom;
    const top =
      spaceBelow >= estHeight + 12
        ? rect.bottom + 4
        : Math.max(52, rect.top - estHeight - 4);

    if (isMine) {
      setActiveMenu({
        msg: m,
        isMine: true,
        top,
        right: Math.max(12, window.innerWidth - rect.right),
      });
    } else {
      setActiveMenu({
        msg: m,
        isMine: false,
        top,
        left: Math.max(12, rect.left),
      });
    }
  };

  const handleContainerScroll = () => {
    if (activeMenu) setActiveMenu(null);
    const container = containerRef.current;
    if (!container) return;

    prevScrollTopRef.current = container.scrollTop;
    prevScrollHeightRef.current = container.scrollHeight;

    if (
      initialAnchorDoneRef.current &&
      hasMoreOlder &&
      !loadingOlder &&
      !loading &&
      container.scrollTop < 120
    ) {
      onLoadOlder?.();
    }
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
      onScroll={handleContainerScroll}
    >
      {loading && messages.length === 0 ? (
        <p className="chat-empty">Загрузка чата...</p>
      ) : messages.length === 0 ? (
        <p className="chat-empty">Сообщений пока нет. Напиши первым!</p>
      ) : (
        <>
          {loadingOlder && (
            <div className="chat-older-loader">Загрузка истории...</div>
          )}

          {messages.map((m) => {
            const isMine = m.author === currentAuthor;
            const files = getFiles(m);
            const isActiveMatch = activeMatchId === m.id;
            const hasText = Boolean(m.text && m.text.trim());
            const canOpenMenu = isMine || hasText;
            const isMenuTarget = activeMenu?.msg.id === m.id;
            const showUnreadDivider = firstUnreadId === m.id;

            const unreadDividerNode = showUnreadDivider ? (
              <div ref={unreadBannerRef} className="chat-unread-divider">
                <span>Новые сообщения</span>
              </div>
            ) : null;

            if (isMine) {
              return (
                <React.Fragment key={m.id}>
                  {unreadDividerNode}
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
                </React.Fragment>
              );
            }

            if (isDirect) {
              return (
                <React.Fragment key={m.id}>
                  {unreadDividerNode}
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
                </React.Fragment>
              );
            }

            const avatarUrl = avatarsMap[m.author.toLowerCase()];

            return (
              <React.Fragment key={m.id}>
                {unreadDividerNode}
                <div className="chat-msg-row">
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
              </React.Fragment>
            );
          })}
        </>
      )}

      {activeMenu && (
        <div
          ref={msgMenuRef}
          className="msg-context-menu"
          style={{
            top: activeMenu.top,
            left: activeMenu.left,
            right: activeMenu.right,
          }}
        >
          {Boolean(activeMenu.msg.text && activeMenu.msg.text.trim()) && (
            <button
              type="button"
              className="chat-dropdown-item"
              onClick={async () => {
                const txt = activeMenu.msg.text;
                setActiveMenu(null);
                await copyTextToClipboard(txt);
              }}
            >
              <IconCopy />
              <span>Скопировать</span>
            </button>
          )}

          {activeMenu.isMine && Boolean(activeMenu.msg.text && activeMenu.msg.text.trim()) && (
            <button
              type="button"
              className="chat-dropdown-item"
              onClick={() => {
                const target = activeMenu.msg;
                setActiveMenu(null);
                onEdit(target);
              }}
            >
              <IconEdit />
              <span>Изменить</span>
            </button>
          )}

          {activeMenu.isMine && (
            <>
              {Boolean(activeMenu.msg.text && activeMenu.msg.text.trim()) && (
                <div className="chat-dropdown-divider" />
              )}
              <button
                type="button"
                className="chat-dropdown-item is-danger"
                onClick={() => {
                  const id = activeMenu.msg.id;
                  setActiveMenu(null);
                  onDelete(id);
                }}
              >
                <IconTrash />
                <span>Удалить</span>
              </button>
            </>
          )}
        </div>
      )}

      {previewImg && (
        <div className="img-lightbox" onClick={() => setPreviewImg(null)}>
          <img src={previewImg} alt="Просмотр" />
        </div>
      )}
    </div>
  );
}
