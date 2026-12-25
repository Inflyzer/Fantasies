import React, { useEffect, useMemo, useRef, useState } from 'react';
import { supabase } from './Db';
import { type ChatMessage } from './ChatTypes';
import MsgItem from './MsgItem';

export type { ChatMessage };

interface Props {
  messages: ChatMessage[];
  loading: boolean;
  currentAuthor: string;
  editingMsgId: string | null;
  selectedIds: Set<string>;
  onShortClick: (m: ChatMessage, x: number, y: number) => void;
  onLongPress: (m: ChatMessage) => void;
}

export default function ChatList({
  messages,
  loading,
  currentAuthor,
  editingMsgId,
  selectedIds,
  onShortClick,
  onLongPress,
}: Props) {
  const bottomRef = useRef<HTMLDivElement>(null);
  const [avatarsMap, setAvatarsMap] = useState<Record<string, string>>({});
  const [highlightId, setHighlightId] = useState<string | null>(null);

  useEffect(() => {
    if (!editingMsgId && selectedIds.size === 0) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages.length, editingMsgId, selectedIds.size]);

  const authorsKey = useMemo(() => {
    const set = new Set<string>();
    for (const m of messages) {
      if (m.author && m.author !== currentAuthor) set.add(m.author);
    }
    return Array.from(set).sort().join('|');
  }, [messages, currentAuthor]);

  useEffect(() => {
    if (!authorsKey) return;
    supabase
      .from('user_avatars')
      .select('author, url')
      .in('author', authorsKey.split('|'))
      .then(({ data }) => {
        if (!data) return;
        const next: Record<string, string> = {};
        for (const row of data) {
          if (row.author && row.url) next[row.author.toLowerCase()] = row.url;
        }
        setAvatarsMap(next);
      });
  }, [authorsKey]);

  const handleJump = (id: string) => {
    const el = document.getElementById(`msg-${id}`);
    if (!el) return;
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setHighlightId(id);
    window.setTimeout(() => setHighlightId((cur) => (cur === id ? null : cur)), 1400);
  };

  const openProfile = (author: string) => {
    window.dispatchEvent(new CustomEvent('app:open-profile', { detail: author }));
  };

  return (
    <div className="chat-messages">
      {loading ? (
        <p className="chat-empty">Загрузка чата...</p>
      ) : messages.length === 0 ? (
        <p className="chat-empty">Сообщений пока нет. Напиши первым!</p>
      ) : (
        messages.map((m) => (
          <MsgItem
            key={m.id}
            msg={m}
            isMine={m.author === currentAuthor}
            avatarUrl={avatarsMap[m.author.toLowerCase()]}
            selectMode={selectedIds.size > 0}
            selected={selectedIds.has(m.id)}
            highlighted={highlightId === m.id}
            onShortClick={onShortClick}
            onLongPress={onLongPress}
            onJumpToQuote={handleJump}
            onOpenAuthor={openProfile}
          />
        ))
      )}
      <div ref={bottomRef} />
    </div>
  );
}
