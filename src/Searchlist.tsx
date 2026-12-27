import React, { useEffect, useState } from 'react';
import { supabase } from './Client';
import { SparkArt } from './Arts';

interface Props {
  messages: { id: string; author: string; text: string; created_at: string }[];
  currentAuthor: string;
  searchQuery: string;
  formatMsgTime: (iso: string) => string;
  renderHighlighted: (text: string, query: string) => React.ReactNode;
  onSelectResult: (msgId: string) => void;
}

export default function Searchlist({
  messages,
  currentAuthor,
  searchQuery,
  formatMsgTime,
  renderHighlighted,
  onSelectResult,
}: Props) {
  const [avatarsMap, setAvatarsMap] = useState<Record<string, string>>({});

  const q = searchQuery.trim().toLowerCase();
  const matches = q
    ? messages
        .filter((m) => (m.text || '').toLowerCase().includes(q))
        .slice()
        .reverse()
    : [];

  useEffect(() => {
    if (matches.length === 0) return;
    let cancelled = false;
    const authors = Array.from(new Set(matches.map((m) => m.author).filter(Boolean)));
    if (authors.length === 0) return;

    supabase
      .from('user_avatars')
      .select('author, url')
      .in('author', authors)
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
  }, [q, messages.length]);

  if (!q) {
    return (
      <div className="chat-search-results">
        <p className="chat-empty">Введите текст для поиска</p>
      </div>
    );
  }

  if (matches.length === 0) {
    return (
      <div className="chat-search-results">
        <p className="chat-empty">Ничего не найдено</p>
      </div>
    );
  }

  return (
    <div className="chat-search-results">
      {matches.map((m) => {
        const isMine = m.author === currentAuthor;
        const avatarUrl = avatarsMap[m.author.toLowerCase()];
        const senderLabel = isMine ? 'Ты' : m.author;
        return (
          <div
            key={m.id}
            className="chat-search-item"
            onClick={() => onSelectResult(m.id)}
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
                {renderHighlighted(m.text, searchQuery)}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
