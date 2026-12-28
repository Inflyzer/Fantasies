import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { type CategoryId, type ChatMessage } from './Types';
import { fetchUserIdentities, formatAuthorNick, type UserIdentityRecord } from './Identity';
import { useHistoryGuard } from './History';
import MsgModal from './Msgmodal';
import Bubble from './Bubble';
import Searchlist from './Searchlist';

interface Props {
  messages: ChatMessage[];
  loading: boolean;
  currentAuthor: string;
  category?: CategoryId;
  editingMsgId: string | null;
  isDirect?: boolean;
  peerAuthor?: string;
  peerAvatar?: string | null;
  firstUnreadSeq?: number | null;
  firstUnreadId?: string | null;
  hasMore?: boolean;
  hasMoreOlder?: boolean;
  loadingMore?: boolean;
  loadingOlder?: boolean;
  onLoadMore?: () => void;
  onLoadOlder?: () => void;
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
  category,
  editingMsgId,
  isDirect = false,
  firstUnreadSeq = null,
  firstUnreadId = null,
  hasMore = false,
  hasMoreOlder = false,
  loadingMore = false,
  loadingOlder = false,
  onLoadMore,
  onLoadOlder,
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
  const [identities, setIdentities] = useState<Map<string, UserIdentityRecord>>(new Map());
  const [activeMsg, setActiveMsg] = useState<{ msg: ChatMessage; isMine: boolean } | null>(null);

  const initialPositionedRef = useRef(false);
  const prevLenRef = useRef(0);
  const prevFirstIdRef = useRef<string | null>(null);
  const prevLastIdRef = useRef<string | null>(null);
  const prevScrollHeightRef = useRef(0);
  const prevClientHeightRef = useRef(0);
  const loadingMoreTriggerRef = useRef(false);

  const isListSearch = searchOpen && searchMode === 'list';
  const effectiveHasMore = hasMore || hasMoreOlder;
  const effectiveLoadingMore = loadingMore || loadingOlder;
  const effectiveOnLoadMore = onLoadMore || onLoadOlder;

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
    if (!effectiveLoadingMore) loadingMoreTriggerRef.current = false;
  }, [effectiveLoadingMore]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || isListSearch) return;

    prevClientHeightRef.current = container.clientHeight;

    const ro = new ResizeObserver(() => {
      const nextH = container.clientHeight;
      const prevH = prevClientHeightRef.current;
      prevClientHeightRef.current = nextH;

      if (prevH > 0 && nextH !== prevH) {
        container.scrollTop += prevH - nextH;
      }
    });

    ro.observe(container);
    return () => ro.disconnect();
  }, [isListSearch]);

  const resolvedUnreadMsgId = useMemo(() => {
    if (firstUnreadId) return firstUnreadId;
    if (firstUnreadSeq === null || firstUnreadSeq === undefined) return null;
    const found = messages.find(
      (m) => m.author !== currentAuthor && Number(m.seq_id || 0) >= firstUnreadSeq
    );
    return found ? found.id : null;
  }, [messages, firstUnreadId, firstUnreadSeq, currentAuthor]);

  useLayoutEffect(() => {
    const container = containerRef.current;
    if (!container || loading || isListSearch) return;

    const len = messages.length;
    const firstId = len > 0 ? messages[0].id : null;
    const lastId = len > 0 ? messages[len - 1].id : null;

    if (!initialPositionedRef.current) {
      if (len > 0) {
        if (resolvedUnreadMsgId && unreadRef.current) {
          const cRect = container.getBoundingClientRect();
          const uRect = unreadRef.current.getBoundingClientRect();
          const offsetTop = uRect.top - cRect.top + container.scrollTop;
          container.scrollTop = Math.max(0, offsetTop - 10);
          initialPositionedRef.current = true;
        } else {
          container.scrollTop = container.scrollHeight;
          initialPositionedRef.current = true;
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
        container.scrollTop = container.scrollHeight;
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
    resolvedUnreadMsgId,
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
    if (
      !container ||
      !effectiveHasMore ||
      effectiveLoadingMore ||
      loadingMoreTriggerRef.current ||
      !effectiveOnLoadMore
    ) {
      return;
    }
    if (container.scrollTop < 120) {
      loadingMoreTriggerRef.current = true;
      prevScrollHeightRef.current = container.scrollHeight;
      effectiveOnLoadMore();
    }
  };

  const setMsgNode = (id: string, el: HTMLDivElement | null) => {
    if (el) msgNodesRef.current.set(id, el);
    else msgNodesRef.current.delete(id);
  };

  const authorsKey = useMemo(() => {
    const set = new Set<string>();
    for (const m of messages) {
      if (!m.author || m.author === currentAuthor) continue;
      set.add(m.author);
    }
    return Array.from(set).sort().join('|');
  }, [messages, currentAuthor]);

  useEffect(() => {
    if (!authorsKey) return;
    let cancelled = false;

    fetchUserIdentities(authorsKey.split('|')).then((map) => {
      if (!cancelled) setIdentities(map);
    });

    return () => {
      cancelled = true;
    };
  }, [authorsKey]);

  const resolveDisplayAuthor = (author: string) => {
    const rec = identities.get(author.toLowerCase());
    return formatAuthorNick(
      author,
      rec,
      isDirect ? 'direct' : 'category',
      category
    );
  };

  if (isListSearch) {
    return (
      <Searchlist
        messages={messages}
        currentAuthor={currentAuthor}
        category={isDirect ? undefined : category}
        searchQuery={searchQuery}
        formatMsgTime={formatMsgTime}
        renderHighlighted={renderHighlightedText}
        onSelectResult={(id) => (onSelectSearchResult || onSelectSearchMatch)?.(id)}
      />
    );
  }

  return (
    <div ref={containerRef} className="chat-messages" onScroll={handleScroll}>
      {effectiveLoadingMore && (
        <div className="chat-history-loader">Загрузка истории...</div>
      )}

      {loading && messages.length === 0 ? (
        <p className="chat-empty">Загрузка чата...</p>
      ) : messages.length === 0 ? (
        <p className="chat-empty">Сообщений пока нет. Напиши первым!</p>
      ) : (
        messages.map((m) => {
          const isMine = m.author === currentAuthor;
          const showUnreadBar = resolvedUnreadMsgId === m.id;
          const rec = identities.get(m.author.toLowerCase());

          return (
            <React.Fragment key={m.id}>
              {showUnreadBar && (
                <div ref={unreadRef} className="chat-unread-divider">
                  <span>Новые сообщения</span>
                </div>
              )}

              <Bubble
                msg={m}
                isMine={isMine}
                isDirect={isDirect}
                displayAuthor={isMine ? undefined : resolveDisplayAuthor(m.author)}
                avatarUrl={rec?.avatarUrl || undefined}
                isActiveMatch={activeMatchId === m.id}
                isMenuTarget={activeMsg?.msg.id === m.id}
                searchQuery={searchQuery}
                nodeRef={(el) => setMsgNode(m.id, el)}
                formatMsgTime={formatMsgTime}
                renderHighlighted={renderHighlightedText}
                onPreviewImg={setPreviewImg}
                onOpenMenu={(msg, mine) => setActiveMsg({ msg, isMine: mine })}
              />
            </React.Fragment>
          );
        })
      )}

      <div className="chat-bottom-anchor" aria-hidden="true" />

      {activeMsg && (
        <MsgModal
          msg={activeMsg.msg}
          isMine={activeMsg.isMine}
          displayAuthor={
            activeMsg.isMine ? undefined : resolveDisplayAuthor(activeMsg.msg.author)
          }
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
